import { useEffect, useState } from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  FilePlus2,
  History,
  Database,
  RefreshCw,
  Lock
} from 'lucide-react';
import {
  loadKnowledgeStore,
  subscribeKnowledgeStore,
  REQUIRED_KNOWLEDGE_CATEGORIES
} from '../data/collegeKnowledge';
import { DEFAULT_ANNOUNCEMENTS } from '../data/defaultAnnouncements';
import {
  PERMISSIONS,
  ROLE_DEFINITIONS,
  ROLES,
  hasPermission
} from '../lib/collegeDostRbac';
import {
  createGovernanceDraft,
  reviewGovernanceDraft,
  runGovernanceAudit
} from '../lib/collegeDostGovernance';
import {
  getAppsScriptConfig,
  syncGovernanceBundleToSheet
} from '../lib/collegeDostAppsScript';

const EMPTY_DRAFT_FORM = {
  category: 'notices',
  sourceLabel: '',
  sourceRef: '',
  effectiveDate: '2026-08-24',
  expiryDate: '2027-07-31',
  relatedRoutes: '/all-announcements',
  enTitle: '',
  enSummary: '',
  urTitle: '',
  urSummary: '',
  psTitle: '',
  psSummary: '',
  reviewNote: ''
};

export default function CollegeDostGovernancePanel({
  adminUsername = 'Prof. Shabir Ahmad',
  circulars = [],
  settings = {}
}) {
  const [store, setStore] = useState(() => loadKnowledgeStore());
  const [activeGovernanceRole, setActiveGovernanceRole] = useState(ROLES.PRINCIPAL_ADMIN);
  const [auditReport, setAuditReport] = useState(null);
  const [draftForm, setDraftForm] = useState(EMPTY_DRAFT_FORM);
  const [reviewNotes, setReviewNotes] = useState({});
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [runtimeToken, setRuntimeToken] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);

  const appsScriptConfig = getAppsScriptConfig();

  useEffect(() => {
    return subscribeKnowledgeStore((next) => setStore(next));
  }, []);

  const handleRunAudit = () => {
    setErrorMessage('');
    if (!hasPermission(activeGovernanceRole, PERMISSIONS.RUN_GOVERNANCE_SCAN)) {
      setErrorMessage(`Role "${activeGovernanceRole}" is not authorized to run governance scans.`);
      return;
    }
    const report = runGovernanceAudit({
      knowledgeStore: store,
      announcements: DEFAULT_ANNOUNCEMENTS,
      circulars,
      settings
    });
    setAuditReport(report);
    setStatusMessage(`Agent 1 scan completed: ${report.totalFindings} finding(s) across ${report.totalApproved} approved records.`);
  };

  const handleCreateDraft = (e) => {
    e.preventDefault();
    setErrorMessage('');
    setStatusMessage('');

    try {
      const routes = draftForm.relatedRoutes
        .split(',')
        .map((r) => r.trim())
        .filter(Boolean);

      const updated = createGovernanceDraft(
        store,
        {
          category: draftForm.category,
          source: {
            label: draftForm.sourceLabel,
            documentRef: draftForm.sourceRef
          },
          effectiveDate: draftForm.effectiveDate,
          expiryDate: draftForm.expiryDate,
          relatedRoutes: routes,
          languages: {
            en: { title: draftForm.enTitle, summary: draftForm.enSummary, details: draftForm.enSummary },
            ur: { title: draftForm.urTitle, summary: draftForm.urSummary, details: draftForm.urSummary },
            ps: { title: draftForm.psTitle, summary: draftForm.psSummary, details: draftForm.psSummary }
          },
          reviewNote: draftForm.reviewNote
        },
        {
          actor: adminUsername,
          actorRole: activeGovernanceRole,
          persist: true
        }
      );

      setStore(updated);
      setDraftForm(EMPTY_DRAFT_FORM);
      setStatusMessage('Multilingual draft added to Pending Drafts queue (awaiting human approval).');
    } catch (err) {
      setErrorMessage(err.message);
    }
  };

  const handleReviewDraft = (draftId, decision) => {
    setErrorMessage('');
    setStatusMessage('');
    try {
      const updated = reviewGovernanceDraft(store, draftId, decision, {
        reviewer: adminUsername,
        reviewerRole: activeGovernanceRole,
        reviewNote: reviewNotes[draftId] || '',
        persist: true
      });
      setStore(updated);
      setStatusMessage(`Draft "${draftId}" marked as ${decision}.`);
    } catch (err) {
      setErrorMessage(err.message);
    }
  };

  const handleSyncToSheets = async () => {
    setErrorMessage('');
    setStatusMessage('');
    if (!hasPermission(activeGovernanceRole, PERMISSIONS.SYNC_EXTERNAL_SHEET)) {
      setErrorMessage(`Role "${activeGovernanceRole}" is not authorized to sync Google Sheets.`);
      return;
    }
    setIsSyncing(true);
    try {
      const result = await syncGovernanceBundleToSheet({
        store,
        governanceToken: runtimeToken
      });
      if (result.ok) {
        setStatusMessage('Synced Approved_KB, Pending_Drafts, and Audit_Log to Google Sheets.');
      } else {
        setStatusMessage(result.reason || 'Running in safe local mode.');
      }
    } finally {
      setIsSyncing(false);
    }
  };

  const canCreate = hasPermission(activeGovernanceRole, PERMISSIONS.CREATE_DRAFT);
  const canApprove = hasPermission(activeGovernanceRole, PERMISSIONS.APPROVE_DRAFT);
  const canViewAudit = hasPermission(activeGovernanceRole, PERMISSIONS.VIEW_AUDIT_LOG);

  return (
    <div className="space-y-6">
      {/* Top Status & RBAC Selector */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 px-3 py-1 rounded-full mb-2">
              <ShieldCheck className="w-4 h-4" /> Agent 1 · Knowledge Governance & RBAC (Schema v{store.version})
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              College Dost AI Governance Console
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Human-in-the-loop verification: no AI agent can publish directly to Approved KB without authorized human approval.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Active RBAC Actor Role
              </label>
              <select
                value={activeGovernanceRole}
                onChange={(e) => setActiveGovernanceRole(e.target.value)}
                className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100"
              >
                {ROLE_DEFINITIONS.map((def) => (
                  <option key={def.role} value={def.role}>
                    {def.label} ({def.role})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleRunAudit}
              className="mt-4 inline-flex items-center gap-2 bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-colors"
            >
              <RefreshCw className="w-4 h-4" /> Run Agent 1 Audit Scan
            </button>
          </div>
        </div>

        {statusMessage && (
          <div className="mt-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-semibold">
            {statusMessage}
          </div>
        )}
        {errorMessage && (
          <div className="mt-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 text-xs font-semibold">
            {errorMessage}
          </div>
        )}
      </div>

      {/* Stats Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-xs text-slate-500">Approved KB Records</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
            {store.approvedKnowledge.filter((i) => i.status === 'approved').length}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-xs text-slate-500">Pending Review Drafts</div>
          <div className="text-2xl font-bold text-amber-600 mt-1">
            {store.pendingDrafts.filter((d) => d.reviewStatus === 'pending_review').length}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-xs text-slate-500">Audit Log Entries</div>
          <div className="text-2xl font-bold text-teal-600 mt-1">{store.auditLog.length}</div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-xs text-slate-500">Integration Mode</div>
          <div className="text-sm font-bold text-slate-900 dark:text-white mt-2">
            {appsScriptConfig.isConfigured ? 'Google Sheets + Apps Script' : 'Safe Local Mode'}
          </div>
        </div>
      </div>

      {/* Agent 1 Audit Findings */}
      {auditReport && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            Agent 1 Audit Findings ({auditReport.totalFindings})
          </h3>
          {auditReport.findings.length === 0 ? (
            <p className="text-xs text-emerald-700 dark:text-emerald-400">
              No governance issues found. All records have valid sources, approvals, and translations.
            </p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {auditReport.findings.map((finding) => (
                <div
                  key={finding.id}
                  className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 flex items-start justify-between gap-3 text-xs"
                >
                  <div>
                    <span className="inline-block font-bold uppercase text-[10px] px-2 py-0.5 rounded bg-amber-100 text-amber-800 mr-2">
                      {finding.type}
                    </span>
                    <span className="text-slate-700 dark:text-slate-200">{finding.message}</span>
                  </div>
                  <span className="text-[10px] font-bold uppercase text-slate-400">{finding.severity}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Pending Drafts Queue */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
          Pending Drafts & Human Approval Queue
        </h3>

        {store.pendingDrafts.length === 0 ? (
          <p className="text-xs text-slate-500">No drafts in the queue yet. Create a multilingual draft below.</p>
        ) : (
          <div className="space-y-4">
            {store.pendingDrafts.map((draft) => (
              <div
                key={draft.id}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 space-y-2 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white">{draft.languages.en.title}</span>
                    <span className="ml-2 text-[10px] px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                      {draft.category}
                    </span>
                  </div>
                  <span
                    className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full ${
                      draft.reviewStatus === 'approved'
                        ? 'bg-emerald-100 text-emerald-800'
                        : draft.reviewStatus === 'rejected'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {draft.reviewStatus}
                  </span>
                </div>
                <p className="text-slate-600 dark:text-slate-300">{draft.languages.en.summary}</p>
                <p className="text-slate-600 dark:text-slate-300" dir="rtl">
                  <strong>اردو:</strong> {draft.languages.ur.title} — {draft.languages.ur.summary}
                </p>
                <p className="text-slate-600 dark:text-slate-300" dir="rtl">
                  <strong>پښتو:</strong> {draft.languages.ps.title} — {draft.languages.ps.summary}
                </p>
                <div className="text-[11px] text-slate-500">
                  Source: {draft.source.label} ({draft.source.documentRef}) · Created by {draft.createdBy} ({draft.createdByRole})
                </div>

                {draft.reviewStatus === 'pending_review' && (
                  <div className="pt-2 flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      placeholder="Mandatory human review note..."
                      value={reviewNotes[draft.id] || ''}
                      onChange={(e) =>
                        setReviewNotes((prev) => ({ ...prev, [draft.id]: e.target.value }))
                      }
                      className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      disabled={!canApprove}
                      onClick={() => handleReviewDraft(draft.id, 'approved')}
                      className="inline-flex items-center justify-center gap-1 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-bold px-3 py-1.5 rounded-lg"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                    </button>
                    <button
                      type="button"
                      disabled={!canApprove}
                      onClick={() => handleReviewDraft(draft.id, 'rejected')}
                      className="inline-flex items-center justify-center gap-1 bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white font-bold px-3 py-1.5 rounded-lg"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Multilingual Draft Form */}
      <form
        onSubmit={handleCreateDraft}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FilePlus2 className="w-4 h-4 text-teal-600" /> Create Verified Multilingual Draft (EN / UR / PS)
          </h3>
          {!canCreate && (
            <span className="text-[11px] font-semibold text-rose-600">
              Current role cannot author drafts.
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Category</label>
            <select
              value={draftForm.category}
              onChange={(e) => setDraftForm((p) => ({ ...p, category: e.target.value }))}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2"
            >
              {REQUIRED_KNOWLEDGE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Source Label *</label>
            <input
              type="text"
              required
              placeholder="e.g. Principal Office Circular"
              value={draftForm.sourceLabel}
              onChange={(e) => setDraftForm((p) => ({ ...p, sourceLabel: e.target.value }))}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Source Document Ref *</label>
            <input
              type="text"
              required
              placeholder="e.g. Circular #2026-09"
              value={draftForm.sourceRef}
              onChange={(e) => setDraftForm((p) => ({ ...p, sourceRef: e.target.value }))}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="space-y-2">
            <div className="font-bold text-slate-700 dark:text-slate-200">English (EN) *</div>
            <input
              type="text"
              required
              placeholder="English Title"
              value={draftForm.enTitle}
              onChange={(e) => setDraftForm((p) => ({ ...p, enTitle: e.target.value }))}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2"
            />
            <textarea
              required
              rows={2}
              placeholder="English Summary"
              value={draftForm.enSummary}
              onChange={(e) => setDraftForm((p) => ({ ...p, enSummary: e.target.value }))}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2"
            />
          </div>

          <div className="space-y-2" dir="rtl">
            <div className="font-bold text-slate-700 dark:text-slate-200">اردو (UR) *</div>
            <input
              type="text"
              required
              placeholder="اردو عنوان"
              value={draftForm.urTitle}
              onChange={(e) => setDraftForm((p) => ({ ...p, urTitle: e.target.value }))}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2"
            />
            <textarea
              required
              rows={2}
              placeholder="اردو خلاصہ"
              value={draftForm.urSummary}
              onChange={(e) => setDraftForm((p) => ({ ...p, urSummary: e.target.value }))}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2"
            />
          </div>

          <div className="space-y-2" dir="rtl">
            <div className="font-bold text-slate-700 dark:text-slate-200">پښتو (PS) *</div>
            <input
              type="text"
              required
              placeholder="پښتو سرلیک"
              value={draftForm.psTitle}
              onChange={(e) => setDraftForm((p) => ({ ...p, psTitle: e.target.value }))}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2"
            />
            <textarea
              required
              rows={2}
              placeholder="پښتو لنډیز"
              value={draftForm.psSummary}
              onChange={(e) => setDraftForm((p) => ({ ...p, psSummary: e.target.value }))}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={!canCreate}
          className="bg-teal-700 hover:bg-teal-800 disabled:opacity-40 text-white text-xs font-bold px-5 py-2.5 rounded-xl transition-colors"
        >
          Submit Draft for Human Approval
        </button>
      </form>

      {/* Google Sheets Sync & RBAC Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Database className="w-4 h-4 text-teal-600" /> Google Sheets (`College_Dost_AI_Knowledge`) Sync
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Status: <strong>{appsScriptConfig.isConfigured ? 'Configured via VITE_APPS_SCRIPT_URL' : 'Safe Local Mode (no VITE_APPS_SCRIPT_URL)'}</strong>.
            Gemini API keys remain strictly inside Apps Script Script Properties and never enter frontend code.
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="password"
              autoComplete="off"
              placeholder="Runtime Governance Auth Token (not stored)"
              value={runtimeToken}
              onChange={(e) => setRuntimeToken(e.target.value)}
              className="flex-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs"
            />
            <button
              type="button"
              disabled={isSyncing}
              onClick={handleSyncToSheets}
              className="bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold px-4 py-2 rounded-xl"
            >
              {isSyncing ? 'Syncing...' : 'Sync to Google Sheets'}
            </button>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Lock className="w-4 h-4 text-teal-600" /> RBAC Boundaries (Part 6)
          </h3>
          <div className="max-h-48 overflow-y-auto space-y-1.5 text-[11px]">
            {ROLE_DEFINITIONS.map((def) => (
              <div key={def.role} className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/70">
                <strong className="text-slate-800 dark:text-slate-100">{def.label}:</strong>{' '}
                <span className="text-slate-600 dark:text-slate-300">{def.boundary}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Audit Log */}
      {canViewAudit && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-3">
            <History className="w-4 h-4 text-teal-600" /> Governance Audit Log (Sanitized, No Sensitive Content)
          </h3>
          <div className="max-h-56 overflow-y-auto space-y-2 text-xs">
            {store.auditLog.map((entry) => (
              <div
                key={entry.id}
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <span className="font-bold text-teal-700 dark:text-teal-400 mr-2">{entry.action}</span>
                  <span className="text-slate-700 dark:text-slate-200">{entry.summary}</span>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    Actor: {entry.actor} ({entry.actorRole}) · Target: {entry.targetId} · Fields: {entry.changedFields.join(', ') || 'none'}
                  </div>
                </div>
                <span className="text-[10px] text-slate-400 whitespace-nowrap">{entry.timestamp}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
