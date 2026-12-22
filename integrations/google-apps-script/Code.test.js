import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('./Code.gs', import.meta.url), 'utf8');

function createHarness() {
  const tokens = {
    editor: 'test-content-editor-token-0123456789',
    approver: 'test-authorized-approver-token-01234',
    samePersonApprover: 'test-same-person-approver-token-1234',
    systemAdmin: 'test-system-administrator-token-123456'
  };
  const users = [
    { userId: 'editor-01', role: 'content_editor', token: tokens.editor },
    { userId: 'approver-01', role: 'authorized_approver', token: tokens.approver },
    { userId: 'editor-01', role: 'authorized_approver', token: tokens.samePersonApprover },
    { userId: 'system-01', role: 'principal_system_admin', token: tokens.systemAdmin }
  ].map(({ token, ...user }) => ({
    ...user,
    tokenHash: createHash('sha256').update(token).digest('hex'),
    enabled: true
  }));
  const properties = new Map([
    ['SPREADSHEET_ID', 'test-sheet-id'],
    ['RBAC_USERS_JSON', JSON.stringify(users)]
  ]);
  const sheets = new Map();
  const geminiRequests = [];
  let uuid = 0;

  function createSheet(name) {
    const rows = [];
    return {
      name,
      rows,
      getLastRow: () => rows.length,
      getLastColumn: () => rows.reduce((max, row) => Math.max(max, row.length), 0),
      setFrozenRows: () => {},
      getRange(row, column, rowCount = 1, columnCount = 1) {
        return {
          getValues: () => Array.from({ length: rowCount }, (_, rowOffset) =>
            Array.from({ length: columnCount }, (_, columnOffset) =>
              rows[row - 1 + rowOffset]?.[column - 1 + columnOffset] ?? ''
            )
          ),
          setNumberFormat: () => {},
          setValues(values) {
            values.forEach((valueRow, rowOffset) => {
              const targetRow = row - 1 + rowOffset;
              rows[targetRow] ||= [];
              valueRow.forEach((value, columnOffset) => {
                rows[targetRow][column - 1 + columnOffset] = value;
              });
            });
          }
        };
      }
    };
  }

  const spreadsheet = {
    getSheetByName: (name) => sheets.get(name) || null,
    insertSheet(name) {
      const sheet = createSheet(name);
      sheets.set(name, sheet);
      return sheet;
    }
  };
  const sandbox = {
    ContentService: {
      MimeType: { JSON: 'application/json' },
      createTextOutput(text) {
        return { text, setMimeType() { return this; } };
      }
    },
    PropertiesService: {
      getScriptProperties: () => ({ getProperty: (key) => properties.get(key) || null })
    },
    SpreadsheetApp: { openById: () => spreadsheet },
    Utilities: {
      Charset: { UTF_8: 'utf8' },
      DigestAlgorithm: { SHA_256: 'sha256' },
      computeDigest: (_algorithm, value) => Array.from(createHash('sha256').update(value).digest()),
      getUuid: () => `uuid-${++uuid}`
    },
    UrlFetchApp: {
      fetch: (...args) => {
        geminiRequests.push(args);
        throw new Error('Gemini is not expected in this test.');
      }
    }
  };
  vm.runInNewContext(source, sandbox);

  return {
    sheets,
    geminiRequests,
    tokens,
    post(request) {
      const response = sandbox.doPost({
        postData: { contents: JSON.stringify(request) }
      });
      return JSON.parse(response.text);
    }
  };
}

function finding(field) {
  return {
    id: `missing_category_knowledge:${field}`,
    code: 'missing_category_knowledge',
    field,
    category: 'examinations',
    source: {
      id: `source-${field}`,
      kind: 'human_confirmation',
      title: 'Human-verified source',
      locator: '/contact',
      checkedAt: null
    }
  };
}

function draftForm(title = 'Examination guide') {
  const sourceCheckedAt = new Date().toISOString().slice(0, 10);
  return {
    category: 'examinations',
    title,
    keywords: 'exam guide, examination guidance',
    contentEn: 'Use the approved examination guidance page.',
    contentUr: 'منظور شدہ امتحانی رہنمائی صفحہ استعمال کریں۔',
    contentPs: 'د منظور شوې ازموینې لارښوونې پاڼه وکاروئ.',
    sourceId: 'approved-exam-source',
    sourceKind: 'official_notice',
    sourceTitle: 'Examination guidance',
    sourceLocator: '/examination',
    sourceCheckedAt,
    validFrom: '',
    validUntil: ''
  };
}

test('Apps Script requires the admin token and audits draft approval and rejection', () => {
  const harness = createHarness();
  const denied = harness.post({ action: 'adminStore' });
  assert.equal(denied.ok, false);
  const approverCannotCreate = harness.post({
    action: 'createDraft',
    finding: finding('role-check'),
    adminToken: harness.tokens.approver
  });
  assert.equal(approverCannotCreate.ok, false);
  assert.match(approverCannotCreate.error, /not permitted/);

  const created = harness.post({
    action: 'createDraft',
    finding: finding('examinations'),
    adminToken: harness.tokens.editor
  });
  assert.equal(created.ok, true);
  const draft = created.data.pendingDrafts[0];
  assert.equal(draft.status, 'draft');
  assert.equal(created.data.auditLog[0].action, 'draft_created');

  const saved = harness.post({
    action: 'saveDraft',
    id: draft.id,
    form: draftForm('=Exam guide'),
    adminToken: harness.tokens.editor
  });
  assert.equal(saved.data.pendingDrafts[0].status, 'pending_review');

  const editorApproval = harness.post({
    action: 'approveDraft',
    id: draft.id,
    adminToken: harness.tokens.editor
  });
  assert.equal(editorApproval.ok, false);
  assert.match(editorApproval.error, /not permitted/);

  const samePersonApproval = harness.post({
    action: 'approveDraft',
    id: draft.id,
    adminToken: harness.tokens.samePersonApprover
  });
  assert.equal(samePersonApproval.ok, false);
  assert.match(samePersonApproval.error, /different authorized person/);

  const approved = harness.post({
    action: 'approveDraft',
    id: draft.id,
    adminToken: harness.tokens.approver
  });
  assert.equal(approved.data.approvedKnowledge.length, 1);
  assert.equal(approved.data.approvedKnowledge[0].status, 'Approved');
  assert.equal(approved.data.approvedKnowledge[0].title, '=Exam guide');
  assert.equal(approved.data.pendingDrafts[0].status, 'approved');
  assert.equal(approved.data.auditLog.at(-1).action, 'draft_approved');

  const rejectedDraft = harness.post({
    action: 'createDraft',
    finding: finding('downloads'),
    adminToken: harness.tokens.editor
  }).data.pendingDrafts.at(-1);
  const rejected = harness.post({
    action: 'rejectDraft',
    id: rejectedDraft.id,
    adminToken: harness.tokens.approver
  });
  assert.equal(rejected.data.pendingDrafts.at(-1).status, 'rejected');
  assert.equal(rejected.data.auditLog.at(-1).action, 'draft_rejected');
  assert.equal(JSON.stringify(rejected.data.auditLog).includes(harness.tokens.editor), false);
  assert.equal(rejected.data.auditLog.at(-1).actorId, 'approver-01');
  assert.equal(rejected.data.currentActor.role, 'authorized_approver');

  const approvedSheet = harness.sheets.get('Approved_KB');
  assert.deepEqual(approvedSheet.rows[0], [
    'id', 'category', 'title', 'keywords_json', 'content_en', 'content_ur', 'content_ps',
    'audiences_json', 'routes_json', 'links_json', 'sources_json', 'upload_guidance_json',
    'validity_json', 'approval_json', 'status', 'updated_at'
  ]);
  assert.equal(approvedSheet.rows[1][2], "'=Exam guide");
});

test('guide reads only approved rows and avoids Gemini for sensitive questions', () => {
  const harness = createHarness();
  const created = harness.post({
    action: 'createDraft',
    finding: finding('examinations'),
    adminToken: harness.tokens.editor
  });
  const draft = created.data.pendingDrafts[0];
  harness.post({ action: 'saveDraft', id: draft.id, form: draftForm(), adminToken: harness.tokens.editor });
  harness.post({ action: 'approveDraft', id: draft.id, adminToken: harness.tokens.approver });

  const approvedSheet = harness.sheets.get('Approved_KB');
  approvedSheet.getRange(3, 1, 1, 16).setValues([[
    'not-approved', 'examinations', 'Examination guide', '["exam guide"]',
    'Unapproved content must not be used.', 'غیر منظور شدہ', 'نا منظور شوی',
    '[]', '[]', '[]', '[]', 'null', '{}', 'null', 'Pending', new Date().toISOString()
  ]]);

  const reply = harness.post({ action: 'guide', query: 'exam guide', language: 'en' });
  assert.equal(reply.ok, true);
  assert.equal(reply.data.text, 'Use the approved examination guidance page.');
  assert.equal(harness.geminiRequests.length, 0);

  const sensitiveReply = harness.post({
    action: 'guide',
    query: 'my email is student@example.com',
    language: 'en'
  });
  assert.match(sensitiveReply.data.text, /Please do not share/);
  assert.equal(harness.geminiRequests.length, 0);
});
