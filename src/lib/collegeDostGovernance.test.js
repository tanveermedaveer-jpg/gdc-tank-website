import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { DEFAULT_HOME_CONTENT } from './siteContentDefaults.js';
import {
  approveKnowledgeDraft,
  COLLEGE_KNOWLEDGE_LEGACY_STORAGE_KEY,
  COLLEGE_KNOWLEDGE_STORAGE_KEY,
  createKnowledgeDraftFromFinding,
  getCollegeKnowledgeStore,
  rejectKnowledgeDraft,
  reviewCollegeContent,
  saveKnowledgeDraft
} from './collegeDostGovernance.js';
import { getCollegeDostReply } from './collegeDostGuide.js';
import {
  configureLocalAdmin,
  isLocalAdminConfigured,
  signInAdmin,
  signOutLocalAdmin
} from './adminAuth.js';

globalThis.crypto = webcrypto;
const storage = new Map();
globalThis.localStorage = {
  getItem: (key) => storage.get(key) || null,
  setItem: (key, value) => storage.set(key, value),
  removeItem: (key) => storage.delete(key)
};
globalThis.window = {
  localStorage: globalThis.localStorage,
  dispatchEvent: () => true,
  addEventListener: () => {},
  removeEventListener: () => {}
};

async function signedInAdministrator() {
  if (!isLocalAdminConfigured()) {
    await configureLocalAdmin('Local Reviewer', 'test-local-passphrase-2026');
  }
  await signInAdmin('Local Reviewer', 'test-local-passphrase-2026');
}

async function clearGovernanceData() {
  storage.delete(COLLEGE_KNOWLEDGE_STORAGE_KEY);
  await signedInAdministrator();
}

function draftForm(overrides = {}) {
  return {
    category: 'institution',
    title: 'Reviewed test record',
    keywords: 'governance test record',
    contentEn: 'Verified English information.',
    contentUr: 'Verified Urdu information.',
    contentPs: 'Verified Pashto information.',
    sourceId: 'human-review-source',
    sourceKind: 'human_confirmation',
    sourceTitle: 'Human confirmation',
    sourceLocator: '/contact',
    sourceCheckedAt: new Date().toISOString().slice(0, 10),
    validFrom: '',
    validUntil: '',
    ...overrides
  };
}

test('review flags an expired public date without copying page text', () => {
  const findings = reviewCollegeContent({
    approvedKnowledge: getCollegeKnowledgeStore().approvedKnowledge,
    publicContent: DEFAULT_HOME_CONTENT,
    now: new Date('2026-12-17T02:34:00.000Z')
  });
  const finding = findings.find((item) => item.code === 'expired_public_date');
  assert.equal(finding?.field, 'noticeBoard.deadlineEnglish');
  assert.equal(JSON.stringify(finding).includes('July 2026'), false);
  assert.equal(findings.some((item) => item.code === 'sensitive_content_skipped' && item.field === 'noticeBoard.summary'), false);
});

test('review distinguishes public result-portal metadata from individual exam-result data', () => {
  const now = new Date('2026-12-17T02:34:00.000Z');
  const portalFindings = reviewCollegeContent({
    publicContent: {
      noticeBoard: {
        title: 'Examination results portal 2026',
        summary: 'Public notice',
        deadlineEnglish: '',
        deadlineUrdu: ''
      },
      tickerAnnouncements: []
    },
    publicAnnouncements: [],
    now
  });
  assert.equal(portalFindings.some((item) => item.code === 'sensitive_content_skipped'), false);
  assert.equal(portalFindings.some((item) => item.code === 'unverified_public_date' && item.field === 'noticeBoard.title'), true);
  assert.equal(JSON.stringify(portalFindings).includes('Examination results portal 2026'), false);

  const privateResultFindings = reviewCollegeContent({
    publicContent: {
      noticeBoard: {
        title: 'Student marks: 98',
        summary: 'Public notice',
        deadlineEnglish: '',
        deadlineUrdu: ''
      },
      tickerAnnouncements: []
    },
    publicAnnouncements: [],
    now
  });
  assert.equal(privateResultFindings.some((item) => item.code === 'sensitive_content_skipped'), true);
  assert.equal(JSON.stringify(privateResultFindings).includes('Student marks: 98'), false);

  const namedResultFindings = reviewCollegeContent({
    publicContent: {
      noticeBoard: {
        title: 'Exam result for Ali Ahmed',
        summary: 'Public notice',
        deadlineEnglish: '',
        deadlineUrdu: ''
      },
      tickerAnnouncements: []
    },
    publicAnnouncements: [],
    now
  });
  assert.equal(namedResultFindings.some((item) => item.code === 'sensitive_content_skipped'), true);
  assert.equal(JSON.stringify(namedResultFindings).includes('Ali Ahmed'), false);

  const makeEntry = (id, text) => ({
    id,
    category: 'institution',
    title: 'College hours',
    keywords: ['college hours'],
    content: { en: text, ur: 'Verified hours.', ps: 'Verified hours.' },
    sources: [{ id: `${id}-source`, kind: 'official_notice', title: 'Old notice', locator: '/home', checkedAt: '2024-01-01T00:00:00.000Z' }],
    approval: { approvedBy: 'Reviewer', approvedAt: now.toISOString() },
    validity: { validFrom: null, validUntil: null, checkedAt: now.toISOString() }
  });
  const findings = reviewCollegeContent({
    approvedKnowledge: [makeEntry('hours-one', 'The office opens at eight.'), makeEntry('hours-two', 'The office opens at nine.')],
    now
  });
  assert.equal(findings.some((item) => item.code === 'stale_source'), true);
  assert.equal(findings.some((item) => item.code === 'potential_conflict'), true);
  assert.equal(JSON.stringify(findings).includes('opens at'), false);
});

test('review flags missing public knowledge categories and yearless announcement dates without copying titles', () => {
  const findings = reviewCollegeContent({
    approvedKnowledge: [],
    publicAnnouncements: [{ id: 1, title: 'Scholarship deadline Sept 10', date: 'AUG 10' }],
    now: new Date('2026-12-17T02:34:00.000Z')
  });
  const missingCategories = findings
    .filter((item) => item.code === 'missing_category_knowledge')
    .map((item) => item.category);
  assert.deepEqual(missingCategories, [
    'announcements',
    'faculty',
    'examinations',
    'programs',
    'downloads',
    'library',
    'scholarships',
    'careers',
    'quality_assurance'
  ]);
  assert.equal(findings.some((item) => item.code === 'ambiguous_public_date'), true);
  assert.equal(JSON.stringify(findings).includes('Scholarship deadline Sept 10'), false);
  assert.equal(findings.find((item) => item.category === 'quality_assurance')?.route, null);
});

test('version 4 browser knowledge migrates in memory without dropping existing records', async () => {
  await clearGovernanceData();
  storage.set(COLLEGE_KNOWLEDGE_LEGACY_STORAGE_KEY, JSON.stringify({
    schemaVersion: 4,
    approvedKnowledge: [],
    pendingDrafts: [],
    auditLog: []
  }));
  const store = getCollegeKnowledgeStore();
  assert.equal(store.schemaVersion, 5);
  assert.equal(store.approvedKnowledge.length, 4);
  assert.equal(storage.has(COLLEGE_KNOWLEDGE_LEGACY_STORAGE_KEY), true);
});

test('topic guides use existing routes and explicitly flag unapproved services', () => {
  const faculty = getCollegeDostReply('faculty directory', 'en', []);
  assert.match(faculty.text, /approved staff-profile record/);
  assert.ok(faculty.links.some((link) => link.href === '/faculty'));

  const exams = getCollegeDostReply('exam results portal guide', 'en', []);
  assert.match(exams.text, /approved direct results-portal link/);
  assert.ok(exams.links.some((link) => link.href === '/examination'));
  assert.ok(exams.links.some((link) => link.href === '/merit-list'));
  assert.equal(exams.links.some((link) => /^https?:/.test(link.href)), false);

  const library = getCollegeDostReply('digital library', 'ur', []);
  assert.match(library.text, /ڈیجیٹل لائبریری/);
  assert.ok(library.links.some((link) => link.href === '/facilities'));
  assert.equal(library.links.some((link) => link.href === '/library'), false);

  const qec = getCollegeDostReply('QEC reports', 'ps', []);
  assert.match(qec.text, /QEC/);
  assert.ok(qec.links.some((link) => link.href === '/about/vision'));
  assert.equal(qec.links.some((link) => link.href.toLowerCase().includes('qec')), false);
});

test('individual result queries are never answered with a result or status confirmation', () => {
  const reply = getCollegeDostReply('check my exam result', 'en', []);
  assert.match(reply.text, /can’t access or verify individual examination results/);
  assert.ok(reply.links.some((link) => link.href === '/examination'));
  assert.equal(reply.text.toLowerCase().includes('received'), false);
});

test('approved result-portal guidance can be stored without accepting individual result data', async () => {
  await clearGovernanceData();
  const finding = reviewCollegeContent({ approvedKnowledge: [] })
    .find((item) => item.code === 'missing_category_knowledge' && item.category === 'examinations');
  const created = await createKnowledgeDraftFromFinding(finding);
  const draft = created.pendingDrafts.find((item) => item.findingId === finding.id);
  assert.equal(draft.proposedEntry.category, 'examinations');
  await assert.doesNotReject(saveKnowledgeDraft(draft.id, draftForm({
    category: 'examinations',
    title: 'Public results portal guidance',
    keywords: 'results portal guidance',
    contentEn: 'Use the approved examination guidance page.',
    contentUr: 'منظور شدہ امتحانی رہنمائی صفحہ استعمال کریں۔',
    contentPs: 'د منظور شوې ازموینې لارښوونې پاڼه وکاروئ.'
  })));
});

test('a current approved category record is used for topic guidance', () => {
  const checkedAt = new Date().toISOString();
  const entry = {
    id: 'public-exam-navigation',
    category: 'examinations',
    title: 'Examination results portal guidance',
    keywords: ['results portal guidance'],
    content: {
      en: 'Use the approved examination guidance page.',
      ur: 'منظور شدہ امتحانی رہنمائی صفحہ استعمال کریں۔',
      ps: 'د منظور شوې ازموینې لارښوونې پاڼه وکاروئ.'
    },
    sources: [{
      id: 'exam-guide-source',
      kind: 'official_notice',
      title: 'Approved examination guide',
      locator: '/examination',
      checkedAt
    }],
    approval: { approvedBy: 'College reviewer', approvedAt: checkedAt },
    validity: { validFrom: null, validUntil: null, checkedAt }
  };
  const reply = getCollegeDostReply('results portal guidance', 'en', [entry]);
  assert.equal(reply.text, entry.content.en);
  assert.ok(reply.links.some((link) => link.href === '/examination'));
  assert.deepEqual(reply.sources, ['Approved examination guide']);
});

test('human approval adds sourced knowledge for Agent 2 and audits metadata only', async () => {
  await clearGovernanceData();
  const findings = reviewCollegeContent({
    approvedKnowledge: getCollegeKnowledgeStore().approvedKnowledge,
    publicContent: DEFAULT_HOME_CONTENT,
    now: new Date('2026-12-17T02:34:00.000Z')
  });
  const finding = findings.find((item) => item.code === 'expired_public_date');
  const created = await createKnowledgeDraftFromFinding(finding);
  const draft = created.pendingDrafts.find((item) => item.findingId === finding.id);
  assert.equal(draft.status, 'draft');
  assert.equal(draft.proposedEntry.content.en, '');
  assert.equal(created.auditLog[0].actorType, 'agent1');
  assert.equal(created.auditLog[0].initiatedBy.id, 'Local Reviewer');

  await saveKnowledgeDraft(draft.id, draftForm());
  const approved = await approveKnowledgeDraft(draft.id);
  const storedEntry = approved.approvedKnowledge.find((entry) => entry.title === 'Reviewed test record');
  assert.equal(storedEntry.approval.approvedBy, 'Local Reviewer');
  assert.equal(approved.pendingDrafts.find((item) => item.id === draft.id).status, 'approved');
  assert.equal(approved.auditLog.at(-1).actorRole, 'admin');
  assert.ok(approved.auditLog.at(-1).occurredAt);
  assert.equal(approved.auditLog.at(-1).sources[0].locator, '/contact');
  assert.equal(JSON.stringify(approved.auditLog).includes('Verified English information.'), false);
  assert.match(getCollegeDostReply('governance test record', 'en').text, /Verified English information\./);
});

test('restricted draft content is rejected without being written to audit', async () => {
  await clearGovernanceData();
  const finding = reviewCollegeContent({
    publicContent: DEFAULT_HOME_CONTENT,
    now: new Date('2026-12-17T02:34:00.000Z')
  }).find((item) => item.code === 'expired_public_date');
  const created = await createKnowledgeDraftFromFinding(finding);
  const draft = created.pendingDrafts.find((item) => item.findingId === finding.id);
  await assert.rejects(
    saveKnowledgeDraft(draft.id, draftForm({ contentEn: 'api_key=SECRET_VALUE' })),
    /restricted/
  );
  assert.equal(JSON.stringify(getCollegeKnowledgeStore().auditLog).includes('SECRET_VALUE'), false);
});

test('approval requires an authenticated admin and a complete human-authored draft', async () => {
  await clearGovernanceData();
  const finding = reviewCollegeContent({
    publicContent: DEFAULT_HOME_CONTENT,
    now: new Date('2026-12-17T02:34:00.000Z')
  }).find((item) => item.code === 'expired_public_date');
  const created = await createKnowledgeDraftFromFinding(finding);
  const draft = created.pendingDrafts.find((item) => item.findingId === finding.id);
  await signOutLocalAdmin();
  await assert.rejects(approveKnowledgeDraft(draft.id), /authenticated college administrator/);
  await signedInAdministrator();
  await assert.rejects(approveKnowledgeDraft(draft.id), /verified English, Urdu, and Pashto/);
  assert.equal(getCollegeKnowledgeStore().approvedKnowledge.some((entry) => entry.id === draft.proposedEntry.id), false);
});

test('rejected drafts remain in history and do not enter approved knowledge', async () => {
  await clearGovernanceData();
  const finding = reviewCollegeContent({
    publicContent: DEFAULT_HOME_CONTENT,
    now: new Date('2026-12-17T02:34:00.000Z')
  }).find((item) => item.code === 'expired_public_date');
  const created = await createKnowledgeDraftFromFinding(finding);
  const draft = created.pendingDrafts.find((item) => item.findingId === finding.id);
  const rejected = await rejectKnowledgeDraft(draft.id);
  assert.equal(rejected.pendingDrafts.find((item) => item.id === draft.id).status, 'rejected');
  assert.equal(rejected.approvedKnowledge.some((entry) => entry.id === draft.proposedEntry.id), false);
  assert.equal(rejected.auditLog.at(-1).approvalStatus, 'rejected');
});
