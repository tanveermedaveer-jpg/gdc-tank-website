import {
  COLLEGE_KNOWLEDGE_SCHEMA_VERSION,
  COLLEGE_KNOWLEDGE_STORE,
  KNOWLEDGE_CATEGORIES
} from './collegeKnowledge.js';
import { getAdminSession } from './adminAuth.js';
import { DEFAULT_ANNOUNCEMENT_REVIEW_METADATA } from './defaultAnnouncements.js';

const STORAGE_KEY = `casdct_college_knowledge_store_v${COLLEGE_KNOWLEDGE_SCHEMA_VERSION}`;
const LEGACY_STORAGE_KEY = `casdct_college_knowledge_store_v${COLLEGE_KNOWLEDGE_SCHEMA_VERSION - 1}`;
const STORE_UPDATED_EVENT = 'casdct_college_knowledge_updated';
const MAX_SOURCE_AGE_MS = 365 * 24 * 60 * 60 * 1000;
const SENSITIVE_PATTERNS = [
  /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i,
  /\b\d{5}-?\d{7}-?\d\b/,
  /\b(?:\+?92[\s-]?)?0?3\d{2}[\s-]?\d{7}\b/,
  /\b(?:api[\s_-]?key|password|passwd|secret|access[\s_-]?token)\s*[:=]/i,
  /\bAIza[0-9A-Za-z_-]{30,}\b/,
  /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\./,
  /\b(?:exam(?:ination)?\s+)?results?\s+(?:for|of)\s+(?:a\s+)?(?:student|candidate)\b/i,
  /\b(?:exam(?:ination)?\s+)?results?\s+(?:for|of)\s+(?:[A-Z][a-z]{2,}(?:\s+[A-Z][a-z]{2,}){0,2})\b/,
  /\b(?:[A-Z][a-z]{2,}(?:\s+[A-Z][a-z]{2,}){0,2})\s+(?:passed|failed|scored|secured)\b/,
  /\b(?:student|candidate)\s+(?:name|roll|result|marks?|grade|score)\b/i,
  /\b\d{1,3}\s*(?:marks|percent|%)\b|\bmarks?\s*[:=]\s*\d{1,3}\b/i,
  /\bgrades?\s*[:=]\s*[A-F][+-]?\b/i,
  /\broll\s*(?:no|number)\s*[:#-]?\s*\d{4,}\b/i
];
const ALLOWED_FINDING_CODES = new Set([
  'missing_required_field',
  'missing_approval',
  'missing_source',
  'invalid_source',
  'invalid_source_date',
  'future_source_date',
  'stale_source',
  'invalid_validity_date',
  'expired_knowledge',
  'potential_conflict',
  'missing_category_knowledge',
  'incomplete_public_content',
  'expired_public_date',
  'unverified_public_date',
  'ambiguous_public_date',
  'sensitive_content_skipped'
]);

const PUBLIC_CATEGORY_REVIEW_MANIFEST = [
  {
    id: 'public-announcements',
    category: 'announcements',
    title: 'Public announcements',
    route: '/all-announcements',
    source: {
      id: 'public-announcement-fallback-metadata',
      kind: 'college_page',
      title: 'Static public announcement fallback metadata',
      locator: 'src/lib/defaultAnnouncements.js#DEFAULT_ANNOUNCEMENT_REVIEW_METADATA',
      checkedAt: null
    }
  },
  {
    id: 'faculty-directory',
    category: 'faculty',
    title: 'Faculty directory',
    route: '/faculty',
    source: {
      id: 'public-faculty-route',
      kind: 'college_page',
      title: 'Faculty page route',
      locator: 'src/App.jsx;src/pages/Faculty.jsx',
      checkedAt: null
    }
  },
  {
    id: 'examinations',
    category: 'examinations',
    title: 'Examination and result guidance',
    route: '/examination',
    source: {
      id: 'public-examination-route',
      kind: 'college_page',
      title: 'Examination page route',
      locator: 'src/App.jsx;src/pages/Examination.jsx',
      checkedAt: null
    }
  },
  {
    id: 'academic-programs',
    category: 'programs',
    title: 'Academic programs',
    route: '/academics',
    source: {
      id: 'public-program-routes',
      kind: 'college_page',
      title: 'Academic program page routes',
      locator: 'src/App.jsx;src/pages/Academics/ProgramDetail.jsx;src/pages/BSPrograms.jsx',
      checkedAt: null
    }
  },
  {
    id: 'approved-downloads',
    category: 'downloads',
    title: 'Approved public downloads',
    route: '/examination',
    requiresDownloadLink: true,
    source: {
      id: 'public-download-routes',
      kind: 'college_page',
      title: 'Public document page routes',
      locator: 'src/App.jsx;src/pages/Examination.jsx;src/pages/Admission.jsx',
      checkedAt: null
    }
  },
  {
    id: 'library-services',
    category: 'library',
    title: 'Library and digital library guidance',
    route: '/facilities',
    source: {
      id: 'public-library-facilities-page',
      kind: 'college_page',
      title: 'Campus facilities page route',
      locator: 'src/App.jsx;src/pages/Facilities.jsx',
      checkedAt: null
    }
  },
  {
    id: 'scholarships',
    category: 'scholarships',
    title: 'Scholarship guidance',
    route: '/all-announcements',
    source: {
      id: 'public-scholarship-notice-route',
      kind: 'college_page',
      title: 'Public announcement page route',
      locator: 'src/App.jsx;src/pages/AllAnnouncements.jsx',
      checkedAt: null
    }
  },
  {
    id: 'careers',
    category: 'careers',
    title: 'Career guidance',
    route: '/academics',
    source: {
      id: 'public-career-program-route',
      kind: 'college_page',
      title: 'Academic program page route',
      locator: 'src/App.jsx;src/pages/Academics/ProgramDetail.jsx',
      checkedAt: null
    }
  },
  {
    id: 'quality-assurance-reports',
    category: 'quality_assurance',
    title: 'QEC and institutional reports',
    route: null,
    relatedRoute: '/about/vision',
    source: {
      id: 'public-quality-assurance-route-inventory',
      kind: 'college_page',
      title: 'Public route inventory; no dedicated QEC route is configured',
      locator: 'src/App.jsx',
      checkedAt: null
    }
  }
];

const clone = (value) => JSON.parse(JSON.stringify(value));
const isRecord = (value) => Boolean(value && typeof value === 'object' && !Array.isArray(value));
const isRestrictedText = (value) => typeof value === 'string'
  && SENSITIVE_PATTERNS.some((pattern) => pattern.test(value));
const isValidDate = (value) => typeof value === 'string' && Number.isFinite(Date.parse(value));
const createId = (prefix) => {
  const suffix = globalThis.crypto?.randomUUID?.()
    || `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${suffix}`;
};

function assertSafeText(value, field) {
  if (typeof value !== 'string' || value.length > 2000) {
    throw new Error(`${field} must be text no longer than 2,000 characters.`);
  }
  if (isRestrictedText(value)) {
    throw new Error(`${field} contains restricted personal, credential, or examination-result data.`);
  }
}

function assertSafeTextTree(value, field) {
  if (typeof value === 'string') {
    assertSafeText(value, field);
  } else if (Array.isArray(value)) {
    value.forEach((item, index) => assertSafeTextTree(item, `${field}.${index}`));
  } else if (isRecord(value)) {
    Object.entries(value).forEach(([key, item]) => assertSafeTextTree(item, `${field}.${key}`));
  }
}

function isSafeSourceLocator(locator) {
  if (typeof locator !== 'string' || !locator.trim() || locator.length > 500) return false;
  if (/^\/(?!\/)/.test(locator)) return true;
  const localPaths = locator.split(';');
  if (localPaths.every((path) => (
    /^(?:src|public)\/[a-z0-9_.,/#-]+$/i.test(path) &&
    !path.split('/').includes('..')
  ))) return true;
  try {
    const url = new URL(locator);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}

function isSafeKnowledgeLink(href) {
  if (typeof href !== 'string' || !href.trim()) return false;
  if (/^\/(?!\/)/.test(href)) return true;
  try {
    const url = new URL(href);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}

function assertSafeSource(source, field = 'Source') {
  if (!isRecord(source)) throw new Error(`${field} is required.`);
  assertSafeText(source.id, `${field} ID`);
  assertSafeText(source.title, `${field} title`);
  assertSafeText(source.locator, `${field} locator`);
  if (!source.id.trim() || !source.title.trim()) throw new Error(`${field} needs a title and identifier.`);
  if (!isSafeSourceLocator(source.locator)) {
    throw new Error(`${field} must point to a site path or an HTTPS source.`);
  }
  if (source.checkedAt !== null && source.checkedAt !== undefined && !isValidDate(source.checkedAt)) {
    throw new Error(`${field} review date is invalid.`);
  }
  if (!['college_page', 'official_document', 'official_notice', 'human_confirmation', 'project_implementation'].includes(source.kind)) {
    throw new Error(`${field} type is not supported.`);
  }
}

function isSafeSourceMetadata(source) {
  return isRecord(source) &&
    typeof source.id === 'string' &&
    typeof source.title === 'string' &&
    !isRestrictedText(source.id) &&
    !isRestrictedText(source.title) &&
    !isRestrictedText(source.locator) &&
    isSafeSourceLocator(source.locator) &&
    ['college_page', 'official_document', 'official_notice', 'human_confirmation', 'project_implementation'].includes(source.kind);
}

function assertSafeEntry(entry, label) {
  if (!isRecord(entry)) throw new Error(`${label} is invalid.`);
  if (
    !isRecord(entry.content) ||
    !Array.isArray(entry.keywords) ||
    !Array.isArray(entry.audiences) ||
    !Array.isArray(entry.routes) ||
    !Array.isArray(entry.links) ||
    !Array.isArray(entry.sources)
  ) {
    throw new Error(`${label} has an unsupported field structure.`);
  }
  if (!KNOWLEDGE_CATEGORIES.includes(entry.category)) {
    throw new Error(`${label} has an unsupported category.`);
  }
  assertSafeTextTree(entry, label);
  assertSafeText(entry.id, `${label} ID`);
  assertSafeText(entry.category, `${label} category`);
  for (const [field, value] of Object.entries(entry.content || {})) {
    assertSafeText(value, `${label} content ${field}`);
  }
  assertSafeText(entry.title, `${label} title`);
  for (const keyword of entry.keywords || []) assertSafeText(keyword, `${label} keyword`);
  for (const audience of entry.audiences || []) assertSafeText(audience, `${label} audience`);
  for (const route of entry.routes || []) assertSafeText(route, `${label} route`);
  for (const source of entry.sources || []) assertSafeSource(source, `${label} source`);
  for (const link of entry.links || []) {
    assertSafeText(link?.href, `${label} link`);
    if (link?.href && !isSafeKnowledgeLink(link.href)) throw new Error(`${label} contains an unsafe link.`);
    for (const value of Object.values(link?.label || {})) assertSafeText(value, `${label} link label`);
  }
  if (entry.uploadGuidance) {
    for (const key of ['purpose', 'acceptedFormats', 'notes']) {
      for (const value of Object.values(entry.uploadGuidance[key] || {})) {
        assertSafeText(value, `${label} upload guidance`);
      }
    }
    if (entry.uploadGuidance.destinationRoute) {
      assertSafeText(entry.uploadGuidance.destinationRoute, `${label} upload destination`);
      if (!isSafeKnowledgeLink(entry.uploadGuidance.destinationRoute)) throw new Error(`${label} has an unsafe upload destination.`);
    }
  }
  if (entry.approval) {
    assertSafeText(entry.approval.approvedBy, `${label} approver`);
    assertSafeText(entry.approval.note, `${label} approval note`);
    if (!isValidDate(entry.approval.approvedAt)) throw new Error(`${label} approval date is invalid.`);
  }
  if (entry.validity) {
    ['validFrom', 'validUntil', 'checkedAt'].forEach((field) => {
      const value = entry.validity[field];
      if (value !== null && value !== undefined && value !== '' && !isValidDate(value)) {
        throw new Error(`${label} validity date is invalid.`);
      }
    });
    if (
      isValidDate(entry.validity.validFrom) &&
      isValidDate(entry.validity.validUntil) &&
      Date.parse(entry.validity.validUntil) < Date.parse(entry.validity.validFrom)
    ) {
      throw new Error(`${label} validity period is inconsistent.`);
    }
  }
}

function emptyPersistedStore() {
  return {
    schemaVersion: COLLEGE_KNOWLEDGE_SCHEMA_VERSION,
    approvedKnowledge: [],
    pendingDrafts: [],
    auditLog: [],
    deletedKnowledgeIds: []
  };
}

function readPersistedStore() {
  if (typeof window === 'undefined') return emptyPersistedStore();
  const raw = window.localStorage.getItem(STORAGE_KEY) || window.localStorage.getItem(LEGACY_STORAGE_KEY);
  if (!raw) return emptyPersistedStore();

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('The saved College Dost knowledge data is unreadable. Ask an administrator to review local browser storage.');
  }
  if (
    !isRecord(parsed) ||
    ![COLLEGE_KNOWLEDGE_SCHEMA_VERSION, COLLEGE_KNOWLEDGE_SCHEMA_VERSION - 1].includes(parsed.schemaVersion) ||
    !Array.isArray(parsed.approvedKnowledge) ||
    !Array.isArray(parsed.pendingDrafts) ||
    !Array.isArray(parsed.auditLog)
  ) {
    throw new Error('The saved College Dost knowledge data has an unsupported structure.');
  }
  parsed.schemaVersion = COLLEGE_KNOWLEDGE_SCHEMA_VERSION;
  parsed.deletedKnowledgeIds = Array.isArray(parsed.deletedKnowledgeIds) ? parsed.deletedKnowledgeIds.filter((id) => typeof id === 'string') : [];
  parsed.approvedKnowledge.forEach((entry) => {
    assertSafeEntry(entry, 'Saved knowledge');
    if (
      !entry.approval?.approvedBy ||
      !isValidDate(entry.approval.approvedAt) ||
      !Array.isArray(entry.sources) ||
      !entry.sources.some((source) => source?.title && source?.locator && isValidDate(source.checkedAt)) ||
      !isValidDate(entry.validity?.checkedAt)
    ) {
      throw new Error('Saved approved knowledge is missing human approval or source verification metadata.');
    }
  });
  parsed.pendingDrafts.forEach((draft) => {
    if (!isRecord(draft) || !isRecord(draft.proposedEntry)) {
      throw new Error('A saved knowledge draft has an unsupported structure.');
    }
    assertSafeTextTree(draft, 'Saved draft');
    assertSafeText(draft.id, 'Saved draft ID');
    assertSafeText(draft.changeReason, 'Saved draft reason');
    if (draft.review?.note) assertSafeText(draft.review.note, 'Saved review note');
    assertSafeEntry(draft.proposedEntry, 'Saved draft');
    (draft.sources || []).forEach((source) => assertSafeSource(source, 'Saved draft source'));
  });
  parsed.auditLog.forEach((event) => {
    if (!isRecord(event) || typeof event.summary !== 'string' || !Array.isArray(event.sources)) {
      throw new Error('A saved governance audit record has an unsupported structure.');
    }
    const allowedKeys = new Set([
      'id', 'actorType', 'actorId', 'actorRole', 'action', 'approvalStatus',
      'entityType', 'entityId', 'occurredAt', 'changedFields', 'sources',
      'summary', 'initiatedBy'
    ]);
    if (Object.keys(event).some((key) => !allowedKeys.has(key))) {
      throw new Error('An audit record contains an unsupported field.');
    }
    if (
      !['human', 'agent1', 'agent2', 'system'].includes(event.actorType) ||
      !['draft_created', 'draft_updated', 'draft_approved', 'draft_rejected', 'draft_deleted', 'kb_record_updated', 'kb_record_archived', 'kb_record_unarchived', 'kb_record_deleted', 'audit_scan_completed'].includes(event.action) ||
      !['draft', 'pending_review', 'approved', 'rejected', 'archived', 'deleted', 'completed', 'Verified', 'not_applicable'].includes(event.approvalStatus) ||
      !['approved_knowledge', 'pending_draft', 'governance_scan_run'].includes(event.entityType)
    ) {
      throw new Error('An audit record contains an unsupported action or status.');
    }
    assertSafeTextTree(event, 'Audit record');
    ['id', 'actorType', 'actorId', 'actorRole', 'action', 'approvalStatus', 'entityType', 'entityId'].forEach((field) => {
      assertSafeText(event[field], `Audit ${field}`);
    });
    assertSafeText(event.summary, 'Audit summary');
    if (!isValidDate(event.occurredAt) || !Array.isArray(event.changedFields)) {
      throw new Error('An audit record is missing its timestamp or changed-field list.');
    }
    event.changedFields.forEach((field) => assertSafeText(field, 'Audit changed field'));
    if (event.initiatedBy) {
      assertSafeText(event.initiatedBy.id, 'Audit initiator');
      assertSafeText(event.initiatedBy.role, 'Audit initiator role');
    }
    (event.sources || []).forEach((source) => assertSafeSource(source, 'Audit source'));
  });
  parsed.auditLog = parsed.auditLog.slice(-200);
  return parsed;
}

export function getCollegeKnowledgeStore() {
  const persisted = readPersistedStore();
  const approvedById = new Map(
    COLLEGE_KNOWLEDGE_STORE.approvedKnowledge.map((entry) => [entry.id, clone(entry)])
  );
  persisted.approvedKnowledge.forEach((entry) => approvedById.set(entry.id, clone(entry)));
  persisted.deletedKnowledgeIds.forEach((id) => approvedById.delete(id));
  return {
    schemaVersion: COLLEGE_KNOWLEDGE_SCHEMA_VERSION,
    approvedKnowledge: [...approvedById.values()],
    pendingDrafts: clone(persisted.pendingDrafts),
    auditLog: clone(persisted.auditLog),
    deletedKnowledgeIds: [...persisted.deletedKnowledgeIds]
  };
}

export function clearLocalGovernanceAuditLog() {
  const store = readPersistedStore();
  store.auditLog = [];
  return writeStore(store);
}

export function subscribeCollegeKnowledgeStore(onChange, onError = console.error) {
  if (typeof window === 'undefined' || typeof onChange !== 'function') return () => {};
  const notify = () => {
    try {
      onChange(getCollegeKnowledgeStore());
    } catch (error) {
      onError(error);
    }
  };
  window.addEventListener(STORE_UPDATED_EVENT, notify);
  window.addEventListener('storage', notify);
  notify();
  return () => {
    window.removeEventListener(STORE_UPDATED_EVENT, notify);
    window.removeEventListener('storage', notify);
  };
}

function writeStore(store) {
  if (typeof window === 'undefined') throw new Error('College Dost governance requires a browser profile.');
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    throw new Error('College Dost governance data could not be saved in this browser profile.');
  }
  window.dispatchEvent(new Event(STORE_UPDATED_EVENT));
  return getCollegeKnowledgeStore();
}

async function requireAdministrator() {
  const session = await getAdminSession();
  if (!session?.user?.username || session.user.role !== 'admin') {
    throw new Error('An authenticated college administrator is required for this action.');
  }
  assertSafeText(session.user.username, 'Administrator name');
  return { id: session.user.username, role: session.user.role };
}

function sourceSnapshot(source) {
  return {
    id: source.id,
    kind: source.kind,
    title: source.title,
    locator: source.locator,
    checkedAt: source.checkedAt || null
  };
}

function appendAudit(store, {
  actorType,
  actorId,
  actorRole,
  initiatedBy,
  action,
  approvalStatus,
  entityType,
  entityId,
  changedFields = [],
  sources = [],
  summary
}) {
  store.auditLog.push({
    id: createId('audit'),
    actorType,
    actorId,
    actorRole,
    initiatedBy: initiatedBy || { id: actorId, role: actorRole },
    action,
    approvalStatus,
    entityType,
    entityId,
    occurredAt: new Date().toISOString(),
    changedFields,
    sources: sources.map(sourceSnapshot),
    summary
  });
  if (store.auditLog.length > 200) store.auditLog.splice(0, store.auditLog.length - 200);
}

function addFinding(findings, finding) {
  const idPart = /^[a-z0-9._-]{1,100}$/i.test(finding.entityId || '') ? finding.entityId : 'site-content';
  const id = `${finding.code}:${idPart}:${finding.field}`;
  if (findings.some((item) => item.id === id)) return;
  findings.push({ ...finding, id });
}

function getFindingSource(entry, fallbackId, fallbackTitle, fallbackLocator) {
  const source = entry?.sources?.find(isSafeSourceMetadata);
  return source
    ? sourceSnapshot(source)
    : {
      id: fallbackId,
      kind: 'college_page',
      title: fallbackTitle,
      locator: fallbackLocator,
      checkedAt: null
    };
}

function checkKnowledgeEntries(entries, now, findings) {
  const conflictGroups = new Map();
  entries.forEach((entry) => {
    if (!isRecord(entry)) return;
    const entityId = entry.id;
    const safeText = [
      entry.title,
      ...Object.values(entry.content || {}),
      ...(Array.isArray(entry.keywords) ? entry.keywords : [])
    ];
    if (safeText.some(isRestrictedText)) {
      addFinding(findings, {
        code: 'sensitive_content_skipped',
        severity: 'high',
        entityId,
        field: 'knowledge',
        source: getFindingSource(entry, `knowledge-${entityId}`, 'College knowledge entry', '/'),
        recommendation: 'Restricted content was excluded from review. Remove it from the public knowledge source and use an authorized private workflow.'
      });
      return;
    }

    const requiredFields = ['id', 'category', 'title', 'content', 'keywords'];
    requiredFields.forEach((field) => {
      const value = entry[field];
      const missing = field === 'content'
        ? !['en', 'ur', 'ps'].every((language) => typeof value?.[language] === 'string' && value[language].trim())
        : field === 'keywords'
          ? !Array.isArray(value) || value.length === 0
          : typeof value !== 'string' || !value.trim();
      if (missing) {
        addFinding(findings, {
          code: 'missing_required_field',
          severity: 'medium',
          entityId,
          field,
          source: getFindingSource(entry, `knowledge-${entityId}`, 'College knowledge entry', '/'),
          recommendation: 'Ask a human reviewer to supply the missing information and verify it against an authoritative source.'
        });
      }
    });

    if (!entry.approval?.approvedBy || !isValidDate(entry.approval?.approvedAt)) {
      addFinding(findings, {
        code: 'missing_approval',
        severity: 'high',
        entityId,
        field: 'approval',
        source: getFindingSource(entry, `knowledge-${entityId}`, 'College knowledge entry', '/'),
        recommendation: 'Confirm the approving person and approval date before relying on or publishing this information.'
      });
    }

    if (!Array.isArray(entry.sources) || entry.sources.length === 0) {
      addFinding(findings, {
        code: 'missing_source',
        severity: 'high',
        entityId,
        field: 'sources',
        source: getFindingSource(entry, `knowledge-${entityId}`, 'College knowledge entry', '/'),
        recommendation: 'Attach an authoritative source and have a human verify it; do not infer missing details.'
      });
    } else {
      entry.sources.forEach((source, index) => {
        const checkedAt = Date.parse(source?.checkedAt || '');
        const field = `sources.${index}.checkedAt`;
        const snapshot = getFindingSource({ sources: [source] }, `source-${entityId}`, 'College knowledge source', '/');
        if (!isSafeSourceMetadata(source)) {
          addFinding(findings, {
            code: 'invalid_source',
            severity: 'high',
            entityId,
            field: `sources.${index}`,
            source: snapshot,
            recommendation: 'Replace this source reference with a human-verified college page or authoritative document.'
          });
        } else if (!Number.isFinite(checkedAt)) {
          addFinding(findings, {
            code: 'invalid_source_date',
            severity: 'medium',
            entityId,
            field,
            source: snapshot,
            recommendation: 'Ask a human to confirm when this source was last checked.'
          });
        } else if (checkedAt > now) {
          addFinding(findings, {
            code: 'future_source_date',
            severity: 'medium',
            entityId,
            field,
            source: snapshot,
            recommendation: 'Verify the source-check date with a human reviewer.'
          });
        } else if (now - checkedAt > MAX_SOURCE_AGE_MS) {
          addFinding(findings, {
            code: 'stale_source',
            severity: 'medium',
            entityId,
            field,
            source: snapshot,
            recommendation: 'Re-check this source with an authorized human before using the information.'
          });
        }
      });
    }

    ['validFrom', 'validUntil', 'checkedAt'].forEach((field) => {
      const value = entry.validity?.[field];
      if ((field === 'checkedAt' && !isValidDate(value)) || (value && !isValidDate(value))) {
        addFinding(findings, {
          code: 'invalid_validity_date',
          severity: 'medium',
          entityId,
          field: `validity.${field}`,
          source: getFindingSource(entry, `knowledge-${entityId}`, 'College knowledge entry', '/'),
          recommendation: 'Ask a human to verify this date; do not replace it with an assumed value.'
        });
      }
    });
    if (isValidDate(entry.validity?.validUntil) && Date.parse(entry.validity.validUntil) < now) {
      addFinding(findings, {
        code: 'expired_knowledge',
        severity: 'high',
        entityId,
        field: 'validity.validUntil',
        source: getFindingSource(entry, `knowledge-${entityId}`, 'College knowledge entry', '/'),
        recommendation: 'Have an authorized human confirm whether this information is still current before re-approving it.'
      });
    }

    const uniqueKeywords = [...new Set((Array.isArray(entry.keywords) ? entry.keywords : [])
      .map((keyword) => String(keyword).trim().toLowerCase()).filter(Boolean))];
    uniqueKeywords.forEach((keyword) => {
      const key = `${entry.category}:${keyword}`;
      const group = conflictGroups.get(key) || [];
      group.push(entry);
      conflictGroups.set(key, group);
    });
  });

  conflictGroups.forEach((group) => {
    if (group.length < 2) return;
    const hasConflictingContent = ['en', 'ur', 'ps'].some((language) => (
      new Set(group.map((entry) => entry.content?.[language]?.trim()).filter(Boolean)).size > 1
    ));
    if (hasConflictingContent) {
      addFinding(findings, {
        code: 'potential_conflict',
        severity: 'high',
        entityId: group[0].id,
        field: 'content',
        source: getFindingSource(group[0], `knowledge-${group[0].id}`, 'College knowledge entry', '/'),
        recommendation: 'Compare the overlapping entries and ask an authorized human to resolve the conflict using authoritative sources.'
      });
    }
  });
}

function parsePublicDate(text) {
  const isoDate = text.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
  if (isoDate) {
    const parsed = new Date(`${isoDate[0]}T23:59:59`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  const dayMonth = text.match(/\b(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+(20\d{2})\b/i);
  if (dayMonth) {
    const parsed = new Date(`${dayMonth[2]} ${dayMonth[1]}, ${dayMonth[3]} 23:59:59`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  const monthDay = text.match(/\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),?\s+(20\d{2})\b/i);
  if (monthDay) {
    const parsed = new Date(`${monthDay[1]} ${monthDay[2]}, ${monthDay[3]} 23:59:59`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  const monthYear = text.match(/\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+(20\d{2})\b/i);
  if (!monthYear) return null;
  const monthNumber = new Date(`${monthYear[1]} 1, ${monthYear[2]}`).getMonth();
  return new Date(Number(monthYear[2]), monthNumber + 1, 0, 23, 59, 59);
}

function hasYearlessCalendarDate(text) {
  const month = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
  return new RegExp(`\\b${month}\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?\\b`, 'i').test(text)
    || new RegExp(`\\b\\d{1,2}(?:st|nd|rd|th)?\\s+${month}\\b`, 'i').test(text);
}

function checkDatedPublicField(field, value, entityId, source, now, findings) {
  if (typeof value !== 'string' || !value.trim()) return;
  if (isRestrictedText(value)) {
    addFinding(findings, {
      code: 'sensitive_content_skipped',
      severity: 'high',
      entityId,
      field,
      source,
      recommendation: 'This field was excluded from review because it may contain restricted information. Remove sensitive content from public notices.'
    });
    return;
  }
  const date = parsePublicDate(value);
  if (date && date.getTime() < now) {
    addFinding(findings, {
      code: 'expired_public_date',
      severity: 'high',
      entityId,
      field,
      source,
      recommendation: 'Ask an authorized human to verify, replace, or remove this date. No replacement date has been generated.'
    });
  } else if (hasYearlessCalendarDate(value)) {
    addFinding(findings, {
      code: 'ambiguous_public_date',
      severity: 'medium',
      entityId,
      field,
      source,
      recommendation: 'This date has no year, so its current status cannot be determined. Ask a human to verify it; do not infer a year.'
    });
  } else if (/\b20\d{2}\b/.test(value)) {
    addFinding(findings, {
      code: 'unverified_public_date',
      severity: 'medium',
      entityId,
      field,
      source,
      recommendation: 'Verify this dated detail with an authoritative source before keeping it public.'
    });
  }
}

function checkPublicContent(publicContent, now, findings) {
  const board = publicContent?.noticeBoard || publicContent || {};
  const source = {
    id: 'homepage-notice-board',
    kind: 'college_page',
    title: 'Public homepage notice board',
    locator: '/',
    checkedAt: null
  };
  ['title', 'summary'].forEach((field) => {
    if (typeof board[field] !== 'string' || !board[field].trim()) {
      addFinding(findings, {
        code: 'incomplete_public_content',
        severity: 'medium',
        entityId: 'homepage-notice-board',
        field: `noticeBoard.${field}`,
        source,
        recommendation: 'Ask an authorized human to provide and verify the missing public notice detail.'
      });
    }
  });
  const ticker = Array.isArray(publicContent?.tickerAnnouncements)
    ? publicContent.tickerAnnouncements
    : Array.isArray(board.tickerAnnouncements) ? board.tickerAnnouncements : [];
  if (!ticker.some((item) => typeof item === 'string' && item.trim())) {
    addFinding(findings, {
      code: 'incomplete_public_content',
      severity: 'medium',
      entityId: 'homepage-notice-board',
      field: 'tickerAnnouncements',
      source,
      recommendation: 'Ask an authorized human to provide and verify the public announcements, or confirm that the ticker should be empty.'
    });
  }

  const textFields = [
    ['noticeBoard.title', board.title],
    ['noticeBoard.summary', board.summary],
    ['noticeBoard.deadlineEnglish', board.deadlineEnglish],
    ['noticeBoard.deadlineUrdu', board.deadlineUrdu],
    ...ticker.map((value, index) => [`tickerAnnouncements.${index}`, value])
  ];
  textFields.forEach(([field, value]) => (
    checkDatedPublicField(field, value, 'homepage-notice-board', source, now, findings)
  ));

}

function checkPublicAnnouncements(publicAnnouncements, now, findings) {
  const announcementSource = {
    id: 'public-announcement-fallback-metadata',
    kind: 'college_page',
    title: 'Static public announcement fallback metadata',
    locator: 'src/lib/defaultAnnouncements.js#DEFAULT_ANNOUNCEMENT_REVIEW_METADATA',
    checkedAt: null
  };
  (Array.isArray(publicAnnouncements) ? publicAnnouncements : []).forEach((announcement, index) => {
    if (!isRecord(announcement)) return;
    ['title', 'date'].forEach((field) => (
      checkDatedPublicField(
        `defaultAnnouncements.${index}.${field}`,
        announcement[field],
        'public-announcement-fallbacks',
        announcementSource,
        now,
        findings
      )
    ));
  });
}

function checkPublicCategoryCoverage(approvedKnowledge, findings) {
  const entries = Array.isArray(approvedKnowledge) ? approvedKnowledge : [];
  PUBLIC_CATEGORY_REVIEW_MANIFEST.forEach((item) => {
    const categoryEntries = entries.filter((entry) => entry?.category === item.category);
    const hasRequiredDownload = !item.requiresDownloadLink || categoryEntries.some((entry) => (
      Array.isArray(entry.links) && entry.links.some((link) => link?.kind === 'download')
    ));
    if (categoryEntries.length > 0 && hasRequiredDownload) return;

    addFinding(findings, {
      code: 'missing_category_knowledge',
      severity: 'medium',
      entityId: item.id,
      category: item.category,
      route: item.route,
      relatedRoute: item.relatedRoute,
      field: item.requiresDownloadLink ? 'approvedKnowledge.downloadLinks' : 'approvedKnowledge.category',
      source: item.source,
      recommendation: item.route
        ? `The public page exists, but no approved ${item.title.toLowerCase()} record${item.requiresDownloadLink ? ' with a download link' : ''} is available. If this topic needs guide content, ask a human to add verified details and an authoritative source.`
        : `No dedicated public page or approved ${item.title.toLowerCase()} record is configured. Do not invent a page or report; ask a human to provide a verified source if this information should be published.`
    });
  });
}

export function reviewCollegeContent({
  approvedKnowledge = COLLEGE_KNOWLEDGE_STORE.approvedKnowledge,
  publicContent = null,
  publicAnnouncements = DEFAULT_ANNOUNCEMENT_REVIEW_METADATA,
  now = Date.now()
} = {}) {
  const timestamp = now instanceof Date ? now.getTime() : Number(now);
  if (!Number.isFinite(timestamp)) throw new Error('Content review requires a valid review time.');
  const findings = [];
  checkKnowledgeEntries(Array.isArray(approvedKnowledge) ? approvedKnowledge : [], timestamp, findings);
  if (publicContent) checkPublicContent(publicContent, timestamp, findings);
  checkPublicAnnouncements(publicAnnouncements, timestamp, findings);
  checkPublicCategoryCoverage(approvedKnowledge, findings);
  return findings;
}

function buildDraftFormEntry(draftId, form) {
  if (!KNOWLEDGE_CATEGORIES.includes(form.category)) throw new Error('Choose a supported knowledge category.');
  const source = {
    id: form.sourceId.trim(),
    kind: form.sourceKind,
    title: form.sourceTitle.trim(),
    locator: form.sourceLocator.trim(),
    checkedAt: form.sourceCheckedAt ? new Date(`${form.sourceCheckedAt}T00:00:00`).toISOString() : null
  };
  assertSafeSource(source);
  const keywords = form.keywords.split(',').map((keyword) => keyword.trim()).filter(Boolean);
  const content = {
    en: form.contentEn.trim(),
    ur: form.contentUr.trim(),
    ps: form.contentPs.trim()
  };
  const entry = {
    id: draftId.replace(/^draft-/, 'knowledge-'),
    category: form.category,
    title: form.title.trim(),
    keywords,
    content,
    audiences: [],
    routes: [],
    links: [],
    sources: [source],
    uploadGuidance: null,
    validity: {
      validFrom: form.validFrom ? new Date(`${form.validFrom}T00:00:00`).toISOString() : null,
      validUntil: form.validUntil ? new Date(`${form.validUntil}T23:59:59`).toISOString() : null,
      checkedAt: source.checkedAt
    }
  };
  assertSafeEntry(entry, 'Draft');
  if (
    isValidDate(entry.validity.validFrom) &&
    isValidDate(entry.validity.validUntil) &&
    Date.parse(entry.validity.validUntil) < Date.parse(entry.validity.validFrom)
  ) {
    throw new Error('The validity end date cannot be earlier than the start date.');
  }
  return entry;
}

function validateForApproval(entry, now) {
  if (!KNOWLEDGE_CATEGORIES.includes(entry.category)) throw new Error('Choose a supported knowledge category.');
  if (!entry.title.trim() || !entry.keywords.length || !['en', 'ur', 'ps'].every((language) => entry.content[language]?.trim())) {
    throw new Error('Add a title, at least one keyword, and verified English, Urdu, and Pashto content before approval.');
  }
  if (!entry.sources.length) throw new Error('Add an authoritative source before approval.');
  const [source] = entry.sources;
  assertSafeSource(source);
  if (!['college_page', 'official_document', 'official_notice', 'human_confirmation'].includes(source.kind)) {
    throw new Error('Choose an authoritative source type before approval.');
  }
  if (!isValidDate(source.checkedAt) || Date.parse(source.checkedAt) > now) {
    throw new Error('Enter a valid source-check date that is not in the future.');
  }
  if (entry.validity.validUntil && Date.parse(entry.validity.validUntil) < now) {
    throw new Error('This draft has an expired validity date and cannot be approved.');
  }
}

export async function createKnowledgeDraftFromFinding(finding) {
  const administrator = await requireAdministrator();
  if (
    !isRecord(finding) ||
    !ALLOWED_FINDING_CODES.has(finding.code) ||
    typeof finding.id !== 'string' ||
    !finding.id.startsWith(`${finding.code}:`) ||
    !/^[a-z0-9._:-]{1,250}$/i.test(finding.id) ||
    !/^[a-z0-9_.-]{1,100}$/i.test(finding.field || '') ||
    !finding.source
  ) {
    throw new Error('This review finding cannot be used to create a draft.');
  }
  assertSafeSource(finding.source, 'Finding source');
  const store = getCollegeKnowledgeStore();
  if (store.pendingDrafts.some((draft) => draft.findingId === finding.id && ['draft', 'pending_review'].includes(draft.status))) {
    throw new Error('A draft for this finding already exists.');
  }
  const draftId = createId('draft');
  const source = sourceSnapshot(finding.source);
  const draft = {
    id: draftId,
    findingId: finding.id,
    proposedEntry: {
      id: draftId.replace(/^draft-/, 'knowledge-'),
      category: KNOWLEDGE_CATEGORIES.includes(finding.category) ? finding.category : 'institution',
      title: '',
      keywords: [],
      content: { en: '', ur: '', ps: '' },
      audiences: [],
      routes: [],
      links: [],
      sources: [source],
      uploadGuidance: null,
      validity: { validFrom: null, validUntil: null, checkedAt: null }
    },
    createdBy: 'agent1',
    createdAt: new Date().toISOString(),
    changeReason: finding.code,
    sources: [source],
    status: 'draft',
    review: { reviewedBy: null, reviewedAt: null, note: '' }
  };
  store.pendingDrafts.push(draft);
  appendAudit(store, {
    actorType: 'agent1',
    actorId: 'college-website-governance-agent',
    actorRole: 'agent1',
    initiatedBy: administrator,
    action: 'draft_created',
    approvalStatus: 'draft',
    entityType: 'pending_draft',
    entityId: draftId,
    sources: [source],
    summary: `Review draft created for finding ${finding.code}.`
  });
  return writeStore(store);
}

export async function saveKnowledgeDraft(draftId, form) {
  const administrator = await requireAdministrator();
  const store = getCollegeKnowledgeStore();
  const draft = store.pendingDrafts.find((item) => item.id === draftId);
  if (!draft || !['draft', 'pending_review', 'needs_revision'].includes(draft.status)) {
    throw new Error('This draft is not available for editing.');
  }
  const proposedEntry = buildDraftFormEntry(draftId, form);
  draft.proposedEntry = proposedEntry;
  draft.sources = proposedEntry.sources;
  draft.status = 'pending_review';
  draft.review = { reviewedBy: null, reviewedAt: null, note: '' };
  appendAudit(store, {
    actorType: 'human',
    actorId: administrator.id,
    actorRole: administrator.role,
    action: 'draft_updated',
    approvalStatus: 'pending_review',
    entityType: 'pending_draft',
    entityId: draftId,
    changedFields: ['title', 'category', 'keywords', 'content', 'source', 'validity'],
    sources: draft.sources,
    summary: 'Human reviewer saved draft details; content is not included in this audit record.'
  });
  return writeStore(store);
}

export async function approveKnowledgeDraft(draftId) {
  const administrator = await requireAdministrator();
  const store = getCollegeKnowledgeStore();
  const draft = store.pendingDrafts.find((item) => item.id === draftId);
  if (!draft || !['draft', 'pending_review', 'needs_revision'].includes(draft.status)) {
    throw new Error('This draft is not available for approval.');
  }
  const now = Date.now();
  validateForApproval(draft.proposedEntry, now);
  const approvedAt = new Date(now).toISOString();
  const approvedEntry = {
    ...clone(draft.proposedEntry),
    approval: {
      approvedBy: administrator.id,
      approvedAt,
      note: 'Human-approved in the AI Governance section.'
    },
    updatedAt: approvedAt
  };
  assertSafeEntry(approvedEntry, 'Approved knowledge');
  const existingIndex = store.approvedKnowledge.findIndex((entry) => entry.id === approvedEntry.id);
  if (existingIndex >= 0) store.approvedKnowledge.splice(existingIndex, 1, approvedEntry);
  else store.approvedKnowledge.push(approvedEntry);
  draft.status = 'approved';
  draft.review = {
    reviewedBy: administrator.id,
    reviewedAt: approvedAt,
    note: 'Approved by a human administrator.'
  };
  appendAudit(store, {
    actorType: 'human',
    actorId: administrator.id,
    actorRole: administrator.role,
    action: 'draft_approved',
    approvalStatus: 'approved',
    entityType: 'approved_knowledge',
    entityId: approvedEntry.id,
    changedFields: ['approvedKnowledge', 'draft.status'],
    sources: approvedEntry.sources,
    summary: 'A human administrator approved a sourced knowledge draft.'
  });
  return writeStore(store);
}

export async function rejectKnowledgeDraft(draftId) {
  const administrator = await requireAdministrator();
  const store = getCollegeKnowledgeStore();
  const draft = store.pendingDrafts.find((item) => item.id === draftId);
  if (!draft || !['draft', 'pending_review', 'needs_revision'].includes(draft.status)) {
    throw new Error('This draft is not available for rejection.');
  }
  const reviewedAt = new Date().toISOString();
  draft.status = 'rejected';
  draft.review = {
    reviewedBy: administrator.id,
    reviewedAt,
    note: 'Rejected by a human administrator.'
  };
  appendAudit(store, {
    actorType: 'human',
    actorId: administrator.id,
    actorRole: administrator.role,
    action: 'draft_rejected',
    approvalStatus: 'rejected',
    entityType: 'pending_draft',
    entityId: draft.id,
    changedFields: ['draft.status'],
    sources: draft.sources,
    summary: 'A human administrator rejected a knowledge draft.'
  });
  return writeStore(store);
}

export async function deleteKnowledgeDraft(draftId) {
  const administrator = await requireAdministrator();
  const store = getCollegeKnowledgeStore();
  const index = store.pendingDrafts.findIndex((item) => item.id === draftId && ['draft', 'pending_review', 'needs_revision'].includes(item.status));
  if (index < 0) throw new Error('This draft is not available for deletion.');
  const [draft] = store.pendingDrafts.splice(index, 1);
  appendAudit(store, {
    actorType: 'human',
    actorId: administrator.id,
    actorRole: administrator.role,
    action: 'draft_deleted',
    approvalStatus: 'deleted',
    entityType: 'pending_draft',
    entityId: draftId,
    summary: 'A human administrator deleted a governance draft.'
  });
  return writeStore(store);
}

export async function updateLocalKnowledgeRecord(recordId, form) {
  const administrator = await requireAdministrator();
  const store = getCollegeKnowledgeStore();
  const entry = store.approvedKnowledge.find((item) => item.id === recordId);
  if (!entry) throw new Error('This approved knowledge record is no longer available.');
  const checkedAt = form.sourceCheckedAt ? new Date(`${form.sourceCheckedAt}T00:00:00`).toISOString() : null;
  entry.title = form.title.trim();
  entry.category = form.category;
  entry.keywords = form.keywords.split(',').map((word) => word.trim()).filter(Boolean);
  entry.content = { en: form.contentEn.trim(), ur: form.contentUr.trim(), ps: form.contentPs.trim() };
  entry.sources = [{ id: `source-${recordId}`, kind: 'human_confirmation', title: form.sourceTitle.trim(), locator: form.sourceLocator.trim(), checkedAt }];
  entry.updatedAt = new Date().toISOString();
  assertSafeEntry(entry, 'Approved knowledge');
  appendAudit(store, { actorType: 'human', actorId: administrator.id, actorRole: administrator.role, action: 'kb_record_updated', approvalStatus: 'Verified', entityType: 'approved_knowledge', entityId: recordId, changedFields: ['title', 'category', 'keywords', 'content', 'source'], summary: 'An administrator edited an approved knowledge record.' });
  return writeStore(store);
}

export async function archiveLocalKnowledgeRecord(recordId, archived) {
  const administrator = await requireAdministrator();
  const store = getCollegeKnowledgeStore();
  const entry = store.approvedKnowledge.find((item) => item.id === recordId);
  if (!entry) throw new Error('This approved knowledge record is no longer available.');
  entry.archivedAt = archived ? new Date().toISOString() : null;
  appendAudit(store, { actorType: 'human', actorId: administrator.id, actorRole: administrator.role, action: archived ? 'kb_record_archived' : 'kb_record_unarchived', approvalStatus: archived ? 'archived' : 'Verified', entityType: 'approved_knowledge', entityId: recordId, changedFields: ['archivedAt'], summary: archived ? 'An administrator hid a knowledge record from College Dost AI.' : 'An administrator restored a hidden knowledge record.' });
  return writeStore(store);
}

export async function deleteLocalKnowledgeRecord(recordId) {
  const administrator = await requireAdministrator();
  const store = getCollegeKnowledgeStore();
  const index = store.approvedKnowledge.findIndex((item) => item.id === recordId);
  if (index < 0) throw new Error('This approved knowledge record is no longer available.');
  store.approvedKnowledge.splice(index, 1);
  store.deletedKnowledgeIds = [...new Set([...(store.deletedKnowledgeIds || []), recordId])];
  appendAudit(store, { actorType: 'human', actorId: administrator.id, actorRole: administrator.role, action: 'kb_record_deleted', approvalStatus: 'deleted', entityType: 'approved_knowledge', entityId: recordId, summary: 'An administrator permanently deleted an approved knowledge record.' });
  return writeStore(store);
}

export async function recordManualGovernanceScan(findings) {
  const administrator = await requireAdministrator();
  const store = getCollegeKnowledgeStore();
  appendAudit(store, { actorType: 'human', actorId: administrator.id, actorRole: administrator.role, action: 'audit_scan_completed', approvalStatus: 'completed', entityType: 'governance_scan_run', entityId: '', summary: `Administrator manually completed an audit scan with ${findings.length} finding(s).` });
  return writeStore(store);
}

export const COLLEGE_KNOWLEDGE_STORAGE_KEY = STORAGE_KEY;
export const COLLEGE_KNOWLEDGE_LEGACY_STORAGE_KEY = LEGACY_STORAGE_KEY;
