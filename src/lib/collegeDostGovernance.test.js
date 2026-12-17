import { describe, expect, it } from 'vitest';
import {
  COLLEGE_KNOWLEDGE_SCHEMA_VERSION,
  createInitialKnowledgeStore,
  migrateKnowledgeStore
} from '../data/collegeKnowledge.js';
import { DEFAULT_ANNOUNCEMENTS } from '../data/defaultAnnouncements.js';
import {
  PERMISSIONS,
  ROLES,
  containsSensitivePattern,
  hasPermission,
  redactSensitiveText
} from './collegeDostRbac.js';
import {
  archiveKnowledgeRecord,
  createGovernanceDraft,
  reviewGovernanceDraft,
  runGovernanceAudit
} from './collegeDostGovernance.js';

const validDraftPayload = {
  category: 'scholarships_career_qec',
  source: {
    label: 'HED KP Scholarship Cell Notice',
    documentRef: 'HED-KP-2026-09'
  },
  relatedRoutes: ['/all-announcements', '/contact'],
  effectiveDate: '2026-09-01',
  expiryDate: '2027-06-30',
  languages: {
    en: {
      title: 'HED KP Scholarship Guidance',
      summary: 'Check /all-announcements for official scholarship updates and contact the Scholarship Cell.',
      details: 'Official scholarship circulars are posted on /all-announcements.'
    },
    ur: {
      title: 'HED کے پی اسکالرشپ رہنمائی',
      summary: 'اسکالرشپ کی تازہ معلومات کے لیے /all-announcements دیکھیں اور اسکالرشپ سیل سے رابطہ کریں۔',
      details: 'سرکاری اسکالرشپ اعلانات /all-announcements پر شائع ہوتے ہیں۔'
    },
    ps: {
      title: 'د HED KP بورسونو لارښود',
      summary: 'د بورسونو رسمي خبرتیاوې په /all-announcements کې وګورئ.',
      details: 'تایید شوي بورسونه په /all-announcements کې خپرېږي.'
    }
  }
};

describe('College Dost AI - Schema Migration, RBAC & Agent 1 Governance', () => {
  it('migrates legacy v2 store safely to Schema v5 and logs migration', () => {
    const legacyStore = {
      version: 2,
      approved: [
        {
          id: 'legacy-1',
          category: 'contact',
          title: 'Legacy Contact Info',
          summary: 'Contact GDC Tank office.',
          source: 'Legacy Portal',
          status: 'approved',
          approvedBy: 'Admin',
          approvedAt: '2026-01-10T10:00:00Z'
        }
      ],
      drafts: [],
      audit: []
    };

    const migrated = migrateKnowledgeStore(legacyStore);
    expect(migrated.version).toBe(COLLEGE_KNOWLEDGE_SCHEMA_VERSION);
    expect(migrated.approvedKnowledge).toHaveLength(1);
    expect(migrated.approvedKnowledge[0].languages.en.title).toBe('Legacy Contact Info');
    expect(migrated.auditLog.some((e) => e.action === 'schema_migrated')).toBe(true);
  });

  it('detects yearless announcement dates, expired records, missing approvals, placeholder links, and contradictions', () => {
    const store = createInitialKnowledgeStore();
    store.approvedKnowledge.push({
      id: 'kb-expired-bad',
      category: 'notices',
      languages: {
        en: { title: 'Old Notice', summary: 'Expired summary', details: 'Expired details' },
        ur: { title: '', summary: '', details: '' },
        ps: { title: '', summary: '', details: '' }
      },
      source: { label: '', documentRef: '' },
      relatedRoutes: ['/'],
      downloads: [],
      effectiveDate: '2025-01-01',
      expiryDate: '2025-12-31',
      status: 'approved',
      approval: { approvedBy: '', approverRole: '', approvedAt: '', reviewNote: '' }
    });

    const report = runGovernanceAudit({
      knowledgeStore: store,
      announcements: DEFAULT_ANNOUNCEMENTS,
      circulars: [{ id: 'c1', title: 'Sample Circular', url: '#' }],
      settings: { phone: '0300-0000000', address: 'Different Address' },
      today: new Date('2026-12-17T00:00:00Z')
    });

    const types = new Set(report.findings.map((f) => f.type));
    expect(types.has('yearless_announcement_date')).toBe(true);
    expect(types.has('stale_date')).toBe(true);
    expect(types.has('incomplete_source')).toBe(true);
    expect(types.has('missing_approval')).toBe(true);
    expect(types.has('incomplete_translation')).toBe(true);
    expect(types.has('placeholder_download_link')).toBe(true);
    expect(types.has('potential_contradiction')).toBe(true);
  });

  it('enforces Part 6 RBAC separation of duties between Content Editor and Authorized Approver', () => {
    const store = createInitialKnowledgeStore();

    expect(hasPermission(ROLES.PUBLIC_VISITOR, PERMISSIONS.CREATE_DRAFT)).toBe(false);
    expect(hasPermission(ROLES.PROSPECTIVE_STUDENT, PERMISSIONS.VIEW_AUDIT_LOG)).toBe(false);
    expect(hasPermission(ROLES.AUTHENTICATED_STUDENT, PERMISSIONS.CREATE_DRAFT)).toBe(false);
    expect(hasPermission(ROLES.FACULTY, PERMISSIONS.CREATE_DRAFT)).toBe(true);
    expect(hasPermission(ROLES.FACULTY, PERMISSIONS.APPROVE_DRAFT)).toBe(false);
    expect(hasPermission(ROLES.CONTENT_EDITOR, PERMISSIONS.CREATE_DRAFT)).toBe(true);
    expect(hasPermission(ROLES.CONTENT_EDITOR, PERMISSIONS.APPROVE_DRAFT)).toBe(false);
    expect(hasPermission(ROLES.AUTHORIZED_APPROVER, PERMISSIONS.APPROVE_DRAFT)).toBe(true);
    expect(hasPermission(ROLES.PRINCIPAL_ADMIN, PERMISSIONS.SYNC_EXTERNAL_SHEET)).toBe(true);

    // Content Editor creates a pending draft (never auto-published)
    const afterDraft = createGovernanceDraft(store, validDraftPayload, {
      actor: 'Editor Ali',
      actorRole: ROLES.CONTENT_EDITOR
    });

    expect(afterDraft.pendingDrafts).toHaveLength(1);
    const createdId = afterDraft.pendingDrafts[0].id;
    expect(afterDraft.approvedKnowledge.some((r) => r.id === createdId)).toBe(false);

    // Content Editor CANNOT approve their own or any draft
    expect(() =>
      reviewGovernanceDraft(afterDraft, createdId, 'approved', {
        reviewer: 'Editor Ali',
        reviewerRole: ROLES.CONTENT_EDITOR,
        reviewNote: 'Trying to self-approve'
      })
    ).toThrow(/RBAC_DENIED/);

    // Authorized Approver MUST provide a review note
    expect(() =>
      reviewGovernanceDraft(afterDraft, createdId, 'approved', {
        reviewer: 'Approver Khan',
        reviewerRole: ROLES.AUTHORIZED_APPROVER,
        reviewNote: ''
      })
    ).toThrow(/REVIEW_NOTE_REQUIRED/);

    // Authorized Approver approves draft into approvedKnowledge and writes audit entry
    const afterApproval = reviewGovernanceDraft(afterDraft, createdId, 'approved', {
      reviewer: 'Approver Khan',
      reviewerRole: ROLES.AUTHORIZED_APPROVER,
      reviewNote: 'Verified against official HED circular'
    });

    const promotedId = createdId.replace(/^draft-/, 'kb-');
    expect(afterApproval.approvedKnowledge.some((r) => r.id === promotedId && r.status === 'approved')).toBe(true);
    expect(afterApproval.pendingDrafts[0].reviewStatus).toBe('approved');
    expect(afterApproval.auditLog[0].action).toBe('draft_approved');

    // Authorized Approver can archive an approved record
    const afterArchive = archiveKnowledgeRecord(afterApproval, promotedId, {
      actor: 'Approver Khan',
      actorRole: ROLES.AUTHORIZED_APPROVER,
      reason: 'Session ended'
    });
    expect(afterArchive.approvedKnowledge.find((r) => r.id === promotedId)?.status).toBe('archived');
  });

  it('rejects drafts missing EN/UR/PS translations or containing sensitive secrets', () => {
    const store = createInitialKnowledgeStore();

    expect(() =>
      createGovernanceDraft(
        store,
        {
          ...validDraftPayload,
          languages: {
            ...validDraftPayload.languages,
            ps: { title: '', summary: '' }
          }
        },
        { actor: 'Editor', actorRole: ROLES.CONTENT_EDITOR }
      )
    ).toThrow(/INVALID_DRAFT/);

    const fakeKey = ['AIza', 'SyDummySecretKey123456789012345'].join('');
    expect(containsSensitivePattern(fakeKey)).toBe(true);
    expect(redactSensitiveText(`Using key ${fakeKey}`)).toBe('Using key [REDACTED]');

    expect(() =>
      createGovernanceDraft(
        store,
        {
          ...validDraftPayload,
          languages: {
            ...validDraftPayload.languages,
            en: { title: 'Leak', summary: `api_key=${fakeKey}` }
          }
        },
        { actor: 'Editor', actorRole: ROLES.CONTENT_EDITOR }
      )
    ).toThrow(/sensitive patterns/i);
  });
});
