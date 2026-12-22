import { isSupabaseConfigured, supabase } from './supabase';
import { getCollegeKnowledgeStore, recordManualGovernanceScan as recordLocalManualGovernanceScan } from './collegeDostGovernance.js';

const EMPTY_STORE = { schemaVersion: 5, approvedKnowledge: [], pendingDrafts: [], auditLog: [] };
const NETWORK_ERROR_CODES = new Set(['FETCH_ERROR', 'NETWORK_ERROR', 'TIMEOUT']);
const DRAFT_STATUSES = new Set(['draft', 'pending_review', 'pending', 'approved', 'rejected', 'published']);

export function canFallbackToLocal(error) {
  return !isSupabaseConfigured || NETWORK_ERROR_CODES.has(error?.code) ||
    /failed to fetch|network|timed? ?out|connection refused/i.test(error?.message || '');
}

const asObject = (value) => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
const stringValue = (...values) => values.find((value) => typeof value === 'string') || '';

function mapKnowledgeRecord(row) {
  const payload = asObject(row.payload);
  const content = asObject(payload.content);
  const title = stringValue(row.title, row.content_en, payload.title);
  const updatedAt = row.updated_at || row.created_at || new Date().toISOString();
  const sources = Array.isArray(payload.sources) && payload.sources.length ? payload.sources : [{
    id: `source-${row.id}`,
    kind: 'official_document',
    title: row.source_label || 'Official College Record',
    locator: row.source_document_ref || row.source_url || '/',
    checkedAt: row.source_checked_date || updatedAt
  }];
  return {
    ...payload,
    id: String(row.id),
    refKey: row.ref_key,
    archivedAt: row.archived_at || null,
    title,
    category: row.category || 'institution',
    keywords: Array.isArray(row.keywords) ? row.keywords : [],
    content: {
      en: stringValue(row.content_en, row.summary_en, content.en),
      ur: stringValue(row.content_ur, row.summary_ur, content.ur),
      ps: stringValue(row.content_ps, row.summary_ps, content.ps)
    },
    sources,
    validity: payload.validity || { validFrom: null, validUntil: null, checkedAt: row.source_checked_date || updatedAt },
    approval: payload.approval || { approvedBy: 'College Administration', approvedAt: updatedAt, note: '' },
    updatedAt
  };
}

function mapDraft(row) {
  const payload = asObject(row.payload);
  const proposedEntry = payload.proposedEntry || {
    ...mapKnowledgeRecord(row),
    title: row.title || '',
    content: { en: row.content_en || '', ur: row.content_ur || '', ps: row.content_ps || '' }
  };
  return {
    ...payload,
    id: String(row.id),
    refKey: row.ref_key,
    findingId: row.finding_id,
    proposedEntry,
    createdBy: payload.createdBy || row.created_by || 'admin',
    createdAt: row.created_at,
    changeReason: row.change_reason || '',
    status: row.status,
    review: payload.review || { reviewedBy: null, reviewedAt: null, note: row.notes || '' }
  };
}

function mapAudit(row) {
  const details = asObject(row.details);
  const metadata = asObject(row.metadata);
  return {
    id: String(row.id),
    actorType: metadata.actorType || 'human',
    actorId: String(row.actor_id || 'admin'),
    actorRole: metadata.actorRole || 'admin',
    action: row.action || row.action_type || 'governance_action',
    approvalStatus: metadata.approvalStatus || 'not_applicable',
    entityType: metadata.entityType || 'governance_record',
    entityId: String(metadata.entityId || ''),
    occurredAt: row.created_at,
    changedFields: Array.isArray(metadata.changedFields) ? metadata.changedFields : [],
    sources: Array.isArray(metadata.sources) ? metadata.sources : [],
    summary: row.summary || details.summary || metadata.summary || ''
  };
}

async function requireAdmin() {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured.');
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) throw new Error('Sign in with an authenticated admin account to manage governance data.');
  const { data: profile, error } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
  if (error) throw error;
  if (!profile || !['admin', 'staff'].includes(profile.role)) throw new Error('An admin or staff profile is required for governance changes.');
  return { id: user.id, role: profile.role };
}

export async function loadVerifiedGovernanceKnowledge() {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await supabase.from('governance_kb_records').select('*').eq('status', 'Verified').is('archived_at', null).order('updated_at', { ascending: false });
  if (error) throw error;
  return (data || []).map(mapKnowledgeRecord);
}

export async function loadAdminGovernanceStore() {
  const user = await requireAdmin();
  const [recordsResult, draftsResult, auditResult] = await Promise.all([
    supabase.from('governance_kb_records').select('*').order('updated_at', { ascending: false }),
    supabase.from('governance_drafts').select('*').order('created_at', { ascending: false }),
    supabase.from('governance_audit_logs').select('*').order('created_at', { ascending: false }).limit(200)
  ]);
  for (const result of [recordsResult, draftsResult, auditResult]) if (result.error) throw result.error;
  return {
    ...EMPTY_STORE,
    currentActor: { id: user.id, role: user.role, permissions: { canEditDrafts: true, canReviewDrafts: user.role === 'admin' } },
    approvedKnowledge: (recordsResult.data || []).filter((row) => row.status === 'Verified').map(mapKnowledgeRecord),
    pendingDrafts: (draftsResult.data || []).map(mapDraft),
    auditLog: (auditResult.data || []).map(mapAudit)
  };
}

function draftPayload(draft, status = draft.status) {
  const entry = draft.proposedEntry || {};
  const source = entry.sources?.[0] || draft.sources?.[0] || {};
  const content = entry.content || {};
  return {
    finding_id: draft.findingId || null,
    title: entry.title || '',
    category: entry.category || 'institution',
    status,
    content_en: content.en || '',
    content_ur: content.ur || '',
    content_ps: content.ps || '',
    summary_en: content.en || '',
    summary_ur: content.ur || '',
    summary_ps: content.ps || '',
    keywords: Array.isArray(entry.keywords) ? entry.keywords : [],
    notes: draft.review?.note || '',
    change_reason: draft.changeReason || '',
    source_label: source.title || '',
    source_url: /^https:\/\//i.test(source.locator || '') ? source.locator : '',
    source_document_ref: source.locator || '',
    source_checked_date: source.checkedAt ? source.checkedAt.slice(0, 10) : null,
    payload: { ...draft, status }
  };
}

function formToDraft(draft, form) {
  const checkedAt = form.sourceCheckedAt ? new Date(`${form.sourceCheckedAt}T00:00:00`).toISOString() : null;
  const proposedEntry = {
    ...draft.proposedEntry,
    category: form.category,
    title: form.title.trim(),
    keywords: form.keywords.split(',').map((word) => word.trim()).filter(Boolean),
    content: { en: form.contentEn.trim(), ur: form.contentUr.trim(), ps: form.contentPs.trim() },
    sources: [{ id: form.sourceId || `source-${draft.id}`, kind: form.sourceKind || 'human_confirmation', title: form.sourceTitle.trim(), locator: form.sourceLocator.trim(), checkedAt }],
    validity: { validFrom: null, validUntil: null, checkedAt }
  };
  return { ...draft, proposedEntry, sources: proposedEntry.sources, status: 'pending_review', updatedAt: new Date().toISOString() };
}

export async function createSupabaseGovernanceDraft(finding) {
  const user = await requireAdmin();
  const timestamp = new Date().toISOString();
  const draft = {
    findingId: finding.id,
    proposedEntry: { category: finding.category || 'institution', title: '', keywords: [], content: { en: '', ur: '', ps: '' }, sources: [finding.source], validity: { validFrom: null, validUntil: null, checkedAt: finding.source?.checkedAt || null } },
    createdBy: user.id,
    createdAt: timestamp,
    changeReason: finding.code || 'manual_record',
    sources: [finding.source],
    status: 'draft',
    review: { reviewedBy: null, reviewedAt: null, note: '' }
  };
  const { error } = await supabase.from('governance_drafts').insert(draftPayload(draft));
  if (error) throw error;
  await writeGovernanceAudit(user, 'draft_created', 'A governance draft was created for human review.', { entityType: 'pending_draft', approvalStatus: 'draft', findingId: finding.id });
  return loadAdminGovernanceStore();
}

export async function saveSupabaseGovernanceDraft(draftId, form) {
  const user = await requireAdmin();
  const { data: row, error: loadError } = await supabase.from('governance_drafts').select('*').eq('id', draftId).single();
  if (loadError) throw loadError;
  const draft = formToDraft(mapDraft(row), form);
  const { error } = await supabase.from('governance_drafts').update(draftPayload(draft, 'pending_review')).eq('id', draftId);
  if (error) throw error;
  await writeGovernanceAudit(user, 'draft_updated', 'Human reviewer saved draft details; content is not included in this audit record.', { entityType: 'pending_draft', entityId: draftId, approvalStatus: 'pending_review', changedFields: ['title', 'category', 'keywords', 'content', 'source'] });
  return loadAdminGovernanceStore();
}

export async function deleteSupabaseGovernanceDraft(draftId) {
  const user = await requireAdmin();
  const { data: draft, error: lookupError } = await supabase.from('governance_drafts').select('id, status').eq('id', draftId).single();
  if (lookupError) throw lookupError;
  if (!DRAFT_STATUSES.has(draft.status) || ['approved', 'published', 'rejected'].includes(draft.status)) {
    throw new Error('Only an open governance draft can be deleted.');
  }
  const { error } = await supabase.from('governance_drafts').delete().eq('id', draftId);
  if (error) throw error;
  await writeGovernanceAudit(user, 'draft_deleted', 'A human administrator deleted a governance draft.', { entityType: 'pending_draft', entityId: draftId, approvalStatus: 'deleted' });
  return loadAdminGovernanceStore();
}

export async function updateSupabaseGovernanceRecord(recordId, form) {
  const user = await requireAdmin();
  const { data: record, error: lookupError } = await supabase.from('governance_kb_records').select('payload').eq('id', recordId).single();
  if (lookupError) throw lookupError;
  const checkedDate = form.sourceCheckedAt || null;
  const source = { id: `source-${recordId}`, kind: 'human_confirmation', title: form.sourceTitle.trim(), locator: form.sourceLocator.trim(), checkedAt: checkedDate ? new Date(`${checkedDate}T00:00:00`).toISOString() : null };
  const content = { en: form.contentEn.trim(), ur: form.contentUr.trim(), ps: form.contentPs.trim() };
  const entry = { ...asObject(record.payload), title: form.title.trim(), category: form.category, keywords: form.keywords.split(',').map((word) => word.trim()).filter(Boolean), content, sources: [source] };
  const { error } = await supabase.from('governance_kb_records').update({
    title: entry.title,
    category: entry.category,
    content_en: content.en,
    content_ur: content.ur,
    content_ps: content.ps,
    summary_en: content.en,
    summary_ur: content.ur,
    summary_ps: content.ps,
    keywords: entry.keywords,
    source_label: source.title,
    source_url: /^https:\/\//i.test(source.locator) ? source.locator : '',
    source_document_ref: source.locator,
    source_checked_date: checkedDate,
    payload: entry
  }).eq('id', recordId);
  if (error) throw error;
  await writeGovernanceAudit(user, 'kb_record_updated', 'An administrator edited an approved knowledge record.', { entityType: 'approved_knowledge', entityId: recordId, approvalStatus: 'Verified', changedFields: ['title', 'category', 'keywords', 'content', 'source'] });
  return loadAdminGovernanceStore();
}

export async function archiveSupabaseGovernanceRecord(recordId, archived) {
  const user = await requireAdmin();
  const { error } = await supabase.from('governance_kb_records').update({ archived_at: archived ? new Date().toISOString() : null }).eq('id', recordId);
  if (error) throw error;
  await writeGovernanceAudit(user, archived ? 'kb_record_archived' : 'kb_record_unarchived', archived ? 'An administrator hid an approved knowledge record from College Dost AI.' : 'An administrator restored a hidden knowledge record.', { entityType: 'approved_knowledge', entityId: recordId, approvalStatus: archived ? 'archived' : 'Verified' });
  return loadAdminGovernanceStore();
}

export async function deleteSupabaseGovernanceRecord(recordId) {
  const user = await requireAdmin();
  const { error } = await supabase.from('governance_kb_records').delete().eq('id', recordId);
  if (error) throw error;
  await writeGovernanceAudit(user, 'kb_record_deleted', 'An administrator permanently deleted an approved knowledge record.', { entityType: 'approved_knowledge', entityId: recordId, approvalStatus: 'deleted' });
  return loadAdminGovernanceStore();
}

export async function reviewSupabaseGovernanceDraft(draftId, decision) {
  if (!['approve', 'reject'].includes(decision)) throw new Error('Unsupported governance review decision.');
  const user = await requireAdmin();
  const { data: row, error: loadError } = await supabase.from('governance_drafts').select('*').eq('id', draftId).single();
  if (loadError) throw loadError;
  const draft = mapDraft(row);
  const entry = draft.proposedEntry;
  const reviewedAt = new Date().toISOString();
  if (decision === 'approve') {
    const source = entry.sources?.[0] || {};
    const { data: existingRecord, error: existingRecordError } = await supabase.from('governance_kb_records').select('id').eq('ref_key', row.ref_key).maybeSingle();
    if (existingRecordError) throw existingRecordError;
    if (!existingRecord) {
      const { error } = await supabase.from('governance_kb_records').insert({
        ref_key: row.ref_key,
        title: entry.title || '',
        category: entry.category || 'institution',
        status: 'Verified',
        content_en: entry.content?.en || '',
        content_ur: entry.content?.ur || '',
        content_ps: entry.content?.ps || '',
        summary_en: entry.content?.en || '',
        summary_ur: entry.content?.ur || '',
        summary_ps: entry.content?.ps || '',
        keywords: Array.isArray(entry.keywords) ? entry.keywords : [],
        source_label: source.title || '',
        source_url: /^https:\/\//i.test(source.locator || '') ? source.locator : '',
        source_document_ref: source.locator || '',
        source_checked_date: source.checkedAt ? source.checkedAt.slice(0, 10) : null,
        payload: { ...entry, approval: { approvedBy: user.id, approvedAt: reviewedAt, note: 'Human-approved by college administration.' } }
      });
      if (error) throw error;
    }
  }
  const status = decision === 'approve' ? 'approved' : 'rejected';
  const updatedDraft = { ...draft, status, review: { reviewedBy: user.id, reviewedAt, note: decision === 'approve' ? 'Approved by a human administrator.' : 'Rejected by a human administrator.' } };
  const { error } = await supabase.from('governance_drafts').update({ status, notes: updatedDraft.review.note, payload: { ...updatedDraft } }).eq('id', draftId);
  if (error) throw error;
  await writeGovernanceAudit(user, decision === 'approve' ? 'draft_approved' : 'draft_rejected', decision === 'approve' ? 'A human administrator approved a sourced knowledge draft.' : 'A human administrator rejected a governance draft.', { entityType: decision === 'approve' ? 'approved_knowledge' : 'pending_draft', entityId: draftId, approvalStatus: status });
  return loadAdminGovernanceStore();
}

async function writeGovernanceAudit(user, action, summary, metadata = {}) {
  const { error } = await supabase.from('governance_audit_logs').insert({
    actor_id: user.id,
    action_type: action,
    action,
    summary,
    details: { summary },
    metadata: { actorRole: user.role, summary, ...metadata }
  });
  if (error) throw error;
}

export async function saveGovernanceScanRun(findings) {
  const user = await requireAdmin();
  const safeFindings = findings.map(({ id, code, category, field, route, severity, recommendation }) => ({ id, code, category, field, route, severity, recommendation }));
  await writeGovernanceAudit(user, 'audit_scan_completed', `Agent 1 audit scan completed with ${findings.length} finding(s).`, { entityType: 'governance_scan_run', approvalStatus: 'completed', findingsCount: findings.length, findings: safeFindings });
}

export async function recordLocalGovernanceScan(findings) {
  return recordLocalManualGovernanceScan(findings);
}

export async function clearGovernanceAuditLogs() {
  await requireAdmin();
  const { error } = await supabase.from('governance_audit_logs').delete().gte('created_at', '1970-01-01T00:00:00Z');
  if (error) throw error;
  return loadAdminGovernanceStore();
}

export function getLocalGovernanceStore() {
  return getCollegeKnowledgeStore();
}
