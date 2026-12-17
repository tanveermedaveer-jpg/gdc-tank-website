import {
  REQUIRED_KNOWLEDGE_CATEGORIES,
  loadKnowledgeStore,
  normalizeAuditEntry,
  saveKnowledgeStore
} from '../data/collegeKnowledge.js';
import { DEFAULT_ANNOUNCEMENTS } from '../data/defaultAnnouncements.js';
import { COLLEGE_ADDRESS, COLLEGE_PHONE } from './contactDetails.js';
import {
  PERMISSIONS,
  ROLES,
  assertPermission,
  containsSensitivePattern,
  redactSensitiveText
} from './collegeDostRbac.js';

const YEAR_RE = /\b20\d{2}\b/;

export const hasExplicitYear = (dateString) => {
  if (typeof dateString !== 'string' || !dateString.trim()) return false;
  return YEAR_RE.test(dateString);
};

export const isDateExpired = (dateString, referenceDate = new Date()) => {
  if (typeof dateString !== 'string' || !dateString.trim()) return false;
  if (!hasExplicitYear(dateString)) return false;
  const parsed = new Date(dateString.includes('T') ? dateString : `${dateString}T23:59:59Z`);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.getTime() < referenceDate.getTime();
};

/**
 * Agent 1: Audits portal knowledge, announcements, circulars, and contact consistency.
 * Never fabricates fees, deadlines, or exam results.
 */
export const runGovernanceAudit = ({
  knowledgeStore = null,
  announcements = DEFAULT_ANNOUNCEMENTS,
  circulars = [],
  settings = {},
  today = new Date()
} = {}) => {
  const store = knowledgeStore || loadKnowledgeStore();
  const approved = Array.isArray(store?.approvedKnowledge) ? store.approvedKnowledge : [];
  const findings = [];

  // 1. Check approved knowledge items for stale expiry, incomplete source, missing approval, or dead downloads
  for (const record of approved) {
    if (!record.source?.label || !record.source?.documentRef) {
      findings.push({
        id: `finding-source-${record.id}`,
        severity: 'high',
        type: 'incomplete_source',
        targetId: record.id,
        category: record.category,
        message: `Approved record "${record.id}" is missing complete source label or document reference.`
      });
    }

    if (record.status === 'approved' && (!record.approval?.approvedBy || !record.approval?.approvedAt)) {
      findings.push({
        id: `finding-approval-${record.id}`,
        severity: 'high',
        type: 'missing_approval',
        targetId: record.id,
        category: record.category,
        message: `Approved record "${record.id}" lacks recorded human approver metadata.`
      });
    }

    if (record.expiryDate && isDateExpired(record.expiryDate, today)) {
      findings.push({
        id: `finding-expired-${record.id}`,
        severity: 'medium',
        type: 'stale_date',
        targetId: record.id,
        category: record.category,
        message: `Record "${record.id}" expired on ${record.expiryDate} and needs human review/renewal.`
      });
    }

    const langCount = ['en', 'ur', 'ps'].filter(
      (lang) => record.languages?.[lang]?.title && record.languages?.[lang]?.summary
    ).length;
    if (langCount < 3) {
      findings.push({
        id: `finding-i18n-${record.id}`,
        severity: 'medium',
        type: 'incomplete_translation',
        targetId: record.id,
        category: record.category,
        message: `Record "${record.id}" is missing complete EN/UR/PS translations.`
      });
    }
  }

  // 2. Check announcements for yearless dates (e.g., "AUG 24")
  if (Array.isArray(announcements)) {
    for (const notice of announcements) {
      if (notice?.date && !hasExplicitYear(String(notice.date))) {
        findings.push({
          id: `finding-yearless-notice-${notice.id || notice.title}`,
          severity: 'medium',
          type: 'yearless_announcement_date',
          targetId: String(notice.id || notice.title),
          category: 'notices',
          message: `Announcement "${notice.title}" uses yearless date "${notice.date}". Confirm full calendar year before citing.`
        });
      }
    }
  }

  // 3. Check circulars for placeholder '#' download links
  if (Array.isArray(circulars)) {
    for (const circ of circulars) {
      const url = circ?.public_url || circ?.file_url || circ?.url || '';
      if (!url || url === '#') {
        findings.push({
          id: `finding-placeholder-circular-${circ?.id || circ?.title}`,
          severity: 'low',
          type: 'placeholder_download_link',
          targetId: String(circ?.id || circ?.title || 'circular'),
          category: 'downloads',
          message: `Circular "${circ?.title || 'Untitled'}" uses placeholder URL "${url || 'empty'}" and must not be served as a live PDF download.`
        });
      }
    }
  }

  // 4. Check category coverage gaps
  const coveredCategories = new Set(
    approved.filter((item) => item.status === 'approved').map((item) => item.category)
  );
  for (const requiredCat of REQUIRED_KNOWLEDGE_CATEGORIES) {
    if (!coveredCategories.has(requiredCat)) {
      findings.push({
        id: `finding-gap-${requiredCat}`,
        severity: 'medium',
        type: 'missing_category_coverage',
        targetId: requiredCat,
        category: requiredCat,
        message: `Required knowledge category "${requiredCat}" has no active approved record.`
      });
    }
  }

  // 5. Check potential contradictions (e.g. phone/address mismatch with official settings)
  if (settings?.phone && settings.phone.trim() !== COLLEGE_PHONE) {
    findings.push({
      id: 'finding-contradiction-phone',
      severity: 'high',
      type: 'potential_contradiction',
      targetId: 'kb-contact-office',
      category: 'contact',
      message: `Settings phone "${redactSensitiveText(settings.phone)}" differs from canonical contactDetails phone "${COLLEGE_PHONE}". Reconcile via human review.`
    });
  }
  if (settings?.address && settings.address.trim() !== COLLEGE_ADDRESS) {
    findings.push({
      id: 'finding-contradiction-address',
      severity: 'medium',
      type: 'potential_contradiction',
      targetId: 'kb-contact-office',
      category: 'contact',
      message: `Settings address differs from canonical COLLEGE_ADDRESS "${COLLEGE_ADDRESS}". Verify official campus address.`
    });
  }

  return {
    scannedAt: today instanceof Date ? today.toISOString() : new Date().toISOString(),
    totalApproved: approved.length,
    totalFindings: findings.length,
    findings
  };
};

export const validateMultilingualDraft = (draftInput) => {
  const errors = [];

  if (!draftInput || typeof draftInput !== 'object') {
    return { valid: false, errors: ['Draft payload is required.'] };
  }

  if (!draftInput.category || !String(draftInput.category).trim()) {
    errors.push('Category is required.');
  }

  if (!draftInput.source?.label?.trim() || !draftInput.source?.documentRef?.trim()) {
    errors.push('Source label and source document reference are required.');
  }

  const langs = ['en', 'ur', 'ps'];
  for (const lang of langs) {
    const block = draftInput.languages?.[lang];
    if (!block?.title?.trim() || !block?.summary?.trim()) {
      errors.push(`Language "${lang.toUpperCase()}" requires both title and summary.`);
    }
  }

  const serialized = JSON.stringify(draftInput);
  if (containsSensitivePattern(serialized)) {
    errors.push('Draft contains sensitive patterns (API key, password, token, CNIC, or private number) and is blocked.');
  }

  return {
    valid: errors.length === 0,
    errors
  };
};

/**
 * Creates a draft in `pendingDrafts` ONLY (never publishes directly to `approvedKnowledge`).
 */
export const createGovernanceDraft = (
  store,
  draftInput,
  { actor = 'Content Editor', actorRole = ROLES.CONTENT_EDITOR, persist = false } = {}
) => {
  assertPermission(actorRole, PERMISSIONS.CREATE_DRAFT, 'create_draft');

  const validation = validateMultilingualDraft(draftInput);
  if (!validation.valid) {
    throw new Error(`INVALID_DRAFT: ${validation.errors.join(' ')}`);
  }

  const current = store || loadKnowledgeStore();
  const now = new Date().toISOString();
  const draftId = draftInput.id || `draft-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  const newDraft = {
    id: String(draftId),
    category: String(draftInput.category).trim(),
    languages: {
      en: {
        title: draftInput.languages.en.title.trim(),
        summary: draftInput.languages.en.summary.trim(),
        details: (draftInput.languages.en.details || draftInput.languages.en.summary).trim()
      },
      ur: {
        title: draftInput.languages.ur.title.trim(),
        summary: draftInput.languages.ur.summary.trim(),
        details: (draftInput.languages.ur.details || draftInput.languages.ur.summary).trim()
      },
      ps: {
        title: draftInput.languages.ps.title.trim(),
        summary: draftInput.languages.ps.summary.trim(),
        details: (draftInput.languages.ps.details || draftInput.languages.ps.summary).trim()
      }
    },
    source: {
      label: draftInput.source.label.trim(),
      documentRef: draftInput.source.documentRef.trim(),
      verifiedBy: '',
      verifiedAt: ''
    },
    relatedRoutes: Array.isArray(draftInput.relatedRoutes) ? draftInput.relatedRoutes : [],
    downloads: Array.isArray(draftInput.downloads)
      ? draftInput.downloads.filter((d) => d && d.url && d.url !== '#')
      : [],
    effectiveDate: draftInput.effectiveDate || now.slice(0, 10),
    expiryDate: draftInput.expiryDate || '',
    status: 'draft',
    createdBy: redactSensitiveText(actor),
    createdByRole: actorRole,
    createdAt: now,
    reviewStatus: 'pending_review',
    reviewNote: draftInput.reviewNote ? redactSensitiveText(draftInput.reviewNote) : '',
    reviewedBy: '',
    reviewedAt: '',
    approverRole: ''
  };

  const auditEntry = normalizeAuditEntry({
    timestamp: now,
    action: 'draft_created',
    actor,
    actorRole,
    targetType: 'pending_draft',
    targetId: newDraft.id,
    changedFields: ['category', 'languages', 'source', 'reviewStatus'],
    sourceRef: newDraft.source.documentRef,
    summary: `Created multilingual draft "${newDraft.id}" for human review.`
  });

  const nextStore = {
    ...current,
    pendingDrafts: [newDraft, ...(current.pendingDrafts || [])],
    auditLog: [auditEntry, ...(current.auditLog || [])]
  };

  return persist ? saveKnowledgeStore(nextStore) : nextStore;
};

/**
 * Approves or rejects a draft. Enforces RBAC (Content Editor cannot approve; agents cannot self-approve).
 */
export const reviewGovernanceDraft = (
  store,
  draftId,
  decision,
  {
    reviewer = 'Authorized Approver',
    reviewerRole = ROLES.AUTHORIZED_APPROVER,
    reviewNote = '',
    persist = false
  } = {}
) => {
  if (decision !== 'approved' && decision !== 'rejected') {
    throw new Error('INVALID_DECISION: Decision must be "approved" or "rejected".');
  }

  const requiredPerm =
    decision === 'approved' ? PERMISSIONS.APPROVE_DRAFT : PERMISSIONS.REJECT_DRAFT;
  assertPermission(reviewerRole, requiredPerm, `review_draft:${decision}`);

  const current = store || loadKnowledgeStore();
  const draftIndex = (current.pendingDrafts || []).findIndex((d) => d.id === draftId);
  if (draftIndex === -1) {
    throw new Error(`DRAFT_NOT_FOUND: Draft "${draftId}" does not exist.`);
  }

  const targetDraft = current.pendingDrafts[draftIndex];
  const validation = validateMultilingualDraft(targetDraft);
  if (decision === 'approved' && !validation.valid) {
    throw new Error(`CANNOT_APPROVE_INCOMPLETE_DRAFT: ${validation.errors.join(' ')}`);
  }

  if (!reviewNote || !String(reviewNote).trim()) {
    throw new Error('REVIEW_NOTE_REQUIRED: A human review note is mandatory when approving or rejecting a draft.');
  }

  const now = new Date().toISOString();
  const safeNote = redactSensitiveText(String(reviewNote).trim());

  const updatedDraft = {
    ...targetDraft,
    reviewStatus: decision,
    reviewNote: safeNote,
    reviewedBy: redactSensitiveText(reviewer),
    reviewedAt: now,
    approverRole: reviewerRole
  };

  let nextApproved = [...(current.approvedKnowledge || [])];
  if (decision === 'approved') {
    const approvedRecord = {
      id: targetDraft.targetRecordId || targetDraft.id.replace(/^draft-/, 'kb-'),
      category: targetDraft.category,
      languages: targetDraft.languages,
      source: {
        ...targetDraft.source,
        verifiedBy: redactSensitiveText(reviewer),
        verifiedAt: now
      },
      relatedRoutes: targetDraft.relatedRoutes || [],
      downloads: targetDraft.downloads || [],
      effectiveDate: targetDraft.effectiveDate || now.slice(0, 10),
      expiryDate: targetDraft.expiryDate || '',
      status: 'approved',
      approval: {
        approvedBy: redactSensitiveText(reviewer),
        approverRole: reviewerRole,
        approvedAt: now,
        reviewNote: safeNote
      }
    };

    const existingIdx = nextApproved.findIndex((item) => item.id === approvedRecord.id);
    if (existingIdx >= 0) {
      nextApproved[existingIdx] = approvedRecord;
    } else {
      nextApproved = [approvedRecord, ...nextApproved];
    }
  }

  const nextDrafts = current.pendingDrafts.map((d, idx) => (idx === draftIndex ? updatedDraft : d));

  const auditEntry = normalizeAuditEntry({
    timestamp: now,
    action: decision === 'approved' ? 'draft_approved' : 'draft_rejected',
    actor: reviewer,
    actorRole: reviewerRole,
    targetType: decision === 'approved' ? 'approved_knowledge' : 'pending_draft',
    targetId: targetDraft.id,
    changedFields: ['reviewStatus', 'approval', 'reviewNote'],
    sourceRef: targetDraft.source?.documentRef || '',
    summary: `Human ${decision} draft "${targetDraft.id}" (${safeNote}).`
  });

  const nextStore = {
    ...current,
    approvedKnowledge: nextApproved,
    pendingDrafts: nextDrafts,
    auditLog: [auditEntry, ...(current.auditLog || [])]
  };

  return persist ? saveKnowledgeStore(nextStore) : nextStore;
};

export const archiveKnowledgeRecord = (
  store,
  recordId,
  { actor = 'Authorized Approver', actorRole = ROLES.AUTHORIZED_APPROVER, reason = 'Archived by reviewer', persist = false } = {}
) => {
  assertPermission(actorRole, PERMISSIONS.ARCHIVE_APPROVED_KB, 'archive_approved_kb');

  const current = store || loadKnowledgeStore();
  const target = (current.approvedKnowledge || []).find((r) => r.id === recordId);
  if (!target) {
    throw new Error(`RECORD_NOT_FOUND: Knowledge record "${recordId}" not found.`);
  }

  const now = new Date().toISOString();
  const nextApproved = current.approvedKnowledge.map((r) =>
    r.id === recordId ? { ...r, status: 'archived' } : r
  );

  const auditEntry = normalizeAuditEntry({
    timestamp: now,
    action: 'record_archived',
    actor,
    actorRole,
    targetType: 'approved_knowledge',
    targetId: recordId,
    changedFields: ['status'],
    sourceRef: target.source?.documentRef || '',
    summary: `Archived knowledge record "${recordId}" (${redactSensitiveText(reason)}).`
  });

  const nextStore = {
    ...current,
    approvedKnowledge: nextApproved,
    auditLog: [auditEntry, ...(current.auditLog || [])]
  };

  return persist ? saveKnowledgeStore(nextStore) : nextStore;
};
