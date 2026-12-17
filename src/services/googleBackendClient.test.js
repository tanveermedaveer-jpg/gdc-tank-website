import test from 'node:test';
import assert from 'node:assert/strict';
import { createGoogleBackendClient } from './googleBackendClient.js';

const endpoint = 'https://script.google.com/macros/s/test-deployment/exec';

test('an unset Apps Script URL keeps guide replies on the local fallback', async () => {
  const client = createGoogleBackendClient({ url: '' });
  const localReply = { text: 'Local approved answer.', links: [] };
  assert.equal(client.isConfigured(), false);
  assert.deepEqual(
    await client.guideReplyWithLocalFallback('question', 'en', () => localReply),
    localReply
  );
  await assert.rejects(client.guideReply('question', 'en'), /not configured/);
});

test('remote guide requests use the Apps Script endpoint and filter unsafe links', async () => {
  let requestUrl = '';
  let requestOptions;
  const client = createGoogleBackendClient({
    url: endpoint,
    fetchImpl: async (url, options) => {
      requestUrl = url;
      requestOptions = options;
      return {
        ok: true,
        json: async () => ({
          ok: true,
          data: {
            matched: true,
            text: 'Answer from an approved row.',
            links: [
              { id: 'safe', href: '/examination', label: 'Examinations', kind: 'page' },
              { id: 'unsafe', href: 'javascript:alert(1)', label: 'Unsafe', kind: 'page' }
            ],
            sources: ['Approved source']
          }
        })
      };
    }
  });

  const reply = await client.guideReply('exam guide', 'en');
  assert.equal(requestUrl, endpoint);
  assert.equal(requestOptions.method, 'POST');
  assert.equal(requestOptions.credentials, 'omit');
  assert.equal(requestOptions.headers['Content-Type'], 'text/plain;charset=UTF-8');
  assert.deepEqual(JSON.parse(requestOptions.body), { query: 'exam guide', language: 'en', action: 'guide' });
  assert.equal(reply.links.length, 1);
  assert.equal(reply.links[0].href, '/examination');
});

test('admin tokens are sent only with admin requests and are never persisted by the client', async () => {
  let requestBody;
  const client = createGoogleBackendClient({
    url: endpoint,
    fetchImpl: async (_url, options) => {
      requestBody = JSON.parse(options.body);
      return {
        ok: true,
        json: async () => ({
          ok: true,
          data: {
            schemaVersion: 5,
            approvedKnowledge: [],
            pendingDrafts: [],
            auditLog: [],
            currentActor: {
              id: 'editor-01',
              role: 'content_editor',
              permissions: { canEditDrafts: true, canReviewDrafts: false }
            }
          }
        })
      };
    }
  });

  await client.adminStore('one-time-admin-token');
  assert.deepEqual(requestBody, { action: 'adminStore', adminToken: 'one-time-admin-token' });
});

test('remote transport errors produce an explicit local guide fallback', async () => {
  const client = createGoogleBackendClient({
    url: endpoint,
    fetchImpl: async () => { throw new Error('network error'); }
  });
  const localReply = { text: 'Local approved answer.', links: [] };
  const reply = await client.guideReplyWithLocalFallback('question', 'en', () => localReply);
  assert.equal(reply.text, localReply.text);
  assert.equal(reply.backendUnavailable, true);
});

test('configured endpoints must be deployed HTTPS Apps Script URLs', async () => {
  const client = createGoogleBackendClient({ url: 'https://example.com/api', fetchImpl: async () => {} });
  await assert.rejects(client.guideReply('question', 'en'), /deployed HTTPS Google Apps Script/);
});
