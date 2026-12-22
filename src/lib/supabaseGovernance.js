import { isSupabaseConfigured, supabase } from './supabase';
import { getCollegeKnowledgeStore } from './collegeDostGovernance.js';

const EMPTY_STORE = { schemaVersion: 5, approvedKnowledge: [], pendingDrafts: [], auditLog: [] };
const NETWORK_ERROR_CODES = new Set(['FETCH_ERROR', 'NETWORK_ERROR', 'TIMEOUT']);

export function canFallbackToLocal(error) {
  return !isSupabaseConfigured || NETWORK_ERROR_CODES.has(error?.code) ||
    /failed to fetch|network|timed? ?out|connection refused/i.test(error?.message || '');
}

function parsePayload(row) {
  const value = row?.payload ?? row?.record_data ?? row?.draft_data ?? row?.data;
  if (value && typeof value === 'object' && !Array.isArray(value)) return value;
  if (typeof value === 'string') {
    try { return JSON.parse(value); } catch { return {}; }
  }
  return {};
}

function stringValue(...values) {
  return values.find((value) => typeof value === 'string') || '';
}

function mapKnowledgeRecord(row) {
  const payload = parsePayload(row);
  const content = payload.content || {};
  const title = stringValue(payload.title, row.title_en, row.title);
  const sourceTitle = stringValue(payload.sources?.[0]?.title, row.source_label, 'Official College Record');
  const sourceLocator = stringValue(payload.sources?.[0]?.locator, row.source_document_ref, '/');
  const updatedAt = stringValue(row.updated_at, row.created_at, payload.updatedAt, new Date().toISOString());
  return {
    ...payload,
    id: String(row.id ?? payload.id ?? ''),
    category: stringValue(row.category, payload.category, 'institution'),
    title,
    keywords: Array.isArray(payload.keywords) ? payload.keywords : title.toLowerCase().split(/\W+/).filter(Boolean),
    content: {
      en: stringValue(content.en, row.summary_en, row.content_en, row.title_en),
      ur: stringValue(content.ur, row.summary_ur, row.content_ur, row.title_ur),
      ps: stringValue(content.ps, row.summary_ps, row.content_ps, row.title_ps)
    },
    audiences: Array.isArray(payload.audiences) ? payload.audiences : [],
    routes: Array.isArray(payload.routes) ? payload.routes : [],
    links: Array.isArray(payload.links) ? payload.links : [],
    sources: Array.isArray(payload.sources) && payload.sources.length ? payload.sources : [{
      id: `source-${row.id}`,
      kind: 'official_document',
      title: sourceTitle,
      locator: sourceLocator,
      checkedAt: updatedAt
    }],
    uploadGuidance: payload.uploadGuidance ?? null,
    validity: payload.validity || { validFrom: null, validUntil: null, checkedAt: updatedAt },
    approval: payload.approval || { approvedBy: row.approved_by || 'College Administration', approvedAt: updatedAt, note: '' },
    updatedAt
  };
}

function mapDraft(row) {
  const payload = parsePayload(row);
  if (payload.proposedEntry) return { ...payload, id: String(row.id ?? payload.id), status: row.status || payload.status };
  const entry = mapKnowledgeRecord(row);
  return {
    id: String(row.id ?? payload.id ?? ''),
    findingId: row.finding_id || payload.findingId || null,
    proposedEntry: { ...entry, title: stringValue(row.title_en, entry.title) },
    createdBy: row.created_by || payload.createdBy || 'human',
    createdAt: row.created_at || payload.createdAt || new Date().toISOString(),
    changeReason: row.change_reason || payload.changeReason || 'manual_record',
    sources: entry.sources,
    status: row.status || payload.status || 'draft',
    review: payload.review || { reviewedBy: null, reviewedAt: null, note: '' }
  };
}

function mapAudit(row) {
  const details = parsePayload(row);
  return {
    id: String(row.id),
    actorType: details.actorType || 'human',
    actorId: String(row.actor_id || details.actorId || 'admin'),
    actorRole: String(row.actor_role || details.actorRole || 'admin'),
    action: String(row.action || 'governance_action'),
    approvalStatus: details.approvalStatus || 'not_applicable',
    entityType: details.entityType || 'governance_record',
    entityId: String(details.entityId || ''),
    occurredAt: row.created_at || details.occurredAt || new Date().toISOString(),
    changedFields: Array.isArray(details.changedFields) ? details.changedFields : [],
    sources: Array.isArray(details.sources) ? details.sources : [],
    summary: String(details.summary || '')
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
  const { data, error } = await supabase.from('governance_kb_records').select('*').eq('status', 'Verified').order('updated_at', { ascending: false });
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
  const store = {
    ...EMPTY_STORE,
    currentActor: { id: user.id, role: user.role, permissions: { canEditDrafts: true, canReviewDrafts: user.role === 'admin' } },
    approvedKnowledge: (recordsResult.data || []).filter((row) => row.status === 'Verified').map(mapKnowledgeRecord),
    pendingDrafts: (draftsResult.data || []).map(mapDraft),
    auditLog: (auditResult.data || []).map(mapAudit)
  };
  return store;
}

function draftColumns(draft, status = draft.status) {
  const entry = draft.proposedEntry || {};
  const source = entry.sources?.[0] || draft.sources?.[0] || {};
  return {
    finding_id: draft.findingId || null,
    category: entry.category || 'institution',
    title_en: entry.title || '',
    title_ur: entry.titleUr || '',
    title_ps: entry.titlePs || '',
    summary_en: entry.content?.en || '',
    summary_ur: entry.content?.ur || '',
    summary_ps: entry.content?.ps || '',
    source_label: source.title || '',
    source_document_ref: source.locator || '',
    status,
    payload: draft,
    created_by: draft.createdBy || 'human',
    change_reason: draft.changeReason || 'manual_record'
  };
}

function formToDraft(draft, form) {
  const now = new Date().toISOString();
  const entry = {
    ...draft.proposedEntry,
    category: form.category,
    title: form.title.trim(),
    keywords: form.keywords.split(',').map((word) => word.trim()).filter(Boolean),
    content: { en: form.contentEn.trim(), ur: form.contentUr.trim(), ps: form.contentPs.trim() },
    sources: [{ id: form.sourceId, kind: form.sourceKind, title: form.sourceTitle.trim(), locator: form.sourceLocator.trim(), checkedAt: form.sourceCheckedAt ? new Date(`${form.sourceCheckedAt}T00:00:00`).toISOString() : null }],
    validity: { validFrom: null, validUntil: null, checkedAt: form.sourceCheckedAt ? new Date(`${form.sourceCheckedAt}T00:00:00`).toISOString() : null }
  };
  return { ...draft, proposedEntry: entry, sources: entry.sources, status: 'pending_review', updatedAt: now };
}

export async function createSupabaseGovernanceDraft(finding) {
  const user = await requireAdmin();
  const timestamp = new Date().toISOString();
  const draft = {
    findingId: finding.id,
    proposedEntry: { category: finding.category || 'institution', title: '', titleUr: '', titlePs: '', keywords: [], content: { en: '', ur: '', ps: '' }, sources: [finding.source], validity: { validFrom: null, validUntil: null, checkedAt: finding.source?.checkedAt || null } },
    createdBy: user.id,
    createdAt: timestamp,
    changeReason: finding.code,
    sources: [finding.source],
    status: 'draft',
    review: { reviewedBy: null, reviewedAt: null, note: '' }
  };
  const { data, error } = await supabase.from('governance_drafts').insert(draftColumns(draft)).select('*').single();
  if (error) throw error;
  await writeGovernanceAudit(user.id, 'draft_created', { entityId: data.id, entityType: 'pending_draft', approvalStatus: 'draft', summary: 'A governance draft was created for human review.' });
  return loadAdminGovernanceStore();
}

export async function saveSupabaseGovernanceDraft(draftId, form) {
  await requireAdmin();
  const { data: row, error: loadError } = await supabase.from('governance_drafts').select('*').eq('id', draftId).single();
  if (loadError) throw loadError;
  const draft = formToDraft(mapDraft(row), form);
  const { error } = await supabase.from('governance_drafts').update(draftColumns(draft, 'pending_review')).eq('id', draftId);
  if (error) throw error;
  const user = await requireAdmin();
  await writeGovernanceAudit(user.id, 'draft_updated', { entityId: draftId, entityType: 'pending_draft', approvalStatus: 'pending_review', changedFields: ['title', 'category', 'keywords', 'content', 'source'], summary: 'A governance draft was saved for human review.' });
  return loadAdminGovernanceStore();
}

export async function reviewSupabaseGovernanceDraft(draftId, decision) {
  const user = await requireAdmin();
  const { data: row, error: loadError } = await supabase.from('governance_drafts').select('*').eq('id', draftId).single();
  if (loadError) throw loadError;
  const draft = mapDraft(row);
  const status = decision === 'approve' ? 'Verified' : 'rejected';
  if (decision === 'approve') {
    const entry = draft.proposedEntry;
    const { error } = await supabase.from('governance_kb_records').insert({
      category: entry.category,
      title_en: entry.title,
      title_ur: entry.titleUr || entry.title,
      title_ps: entry.titlePs || entry.title,
      summary_en: entry.content.en,
      summary_ur: entry.content.ur,
      summary_ps: entry.content.ps,
      source_label: entry.sources?.[0]?.title || '',
      source_document_ref: entry.sources?.[0]?.locator || '',
      status: 'Verified',
      payload: { ...entry, approval: { approvedBy: user.id, approvedAt: new Date().toISOString() } }
    });
    if (error) throw error;
  }
  const { error } = await supabase.from('governance_drafts').update({ status, reviewed_by: user.id, reviewed_at: new Date().toISOString() }).eq('id', draftId);
  if (error) throw error;
  await writeGovernanceAudit(user.id, decision === 'approve' ? 'draft_approved' : 'draft_rejected', { entityId: draftId, entityType: decision === 'approve' ? 'approved_knowledge' : 'pending_draft', approvalStatus: status, summary: decision === 'approve' ? 'A sourced governance draft was approved by an administrator.' : 'A governance draft was rejected by an administrator.' });
  return loadAdminGovernanceStore();
}

async function writeGovernanceAudit(actorId, action, details) {
  const { error } = await supabase.from('governance_audit_logs').insert({ actor_id: actorId, action, details });
  if (error) throw error;
}

export async function saveGovernanceScanRun(findings) {
  const user = await requireAdmin();
  await writeGovernanceAudit(user.id, 'audit_scan_completed', {
    entityType: 'governance_scan_run',
    approvalStatus: 'completed',
    findingsCount: findings.length,
    findings: findings.map(({ id, code, category, field, route, severity, recommendation }) => ({ id, code, category, field, route, severity, recommendation })),
    summary: `Agent 1 audit scan completed with ${findings.length} finding(s).`,
    occurredAt: new Date().toISOString()
  });
}

export function getLocalGovernanceStore() {
  return getCollegeKnowledgeStore();
}
