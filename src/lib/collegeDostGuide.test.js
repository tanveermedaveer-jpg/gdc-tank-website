import test from 'node:test';
import assert from 'node:assert/strict';
import { GUIDE_LANGUAGES, getCollegeDostReply, getGuideCopy, getQuickLinks } from './collegeDostGuide.js';

test('College Dost guide exposes English, Urdu, and Pashto UI copy', () => {
  assert.deepEqual(GUIDE_LANGUAGES.map(({ code }) => code), ['en', 'ur', 'ps']);
  for (const language of ['en', 'ur', 'ps']) {
    assert.ok(getGuideCopy(language).welcome);
    assert.ok(getGuideCopy(language).placeholder);
  }
});

test('quick links use same-origin portal routes in all supported languages', () => {
  for (const language of ['en', 'ur', 'ps']) {
    const links = getQuickLinks(language);
    assert.ok(links.length > 0);
    assert.ok(links.every(({ href }) => /^\/(?!\/)/.test(href)));
  }
});

test('guide handles an online-admission question with a portal route', () => {
  const reply = getCollegeDostReply('How do I apply for online admission?', 'en');
  assert.equal(typeof reply.text, 'string');
  assert.ok(reply.links.some(({ href }) => href === '/apply' || href === '/admission'));
});

test('individual-result questions do not claim access to private results', () => {
  const reply = getCollegeDostReply('Can you check a student result?', 'en');
  assert.match(reply.text, /cannot|can.t|not able/i);
  assert.ok(reply.links.length > 0);
});
