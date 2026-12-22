import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ClipboardCheck,
  FileText,
  Pencil,
  RefreshCw,
  Trash2,
  X
} from 'lucide-react';
import { subscribeHomeContent } from '../lib/adminApi';
import { DEFAULT_HOME_CONTENT } from '../lib/siteContentDefaults';
import {
  approveKnowledgeDraft,
  clearLocalGovernanceAuditLog,
  createKnowledgeDraftFromFinding,
  archiveLocalKnowledgeRecord,
  deleteKnowledgeDraft,
  deleteLocalKnowledgeRecord,
  getCollegeKnowledgeStore,
  rejectKnowledgeDraft,
  recordManualGovernanceScan as recordLocalGovernanceScan,
  reviewCollegeContent,
  saveKnowledgeDraft,
  updateLocalKnowledgeRecord,
  subscribeCollegeKnowledgeStore
} from '../lib/collegeDostGovernance';
import { COLLEGE_KNOWLEDGE_STORE, KNOWLEDGE_CATEGORIES } from '../lib/collegeKnowledge';
import { getCollegeDostRoleLabel } from '../lib/collegeDostRoles';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  canFallbackToLocal,
  clearGovernanceAuditLogs,
  archiveSupabaseGovernanceRecord,
  createSupabaseGovernanceDraft,
  deleteSupabaseGovernanceRecord,
  deleteSupabaseGovernanceDraft,
  getLocalGovernanceStore,
  loadAdminGovernanceStore,
  reviewSupabaseGovernanceDraft,
  updateSupabaseGovernanceRecord,
  saveGovernanceScanRun,
  saveSupabaseGovernanceDraft
} from '../lib/supabaseGovernance';

const fieldClass = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white';
const labelClass = 'mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300';
const OPEN_DRAFT_STATUSES = new Set(['draft', 'pending_review', 'needs_revision']);
const SUPABASE_ENABLED = isSupabaseConfigured;

function filterActionableFindings(findings) {
  const seen = new Set();
  return findings.filter((finding) => {
    if (finding.code === 'missing_required_field' && ['title', 'content', 'keywords'].includes(finding.field)) return false;
    const key = [finding.code, finding.entityId || '', finding.field || '', finding.route || ''].join('|');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function emptyGovernanceStore() {
  return {
    schemaVersion: COLLEGE_KNOWLEDGE_STORE.schemaVersion,
    approvedKnowledge: [],
    pendingDrafts: [],
    auditLog: []
  };
}

const findingLabels = {
  missing_required_field: 'Knowledge entry is incomplete',
  missing_approval: 'Human approval metadata is missing',
  missing_source: 'An authoritative source is missing',
  invalid_source: 'Source reference is unsafe or incomplete',
  invalid_source_date: 'Source review date is missing or invalid',
  future_source_date: 'Source review date is in the future',
  stale_source: 'Source has not been re-checked recently',
  invalid_validity_date: 'Knowledge validity date is invalid',
  expired_knowledge: 'Knowledge validity period has expired',
  potential_conflict: 'Knowledge entries may conflict',
  missing_category_knowledge: 'No approved guide record for this public category',
  incomplete_public_content: 'Public notice is missing a required field',
  expired_public_date: 'Public content contains a past date',
  unverified_public_date: 'Public date has no verified source metadata',
  ambiguous_public_date: 'Public date has no year and cannot be checked',
  sensitive_content_skipped: 'A field was excluded from analysis for safety'
};

function createDraftForm(draft) {
  const entry = draft.proposedEntry || {};
  const source = entry.sources?.[0] || draft.sources?.[0] || {};
  return {
    category: entry.category || 'institution',
    title: entry.title || '',
    keywords: (entry.keywords || []).join(', '),
    contentEn: entry.content?.en || '',
    contentUr: entry.content?.ur || '',
    contentPs: entry.content?.ps || '',
    sourceId: source.id || `source-${draft.id}`,
    sourceKind: source.kind || 'human_confirmation',
    sourceTitle: source.title || '',
    sourceLocator: source.locator || '',
    sourceCheckedAt: source.checkedAt?.slice(0, 10) || '',
    validFrom: entry.validity?.validFrom?.slice(0, 10) || '',
    validUntil: entry.validity?.validUntil?.slice(0, 10) || ''
  };
}

function GovernanceDraftEditor({ draft, onSave, onCancel, busy }) {
  const [form, setForm] = useState(() => createDraftForm(draft));
  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  return (
    <form
      className="mt-4 space-y-4 rounded-xl border border-teal-200 bg-teal-50/60 p-4 dark:border-teal-900 dark:bg-teal-950/20"
      onSubmit={(event) => {
        event.preventDefault();
        onSave(draft.id, form);
      }}
    >
      <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
        Enter only human-verified details and an authoritative source. Do not enter credentials, personal contact data, or examination results. Saving this form creates a review draft; it does not publish a page.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label>
          <span className={labelClass}>Category</span>
          <select className={fieldClass} value={form.category} onChange={(event) => update('category', event.target.value)}>
            {KNOWLEDGE_CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}
          </select>
        </label>
        <label>
          <span className={labelClass}>Title</span>
          <input className={fieldClass} maxLength={180} value={form.title} onChange={(event) => update('title', event.target.value)} />
        </label>
      </div>
      <label className="block">
        <span className={labelClass}>Search keywords (comma-separated)</span>
        <input className={fieldClass} maxLength={500} value={form.keywords} onChange={(event) => update('keywords', event.target.value)} />
      </label>
      <div className="grid gap-3 lg:grid-cols-3">
        <label>
          <span className={labelClass}>Verified English content</span>
          <textarea className={`${fieldClass} min-h-28 resize-y`} maxLength={2000} value={form.contentEn} onChange={(event) => update('contentEn', event.target.value)} />
        </label>
        <label>
          <span className={labelClass}>Verified Urdu content</span>
          <textarea className={`${fieldClass} min-h-28 resize-y`} maxLength={2000} value={form.contentUr} onChange={(event) => update('contentUr', event.target.value)} />
        </label>
        <label>
          <span className={labelClass}>Verified Pashto content</span>
          <textarea className={`${fieldClass} min-h-28 resize-y`} maxLength={2000} value={form.contentPs} onChange={(event) => update('contentPs', event.target.value)} />
        </label>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label>
          <span className={labelClass}>Source type</span>
          <select className={fieldClass} value={form.sourceKind} onChange={(event) => update('sourceKind', event.target.value)}>
            <option value="human_confirmation">Human confirmation</option>
            <option value="college_page">College page</option>
            <option value="official_document">Official document</option>
            <option value="official_notice">Official notice</option>
            <option value="project_implementation">Project implementation (cannot approve institutional facts)</option>
          </select>
        </label>
        <label>
          <span className={labelClass}>Source title</span>
          <input className={fieldClass} maxLength={180} value={form.sourceTitle} onChange={(event) => update('sourceTitle', event.target.value)} />
        </label>
        <label>
          <span className={labelClass}>Source path or HTTPS URL</span>
          <input className={fieldClass} maxLength={500} value={form.sourceLocator} onChange={(event) => update('sourceLocator', event.target.value)} />
        </label>
        <label>
          <span className={labelClass}>Date source was checked</span>
          <input className={fieldClass} type="date" value={form.sourceCheckedAt} onChange={(event) => update('sourceCheckedAt', event.target.value)} />
        </label>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label>
          <span className={labelClass}>Valid from (optional)</span>
          <input className={fieldClass} type="date" value={form.validFrom} onChange={(event) => update('validFrom', event.target.value)} />
        </label>
        <label>
          <span className={labelClass}>Valid until (optional; do not guess)</span>
          <input className={fieldClass} type="date" value={form.validUntil} onChange={(event) => update('validUntil', event.target.value)} />
        </label>
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onCancel} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">
          Cancel
        </button>
        <button type="submit" disabled={busy} className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">
          <Check size={14} /> Save for human review
        </button>
      </div>
    </form>
  );
}

export default function CollegeDostGovernancePanel() {
  const [store, setStore] = useState(() => (
    SUPABASE_ENABLED
      ? emptyGovernanceStore()
      : {
        schemaVersion: COLLEGE_KNOWLEDGE_STORE.schemaVersion,
        approvedKnowledge: [...COLLEGE_KNOWLEDGE_STORE.approvedKnowledge],
        pendingDrafts: [],
        auditLog: []
      }
  ));
  const [publicContent, setPublicContent] = useState(DEFAULT_HOME_CONTENT);
  const [findings, setFindings] = useState([]);
  const [lastReviewedAt, setLastReviewedAt] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [editingDraftId, setEditingDraftId] = useState(null);
  const [isAddRecordOpen, setIsAddRecordOpen] = useState(false);
  const [isClearAuditOpen, setIsClearAuditOpen] = useState(false);
  const [showRawChecks, setShowRawChecks] = useState(false);
  const [recordSearch, setRecordSearch] = useState('');
  const [recordCategory, setRecordCategory] = useState('all');
  const [recordPage, setRecordPage] = useState(1);
  const [editingRecord, setEditingRecord] = useState(null);
  const [recordEditForm, setRecordEditForm] = useState(null);
  const [newRecord, setNewRecord] = useState({
    category: 'institution',
    title: '',
    keywords: '',
    contentEn: '',
    contentUr: '',
    contentPs: '',
    sourceTitle: '',
    sourceLocator: '',
    sourceCheckedAt: new Date().toISOString().slice(0, 10)
  });
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [storageMode, setStorageMode] = useState(SUPABASE_ENABLED ? 'Connecting to Supabase…' : 'Safe Local Mode (Fallback)');

  const handleStoreError = useCallback((storeError) => {
    console.error('Unable to load College Dost governance data:', storeError);
    setError(storeError.message || 'Governance data could not be loaded.');
  }, []);

  useEffect(() => {
    if (!SUPABASE_ENABLED) {
      setStorageMode('Safe Local Mode (Fallback)');
      return subscribeCollegeKnowledgeStore(setStore, handleStoreError);
    }
    let active = true;
    loadAdminGovernanceStore()
      .then((currentStore) => {
        if (!active) return;
        setStore(currentStore);
        setStorageMode('Connected (Supabase)');
      })
      .catch((storeError) => {
        if (!active) return;
        if (canFallbackToLocal(storeError)) {
          setStore(getLocalGovernanceStore());
          setStorageMode('Safe Local Mode (Fallback)');
          setNotice('Supabase is unreachable. Governance is using the local fallback.');
        } else handleStoreError(storeError);
      });
    return () => {
      active = false;
    };
  }, [handleStoreError]);
  useEffect(() => subscribeHomeContent(setPublicContent), []);

  const runReview = useCallback(async ({ manual = false } = {}) => {
    setIsScanning(true);
    setError('');
    setNotice('Agent 1 audit scan is running…');
    try {
      let currentStore;
      let usingSupabase = SUPABASE_ENABLED;
      if (SUPABASE_ENABLED) {
        try {
          currentStore = await loadAdminGovernanceStore();
          setStorageMode('Connected (Supabase)');
        } catch (loadError) {
          if (!canFallbackToLocal(loadError)) throw loadError;
          currentStore = getLocalGovernanceStore();
          setStorageMode('Safe Local Mode (Fallback)');
          usingSupabase = false;
        }
      } else currentStore = getLocalGovernanceStore();
      const reviewFindings = reviewCollegeContent({
        approvedKnowledge: currentStore.approvedKnowledge.filter((entry) => !entry.archivedAt),
        publicContent
      });
      if (manual) {
        if (usingSupabase) await saveGovernanceScanRun(reviewFindings);
        else await recordLocalGovernanceScan(reviewFindings);
      }
      setStore(currentStore);
      setFindings(reviewFindings);
      const completedAt = new Date().toLocaleString();
      setLastReviewedAt(completedAt);
      setNotice(`Audit scan completed at ${completedAt}. ${reviewFindings.length} finding(s) require review.`);
    } catch (reviewError) {
      console.error('College Dost content review failed:', reviewError);
      setError(reviewError.message || 'Content review could not be completed.');
      setNotice('Audit scan failed. Review the message below and try again.');
    } finally {
      setIsScanning(false);
    }
  }, [publicContent, storageMode]);

  useEffect(() => {
    const handleReviewRequest = () => { void runReview(); };
    window.addEventListener('casdct_governance_review_request', handleReviewRequest);
    runReview();
    return () => window.removeEventListener('casdct_governance_review_request', handleReviewRequest);
  }, [runReview]);

  const performStoreMutation = async (remoteMutation, localMutation) => {
    if (!SUPABASE_ENABLED) {
      setStorageMode('Safe Local Mode (Fallback)');
      return localMutation();
    }
    try {
      const result = await remoteMutation();
      setStorageMode('Connected (Supabase)');
      return result;
    } catch (mutationError) {
      if (!canFallbackToLocal(mutationError)) throw mutationError;
      setStorageMode('Safe Local Mode (Fallback)');
      return localMutation();
    }
  };

  const handleCreateDraft = async (finding) => {
    setBusyId(finding.id);
    setError('');
    setNotice('');
    try {
      const updatedStore = await performStoreMutation(
        () => createSupabaseGovernanceDraft(finding),
        () => createKnowledgeDraftFromFinding(finding)
      );
      setStore(updatedStore);
      setNotice('A blank draft was created. Add human-verified details and source evidence before approval.');
    } catch (createError) {
      console.error('Unable to create College Dost knowledge draft:', createError);
      setError(createError.message || 'Draft could not be created.');
    } finally {
      setBusyId('');
    }
  };

  const handleAddRecord = async (event) => {
    event.preventDefault();
    const timestamp = Date.now();
    const sourceId = `source-manual-${timestamp}`;
    const finding = {
      id: `missing_required_field:manual-${timestamp}`,
      code: 'missing_required_field',
      field: 'manual_record',
      category: newRecord.category,
      source: {
        id: sourceId,
        kind: 'human_confirmation',
        title: newRecord.sourceTitle.trim(),
        locator: newRecord.sourceLocator.trim(),
        checkedAt: new Date(`${newRecord.sourceCheckedAt}T00:00:00`).toISOString()
      }
    };
    const form = {
      ...newRecord,
      sourceId,
      sourceKind: 'human_confirmation',
      validFrom: '',
      validUntil: ''
    };

    setBusyId('new-record');
    setError('');
    setNotice('Saving this record as a draft for human review…');
    try {
      const createdStore = await performStoreMutation(
        () => createSupabaseGovernanceDraft(finding),
        () => createKnowledgeDraftFromFinding(finding)
      );
      const draft = [...createdStore.pendingDrafts].reverse().find((item) => item.findingId === finding.id);
      if (!draft) throw new Error('The new draft was not returned by the governance store.');
      const savedStore = await performStoreMutation(
        () => saveSupabaseGovernanceDraft(draft.id, form),
        () => saveKnowledgeDraft(draft.id, form)
      );
      setStore(savedStore);
      setIsAddRecordOpen(false);
      setNewRecord({ category: 'institution', title: '', keywords: '', contentEn: '', contentUr: '', contentPs: '', sourceTitle: '', sourceLocator: '', sourceCheckedAt: new Date().toISOString().slice(0, 10) });
      setNotice('Record saved as a pending human-review draft. It has not been published.');
    } catch (saveError) {
      console.error('Unable to create governance record draft:', saveError);
      setError(saveError.message || 'The record could not be saved.');
      setNotice('Record save failed. Correct the form or try again.');
    } finally {
      setBusyId('');
    }
  };

  const handleSaveDraft = async (draftId, form) => {
    setBusyId(draftId);
    setError('');
    setNotice('');
    try {
      const updatedStore = await performStoreMutation(
        () => saveSupabaseGovernanceDraft(draftId, form),
        () => saveKnowledgeDraft(draftId, form)
      );
      setStore(updatedStore);
      setEditingDraftId(null);
      setNotice('Draft saved for a separate human approval decision.');
    } catch (saveError) {
      console.error('Unable to save College Dost knowledge draft:', saveError);
      setError(saveError.message || 'Draft could not be saved.');
    } finally {
      setBusyId('');
    }
  };

  const handleApprove = async (draftId) => {
    setBusyId(draftId);
    setError('');
    setNotice('');
    try {
      const updatedStore = await performStoreMutation(
        () => reviewSupabaseGovernanceDraft(draftId, 'approve'),
        () => approveKnowledgeDraft(draftId)
      );
      setStore(updatedStore);
      setNotice('Human-approved knowledge was added to the guide knowledge base. No live page was published.');
    } catch (approveError) {
      console.error('Unable to approve College Dost knowledge draft:', approveError);
      setError(approveError.message || 'Draft could not be approved.');
    } finally {
      setBusyId('');
    }
  };

  const handleReject = async (draftId) => {
    setBusyId(draftId);
    setError('');
    setNotice('');
    try {
      const updatedStore = await performStoreMutation(
        () => reviewSupabaseGovernanceDraft(draftId, 'reject'),
        () => rejectKnowledgeDraft(draftId)
      );
      setStore(updatedStore);
      setEditingDraftId(null);
      setNotice('Draft rejected. Approved knowledge and public pages were not changed.');
    } catch (rejectError) {
      console.error('Unable to reject College Dost knowledge draft:', rejectError);
      setError(rejectError.message || 'Draft could not be rejected.');
    } finally {
      setBusyId('');
    }
  };

  const handleDeleteDraft = async (draftId) => {
    if (!window.confirm('Delete this governance draft permanently? This cannot be undone.')) return;
    setBusyId(draftId);
    setError('');
    setNotice('');
    try {
      const updatedStore = await performStoreMutation(
        () => deleteSupabaseGovernanceDraft(draftId),
        () => deleteKnowledgeDraft(draftId)
      );
      setStore(updatedStore);
      setEditingDraftId(null);
      setNotice('Governance draft deleted.');
    } catch (deleteError) {
      setError(deleteError.message || 'Draft could not be deleted.');
    } finally {
      setBusyId('');
    }
  };

  const handleUpdateRecord = async (event) => {
    event.preventDefault();
    if (!editingRecord || !recordEditForm) return;
    setBusyId(editingRecord.id);
    setError('');
    try {
      const updatedStore = await performStoreMutation(
        () => updateSupabaseGovernanceRecord(editingRecord.id, recordEditForm),
        () => updateLocalKnowledgeRecord(editingRecord.id, recordEditForm)
      );
      setStore(updatedStore);
      setEditingRecord(null);
      setRecordEditForm(null);
      setNotice('Approved knowledge record updated.');
    } catch (updateError) {
      setError(updateError.message || 'Knowledge record could not be updated.');
    } finally {
      setBusyId('');
    }
  };

  const handleArchiveRecord = async (entry) => {
    const archived = !entry.archivedAt;
    setBusyId(entry.id);
    setError('');
    try {
      const updatedStore = await performStoreMutation(
        () => archiveSupabaseGovernanceRecord(entry.id, archived),
        () => archiveLocalKnowledgeRecord(entry.id, archived)
      );
      setStore(updatedStore);
      setRecordPage(1);
      setNotice(archived ? 'Record hidden from College Dost AI.' : 'Record restored to College Dost AI.');
    } catch (archiveError) {
      setError(archiveError.message || 'Knowledge record visibility could not be changed.');
    } finally {
      setBusyId('');
    }
  };

  const handleDeleteRecord = async (entry) => {
    if (!window.confirm(`Permanently delete “${entry.title || 'untitled record'}”? This cannot be undone.`)) return;
    setBusyId(entry.id);
    setError('');
    try {
      const updatedStore = await performStoreMutation(
        () => deleteSupabaseGovernanceRecord(entry.id),
        () => deleteLocalKnowledgeRecord(entry.id)
      );
      setStore(updatedStore);
      setRecordPage(1);
      setNotice('Approved knowledge record deleted.');
    } catch (deleteError) {
      setError(deleteError.message || 'Knowledge record could not be deleted.');
    } finally {
      setBusyId('');
    }
  };

  const startEditingRecord = (entry) => {
    const source = entry.sources?.[0] || {};
    setEditingRecord(entry);
    setRecordEditForm({
      category: entry.category || 'institution',
      title: entry.title || '',
      keywords: (entry.keywords || []).join(', '),
      contentEn: entry.content?.en || '',
      contentUr: entry.content?.ur || '',
      contentPs: entry.content?.ps || '',
      sourceTitle: source.title || '',
      sourceLocator: source.locator || '',
      sourceCheckedAt: source.checkedAt?.slice(0, 10) || ''
    });
  };

  const handleRefreshGovernance = async () => {
    setBusyId('refresh');
    setError('');
    try {
      if (!SUPABASE_ENABLED || storageMode === 'Safe Local Mode (Fallback)') {
        setStore(getLocalGovernanceStore());
        setStorageMode('Safe Local Mode (Fallback)');
      } else {
        setStore(await loadAdminGovernanceStore());
        setStorageMode('Connected (Supabase)');
      }
      setNotice('Governance data refreshed.');
    } catch (refreshError) {
      if (canFallbackToLocal(refreshError)) {
        setStore(getLocalGovernanceStore());
        setStorageMode('Safe Local Mode (Fallback)');
        setNotice('Supabase is unreachable. Refreshed the local fallback data.');
      } else {
        setError(refreshError.message || 'Governance data could not be refreshed.');
      }
    } finally {
      setBusyId('');
    }
  };

  const handleClearAuditLogs = async () => {
    setBusyId('clear-audit');
    setError('');
    try {
      if (!SUPABASE_ENABLED || storageMode === 'Safe Local Mode (Fallback)') {
        const updatedStore = clearLocalGovernanceAuditLog();
        setStore((current) => ({ ...current, auditLog: updatedStore.auditLog }));
      } else {
        setStore(await clearGovernanceAuditLogs());
        setStorageMode('Connected (Supabase)');
      }
      setIsClearAuditOpen(false);
      setNotice('Governance audit logs were cleared.');
    } catch (clearError) {
      if (canFallbackToLocal(clearError)) {
        const updatedStore = clearLocalGovernanceAuditLog();
        setStore((current) => ({ ...current, auditLog: updatedStore.auditLog }));
        setStorageMode('Safe Local Mode (Fallback)');
        setIsClearAuditOpen(false);
        setNotice('Supabase is unreachable. Local audit logs were cleared.');
      } else {
        setError(clearError.message || 'Audit logs could not be cleared.');
      }
    } finally {
      setBusyId('');
    }
  };

  const activeDrafts = store.pendingDrafts.filter((draft) => OPEN_DRAFT_STATUSES.has(draft.status));
  const displayedFindings = showRawChecks ? findings : filterActionableFindings(findings);
  const recordCategories = [...new Set(store.approvedKnowledge.map((entry) => entry.category).filter(Boolean))].sort();
  const filteredRecords = store.approvedKnowledge.filter((entry) => {
    const query = recordSearch.trim().toLowerCase();
    const matchesSearch = !query || [entry.title, entry.category, ...(entry.keywords || []), entry.content?.en, entry.content?.ur, entry.content?.ps].some((value) => String(value || '').toLowerCase().includes(query));
    return matchesSearch && (recordCategory === 'all' || entry.category === recordCategory);
  });
  const recordPageSize = 6;
  const recordPageCount = Math.max(1, Math.ceil(filteredRecords.length / recordPageSize));
  const currentRecordPage = Math.min(recordPage, recordPageCount);
  const visibleRecords = filteredRecords.slice((currentRecordPage - 1) * recordPageSize, currentRecordPage * recordPageSize);
  const activeApprovedCount = store.approvedKnowledge.filter((entry) => !entry.archivedAt).length;
  const scrollToGovernanceSection = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const remoteNeedsToken = SUPABASE_ENABLED && storageMode !== 'Safe Local Mode (Fallback)' && !store.currentActor;
  const canEditDrafts = storageMode === 'Safe Local Mode (Fallback)' || store.currentActor?.permissions?.canEditDrafts === true;
  const canReviewDrafts = storageMode === 'Safe Local Mode (Fallback)' || store.currentActor?.permissions?.canReviewDrafts === true;

  return (
    <div className="flex flex-col gap-4 text-slate-900">
      {editingRecord && recordEditForm && <div className="fixed inset-0 z-[72] flex items-center justify-center bg-slate-950/50 p-3 sm:p-6"><section aria-labelledby="edit-governance-record-title" aria-modal="true" className="max-h-[92dvh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl sm:p-6" role="dialog"><div className="mb-4 flex items-start justify-between"><div><h2 className="text-lg font-bold" id="edit-governance-record-title">Edit approved KB record</h2><p className="mt-1 text-xs text-slate-500">Changes apply to College Dost AI after saving.</p></div><button aria-label="Close edit record" className="rounded-lg border border-slate-300 px-2.5 py-1" onClick={() => { setEditingRecord(null); setRecordEditForm(null); }} type="button">×</button></div><form className="space-y-3" onSubmit={handleUpdateRecord}><div className="grid gap-3 sm:grid-cols-2"><label className={labelClass}>Category<select className={`${fieldClass} mt-1`} onChange={(event) => setRecordEditForm((form) => ({ ...form, category: event.target.value }))} value={recordEditForm.category}>{KNOWLEDGE_CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}</select></label><label className={labelClass}>Title<input className={`${fieldClass} mt-1`} maxLength={180} onChange={(event) => setRecordEditForm((form) => ({ ...form, title: event.target.value }))} required value={recordEditForm.title} /></label></div><label className={`${labelClass} block`}>Keywords<input className={`${fieldClass} mt-1`} onChange={(event) => setRecordEditForm((form) => ({ ...form, keywords: event.target.value }))} value={recordEditForm.keywords} /></label><div className="grid gap-3 lg:grid-cols-3">{[['contentEn','English'],['contentUr','Urdu'],['contentPs','Pashto']].map(([key,label]) => <label className={labelClass} key={key}>{label}<textarea className={`${fieldClass} mt-1 min-h-24`} onChange={(event) => setRecordEditForm((form) => ({ ...form, [key]: event.target.value }))} required value={recordEditForm[key]} /></label>)}</div><div className="grid gap-3 sm:grid-cols-3"><label className={labelClass}>Source label<input className={`${fieldClass} mt-1`} onChange={(event) => setRecordEditForm((form) => ({ ...form, sourceTitle: event.target.value }))} required value={recordEditForm.sourceTitle} /></label><label className={labelClass}>Source document ref / URL<input className={`${fieldClass} mt-1`} onChange={(event) => setRecordEditForm((form) => ({ ...form, sourceLocator: event.target.value }))} required value={recordEditForm.sourceLocator} /></label><label className={labelClass}>Checked date<input className={`${fieldClass} mt-1`} onChange={(event) => setRecordEditForm((form) => ({ ...form, sourceCheckedAt: event.target.value }))} required type="date" value={recordEditForm.sourceCheckedAt} /></label></div><div className="flex justify-end gap-2 border-t border-slate-100 pt-3"><button className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold" onClick={() => { setEditingRecord(null); setRecordEditForm(null); }} type="button">Cancel</button><button className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-50" disabled={busyId === editingRecord.id || remoteNeedsToken} type="submit">{busyId === editingRecord.id ? 'Saving…' : 'Save record'}</button></div></form></section></div>}
      {isClearAuditOpen && <div className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/50 p-4" role="presentation"><section aria-labelledby="clear-governance-audit-title" aria-modal="true" className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl" role="dialog"><h2 className="text-base font-bold" id="clear-governance-audit-title">Clear governance audit logs?</h2><p className="mt-2 text-sm text-slate-600">This permanently removes the current audit log entries. Governance records and drafts will not be changed.</p><div className="mt-5 flex justify-end gap-2"><button className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold" disabled={busyId === 'clear-audit'} onClick={() => setIsClearAuditOpen(false)} type="button">Cancel</button><button className="rounded-lg bg-rose-700 px-3 py-2 text-xs font-bold text-white disabled:opacity-50" disabled={busyId === 'clear-audit'} onClick={handleClearAuditLogs} type="button">{busyId === 'clear-audit' ? 'Clearing…' : 'Clear audit logs'}</button></div></section></div>}
      {isAddRecordOpen && <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-3 sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) setIsAddRecordOpen(false); }}><section aria-labelledby="governance-add-record-title" aria-modal="true" className="max-h-[92dvh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl sm:p-6" role="dialog"><div className="mb-4 flex items-start justify-between gap-3"><div><h2 className="text-lg font-bold" id="governance-add-record-title">Create Verified Multilingual Draft</h2><p className="mt-1 text-xs text-slate-500">Saved to the governance store as a pending human-review draft; it is not published.</p></div><button aria-label="Close add record form" className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm" onClick={() => setIsAddRecordOpen(false)} type="button">×</button></div><form className="space-y-3" onSubmit={handleAddRecord}><div className="grid gap-3 sm:grid-cols-2"><label className={labelClass}>Category<select className={`${fieldClass} mt-1`} onChange={(event) => setNewRecord((current) => ({ ...current, category: event.target.value }))} value={newRecord.category}>{KNOWLEDGE_CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}</select></label><label className={labelClass}>Title<input className={`${fieldClass} mt-1`} maxLength={180} onChange={(event) => setNewRecord((current) => ({ ...current, title: event.target.value }))} required value={newRecord.title} /></label></div><label className={`${labelClass} block`}>Search keywords (comma-separated)<input className={`${fieldClass} mt-1`} maxLength={500} onChange={(event) => setNewRecord((current) => ({ ...current, keywords: event.target.value }))} required value={newRecord.keywords} /></label><div className="grid gap-3 lg:grid-cols-3"><label className={labelClass}>English (EN)<textarea className={`${fieldClass} mt-1 min-h-24`} maxLength={2000} onChange={(event) => setNewRecord((current) => ({ ...current, contentEn: event.target.value }))} required value={newRecord.contentEn} /></label><label className={labelClass}>Urdu (UR)<textarea className={`${fieldClass} mt-1 min-h-24`} dir="rtl" maxLength={2000} onChange={(event) => setNewRecord((current) => ({ ...current, contentUr: event.target.value }))} required value={newRecord.contentUr} /></label><label className={labelClass}>Pashto (PS)<textarea className={`${fieldClass} mt-1 min-h-24`} dir="rtl" maxLength={2000} onChange={(event) => setNewRecord((current) => ({ ...current, contentPs: event.target.value }))} required value={newRecord.contentPs} /></label></div><div className="grid gap-3 sm:grid-cols-3"><label className={labelClass}>Source label<input className={`${fieldClass} mt-1`} maxLength={180} onChange={(event) => setNewRecord((current) => ({ ...current, sourceTitle: event.target.value }))} required value={newRecord.sourceTitle} /></label><label className={labelClass}>Source document ref / HTTPS URL<input className={`${fieldClass} mt-1`} maxLength={500} onChange={(event) => setNewRecord((current) => ({ ...current, sourceLocator: event.target.value }))} placeholder="/admission or https://…" required value={newRecord.sourceLocator} /></label><label className={labelClass}>Source checked date<input className={`${fieldClass} mt-1`} onChange={(event) => setNewRecord((current) => ({ ...current, sourceCheckedAt: event.target.value }))} required type="date" value={newRecord.sourceCheckedAt} /></label></div><div className="flex justify-end gap-2 border-t border-slate-100 pt-3"><button className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold" onClick={() => setIsAddRecordOpen(false)} type="button">Cancel</button><button className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-50" disabled={busyId === 'new-record' || remoteNeedsToken} type="submit">{busyId === 'new-record' ? 'Saving…' : 'Save for Human Review'}</button></div>{remoteNeedsToken && <p className="text-xs text-amber-800">Sign in with an admin or staff account to manage governance data.</p>}</form></section></div>}
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><p className="text-xs font-semibold text-slate-700">Agent 1 governance review</p><p className="mt-1 text-[11px] text-slate-500">Read-only content audit · no public content is changed</p></div>
          <button id="governance-run-review" type="button" onClick={() => runReview({ manual: true })} disabled={remoteNeedsToken || isScanning} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-800 disabled:cursor-wait disabled:opacity-60"><RefreshCw className={isScanning ? 'animate-spin' : ''} size={15} />{isScanning ? 'Scanning…' : 'Run Agent 1 Audit Scan'}</button>
        </div>
        {false ? (
          <div className="mt-4 space-y-3 rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs leading-relaxed text-sky-950 dark:border-sky-900 dark:bg-sky-950/30 dark:text-sky-100">
            <form
              className="flex flex-col gap-2 sm:flex-row sm:items-end"
              onSubmit={(event) => {
                event.preventDefault();
                setError('');
                setActiveAdminToken(adminToken.trim());
              }}
            >
              <label className="block flex-1 font-semibold">
                Google backend personal governance token
                <input
                  autoComplete="new-password"
                  className={`${fieldClass} mt-1`}
                  maxLength={256}
                  onChange={(event) => {
                    setAdminToken(event.target.value);
                    setActiveAdminToken('');
                  }}
                  type="password"
                  value={adminToken}
                />
              </label>
              <button
                className="rounded-lg bg-sky-800 px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
                disabled={!adminToken.trim()}
                type="submit"
              >
                Connect to Sheets
              </button>
              {activeAdminToken && (
                <button
                  className="rounded-lg border border-sky-400 px-3 py-2 text-xs font-semibold"
                  onClick={() => {
                    setActiveAdminToken('');
                    setAdminToken('');
                  }}
                  type="button"
                >
                  Disconnect
                </button>
              )}
            </form>
            <p>The token stays in this page's memory and is sent only with governance requests. It is not stored, audited, or sent to Gemini. Local browser sign-in does not authorize Google Sheet changes. Use separate editor and approver identities.</p>
            {store.currentActor?.role && (
              <p className="font-semibold">
                Connected role: {getCollegeDostRoleLabel(store.currentActor.role)}
                {' · '}
                {canEditDrafts ? 'can edit drafts' : 'read-only for drafts'}
                {canReviewDrafts ? ' and can review' : ''}
              </p>
            )}
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
            {storageMode}. Governance data is managed through the signed-in Supabase profile and database RLS when online.
          </div>
        )}
        {lastReviewedAt && <p className="mt-3 text-[11px] text-slate-400">Last reviewed: {lastReviewedAt}</p>}
      </section>

      {(notice || error) && <div className={`rounded-xl border p-3 text-sm ${error ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-emerald-200 bg-emerald-50 text-emerald-900'}`} role={error ? 'alert' : 'status'}>{notice}{error && <p className="mt-1 text-xs">{error}</p>}</div>}

      <section aria-label="Governance overview" className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ['Approved KB Records', activeApprovedCount, 'View records', 'governance-approved-records'],
          ['Pending Drafts', activeDrafts.length, 'Review drafts', 'governance-pending-drafts'],
          ['Audit Log', store.auditLog.length, 'View recent actions', 'governance-audit-log'],
          ['Sync Status', storageMode, storageMode === 'Connected (Supabase)' ? 'Live database with RLS' : 'Automatic offline fallback', 'governance-sync-status']
        ].map(([title, value, note, target]) => <button key={title} className="min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left shadow-sm transition hover:border-emerald-300 hover:shadow focus:outline-none focus:ring-2 focus:ring-emerald-500/40" onClick={() => scrollToGovernanceSection(target)} type="button"><span className="block truncate text-[11px] text-slate-500">{title}</span><span className="mt-1 block truncate text-base font-bold leading-tight text-slate-900">{value}</span><span className="mt-1 block truncate text-[10px] font-semibold text-emerald-700">{note}</span></button>)}
      </section>

      <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(260px,0.8fr)]">
      <section id="governance-approved-records" className="min-w-0 scroll-mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3"><div><h3 className="text-sm font-bold">Approved KB Records</h3><p className="mt-1 text-xs text-slate-500">{activeApprovedCount} visible to College Dost AI · {store.approvedKnowledge.length - activeApprovedCount} hidden</p></div><button className="rounded-lg bg-emerald-700 px-3 py-2 text-[11px] font-bold text-white" onClick={() => setIsAddRecordOpen(true)} type="button">+ Add New Record</button></div>
        <div className="flex flex-col gap-2 border-b border-slate-100 p-3 sm:flex-row"><label className="flex-1"><span className="sr-only">Search approved records</span><input className={`${fieldClass} py-2 text-xs`} onChange={(event) => { setRecordSearch(event.target.value); setRecordPage(1); }} placeholder="Search records, content, or keywords" type="search" value={recordSearch} /></label><label><span className="sr-only">Filter approved records by category</span><select className={`${fieldClass} py-2 text-xs sm:min-w-44`} onChange={(event) => { setRecordCategory(event.target.value); setRecordPage(1); }} value={recordCategory}><option value="all">All categories</option>{recordCategories.map((category) => <option key={category} value={category}>{category}</option>)}</select></label></div>
        <div className="overflow-x-auto"><table className="w-full min-w-[890px] text-left text-xs"><thead className="bg-slate-50 text-[10px] uppercase text-slate-500"><tr><th className="px-4 py-2">ID / Ref</th><th className="px-3 py-2">Category</th><th className="px-3 py-2">Title</th><th className="px-3 py-2">Status</th><th className="px-3 py-2">Last Updated</th><th className="px-3 py-2">Actions</th></tr></thead><tbody className="divide-y divide-slate-100">{visibleRecords.map((entry) => <tr key={entry.id}><td className="px-4 py-2">{entry.refKey || entry.id}</td><td className="px-3 py-2">{entry.category}</td><td className="max-w-[220px] truncate px-3 py-2 font-semibold">{entry.title}</td><td className={`px-3 py-2 font-semibold ${entry.archivedAt ? 'text-slate-500' : 'text-emerald-700'}`}>{entry.archivedAt ? 'Hidden' : 'Verified'}</td><td className="whitespace-nowrap px-3 py-2 text-slate-500">{entry.updatedAt ? new Date(entry.updatedAt).toLocaleDateString() : '—'}</td><td className="px-3 py-2"><div className="flex gap-1.5"><button className="rounded border border-slate-300 px-2 py-1 text-[10px] font-semibold" disabled={Boolean(busyId) || remoteNeedsToken} onClick={() => startEditingRecord(entry)} type="button">Edit</button><button className="rounded border border-amber-300 px-2 py-1 text-[10px] font-semibold text-amber-800" disabled={busyId === entry.id || remoteNeedsToken} onClick={() => handleArchiveRecord(entry)} type="button">{entry.archivedAt ? 'Unhide' : 'Archive'}</button><button className="rounded border border-rose-300 px-2 py-1 text-[10px] font-semibold text-rose-700" disabled={busyId === entry.id || remoteNeedsToken} onClick={() => handleDeleteRecord(entry)} type="button">Delete</button></div></td></tr>)}{visibleRecords.length === 0 && <tr><td className="px-4 py-7 text-center text-slate-500" colSpan={6}>No matching approved records.</td></tr>}</tbody></table></div>
        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-2 text-[11px] text-slate-500"><span>{filteredRecords.length === 0 ? '0 records' : `Showing ${(currentRecordPage - 1) * recordPageSize + 1}–${Math.min(currentRecordPage * recordPageSize, filteredRecords.length)} of ${filteredRecords.length}`}</span><div className="flex gap-2"><button className="rounded border border-slate-300 px-2.5 py-1 disabled:opacity-40" disabled={currentRecordPage <= 1} onClick={() => setRecordPage((page) => page - 1)} type="button">Previous</button><span className="self-center">{currentRecordPage} / {recordPageCount}</span><button className="rounded border border-slate-300 px-2.5 py-1 disabled:opacity-40" disabled={currentRecordPage >= recordPageCount} onClick={() => setRecordPage((page) => page + 1)} type="button">Next</button></div></div>
      </section>
      <aside className="space-y-4">
        <section id="governance-sync-status" className="scroll-mt-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><h3 className="text-sm font-bold">Supabase Governance Sync</h3><div className={`mt-3 rounded-lg border px-3 py-2 text-xs font-semibold ${storageMode === 'Connected (Supabase)' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-amber-200 bg-amber-50 text-amber-900'}`}>{storageMode}</div><p className="mt-2 text-[11px] text-slate-500">Last scan: {lastReviewedAt || 'Not run this session'}</p></section>
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><h3 className="mb-3 text-sm font-bold">RBAC Boundaries & Agent Access Control</h3>{[['Public Visitor','Read-only approved knowledge and public pages.'],['Prospective Student','Admissions guidance and upload workflow.'],['Authenticated Student','Student resources and application access.'],['Faculty / Admin Staff','Review drafts; no self-approval.'],['Principal / System Admin','Approve verified knowledge and inspect audit logs.']].map(([role, detail]) => <div key={role} className="border-t border-slate-100 py-2 first:border-0 first:pt-0"><span className="rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-800">{role}</span><p className="mt-1 text-[11px] leading-relaxed text-slate-600">{detail}</p></div>)}</section>
      </aside>
      </div>

      <details id="governance-findings" className="group order-last rounded-xl border border-slate-200 bg-white shadow-sm">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:text-teal-800"><ChevronDown className="transition-transform group-open:rotate-180" size={14} />Show audit findings <span className="text-slate-400">({displayedFindings.length} actionable{findings.length !== displayedFindings.length ? ` · ${findings.length} raw` : ''})</span></summary>
      <section className="border-t border-slate-100 p-4">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white">Audit findings & draft preparation</h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">No page content is changed during review.</p>
          </div>
          <button aria-pressed={showRawChecks} className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:border-teal-500 hover:text-teal-800" onClick={() => setShowRawChecks((current) => !current)} type="button">{showRawChecks ? 'Show actionable only' : 'Show all raw checks'}</button>
        </div>
        {displayedFindings.length === 0 ? (
          <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">Run a review to check for missing category records, approvals or sources, stale or ambiguous dates, and conflicting details.</p>
        ) : (
          <div className="space-y-3">
            {displayedFindings.map((finding) => {
              const hasOpenDraft = activeDrafts.some((draft) => draft.findingId === finding.id);
              return (
                <article key={finding.id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">{findingLabels[finding.code] || 'Content needs human review'}</h4>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${finding.severity === 'high' ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'}`}>{finding.severity}</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Field: {finding.field}</p>
                      {finding.category && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Knowledge category: {finding.category}</p>}
                      {finding.route && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Existing page route: {finding.route}</p>}
                      {finding.relatedRoute && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Related page: {finding.relatedRoute}</p>}
                      <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{finding.recommendation}</p>
                      {finding.source && <p className="mt-2 break-all text-[11px] text-slate-400">Source: {finding.source.title} · {finding.source.locator}</p>}
                    </div>
                    {finding.code === 'sensitive_content_skipped' ? (
                      <span className="shrink-0 rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                        Excluded from draft creation
                      </span>
                    ) : !canEditDrafts ? (
                      <span className="shrink-0 rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                        Content Editor role required
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={hasOpenDraft || busyId === finding.id || remoteNeedsToken}
                        onClick={() => handleCreateDraft(finding)}
                        className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-teal-300 px-3 py-2 text-xs font-bold text-teal-800 hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-teal-800 dark:text-teal-200 dark:hover:bg-teal-950/40"
                      >
                        <FileText size={14} /> {hasOpenDraft ? 'Draft exists' : 'Prepare blank draft'}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
      </details>

      <section id="governance-pending-drafts" className="scroll-mt-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white">Drafts requiring review</h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Approval adds a sourced entry to the guide knowledge base; it does not publish site content.</p>
          </div>
          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">{activeDrafts.length} open</span>
        </div>
        {activeDrafts.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No open governance drafts.</p>
        ) : (
          <div className="space-y-3">
            {activeDrafts.map((draft) => (
              <article key={draft.id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">{draft.proposedEntry.title || 'Untitled draft — human details required'}</h4>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Status: {draft.status.replaceAll('_', ' ')} · Created: {new Date(draft.createdAt).toLocaleString()}</p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Reason: {draft.changeReason.replaceAll('_', ' ')}</p>
                    {draft.sources?.[0] && <p className="mt-1 break-all text-[11px] text-slate-400">Source: {draft.sources[0].title} · {draft.sources[0].locator}</p>}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={!canEditDrafts || busyId === draft.id || remoteNeedsToken}
                      onClick={() => setEditingDraftId((current) => current === draft.id ? null : draft.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                    >
                      <Pencil size={14} /> {editingDraftId === draft.id ? 'Close editor' : 'Edit'}
                    </button>
                    <button
                      type="button"
                      disabled={!canReviewDrafts || draft.status !== 'pending_review' || busyId === draft.id || remoteNeedsToken}
                      onClick={() => handleApprove(draft.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Check size={14} /> Approve
                    </button>
                    <button
                      type="button"
                      disabled={!canReviewDrafts || busyId === draft.id || remoteNeedsToken}
                      onClick={() => handleReject(draft.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-rose-700 px-3 py-2 text-xs font-bold text-white disabled:opacity-40"
                    >
                      <X size={14} /> Reject
                    </button>
                    <button
                      type="button"
                      disabled={!canEditDrafts || busyId === draft.id || remoteNeedsToken}
                      onClick={() => handleDeleteDraft(draft.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 px-3 py-2 text-xs font-semibold text-rose-700 disabled:opacity-40 dark:border-rose-900 dark:text-rose-300"
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                </div>
                {editingDraftId === draft.id && canEditDrafts && (
                  <GovernanceDraftEditor
                    draft={draft}
                    busy={busyId === draft.id || remoteNeedsToken}
                    onCancel={() => setEditingDraftId(null)}
                    onSave={handleSaveDraft}
                  />
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <section id="governance-audit-log" className="scroll-mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
          <ClipboardCheck className="h-5 w-5 text-teal-700 dark:text-teal-300" />
          <h3 className="font-bold text-slate-900 dark:text-white">Governance audit log</h3>
          <p className="text-[10px] text-slate-500">Latest {Math.min(store.auditLog.length, 200)} entries</p>
          </div>
          <div className="flex gap-2">
            <button className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200" disabled={busyId === 'refresh'} onClick={handleRefreshGovernance} type="button"><RefreshCw className={busyId === 'refresh' ? 'animate-spin' : ''} size={13} />Refresh</button>
            <button className="rounded-lg border border-rose-300 px-3 py-2 text-xs font-semibold text-rose-700 disabled:opacity-50 dark:border-rose-900 dark:text-rose-300" disabled={!store.auditLog.length || Boolean(busyId)} onClick={() => setIsClearAuditOpen(true)} type="button">Clear Audit Logs</button>
          </div>
        </div>
        {store.auditLog.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No draft or approval actions have been recorded.</p>
        ) : (
          <ol className="space-y-2">
            {[...store.auditLog].reverse().slice(0, 30).map((event) => (
              <li key={event.id} className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/60">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                  <span className="font-bold text-slate-800 dark:text-slate-100">{event.action.replaceAll('_', ' ')}</span>
                  <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-bold text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">{event.approvalStatus?.replaceAll('_', ' ') || 'not recorded'}</span>
                  <span className="text-slate-500 dark:text-slate-400">{event.actorRole}: {event.actorId}</span>
                  {event.initiatedBy?.id !== event.actorId && <span className="text-slate-400">initiated by {event.initiatedBy?.role}: {event.initiatedBy?.id}</span>}
                  <time className="text-slate-400" dateTime={event.occurredAt}>{new Date(event.occurredAt).toLocaleString()}</time>
                </div>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{event.summary}</p>
                {event.sources?.map((source) => <p key={`${event.id}-${source.id}`} className="mt-1 break-all text-[10px] text-slate-400">Source: {source.title} · {source.locator}</p>)}
              </li>
            ))}
          </ol>
        )}
      </section>
      <p className="flex items-start gap-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        Analysis is local and rule-based. It reads only static announcement titles/dates and allow-listed homepage notice fields; it does not read dynamic announcement descriptions, faculty profiles, admissions, payments, gallery uploads, passwords, API keys, or examination-result records, and it does not call an external AI service.
      </p>
    </div>
  );
}
