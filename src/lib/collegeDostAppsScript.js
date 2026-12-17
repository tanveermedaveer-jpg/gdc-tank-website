import { containsSensitivePattern, redactSensitiveText } from './collegeDostRbac.js';

const getEnvAppsScriptUrl = () => {
  try {
    if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_APPS_SCRIPT_URL) {
      return String(import.meta.env.VITE_APPS_SCRIPT_URL).trim();
    }
  } catch {
    // Ignore in non-Vite runtimes
  }
  if (typeof process !== 'undefined' && process.env?.VITE_APPS_SCRIPT_URL) {
    return String(process.env.VITE_APPS_SCRIPT_URL).trim();
  }
  return '';
};

export const getAppsScriptConfig = (overrideUrl = '') => {
  const url = (overrideUrl || getEnvAppsScriptUrl()).trim();
  const isValidHttps = /^https:\/\/script\.google\.com\/macros\/s\/.+/.test(url) || /^https?:\/\//.test(url);
  return {
    isConfigured: Boolean(url && isValidHttps),
    mode: url && isValidHttps ? 'apps_script' : 'local',
    url: url && isValidHttps ? url : ''
  };
};

const postToAppsScript = async (url, payload, fetchImpl = globalThis.fetch) => {
  if (typeof fetchImpl !== 'function') {
    throw new Error('Fetch API is unavailable in this environment.');
  }
  const response = await fetchImpl(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    throw new Error(`Apps Script HTTP ${response.status}`);
  }
  return response.json();
};

export const fetchApprovedKnowledgeFromSheet = async ({ url = '', fetchImpl } = {}) => {
  const config = getAppsScriptConfig(url);
  if (!config.isConfigured) {
    return { ok: false, mode: 'local', items: [], reason: 'VITE_APPS_SCRIPT_URL not configured' };
  }

  try {
    const data = await postToAppsScript(config.url, { action: 'getApprovedKnowledge' }, fetchImpl);
    const items = Array.isArray(data?.approvedKnowledge)
      ? data.approvedKnowledge.filter((item) => item && item.status === 'approved')
      : [];
    return { ok: true, mode: 'apps_script', items };
  } catch (error) {
    return { ok: false, mode: 'local', items: [], reason: error?.message || 'Network error' };
  }
};

/**
 * Calls optional Gemini reranker via Apps Script backend.
 * - Never holds GEMINI_API_KEY in the frontend.
 * - Refuses to forward any query matching sensitive patterns.
 * - Strictly constrains output to an ID present in `candidates`.
 */
export const selectApprovedCandidateWithGemini = async ({
  query,
  language = 'en',
  candidates = [],
  url = '',
  fetchImpl
}) => {
  if (!query || !Array.isArray(candidates) || candidates.length === 0) {
    return { selectedId: null, mode: 'local', reason: 'no_candidates' };
  }

  if (containsSensitivePattern(query)) {
    return { selectedId: null, mode: 'blocked', blocked: true, reason: 'sensitive_input_blocked' };
  }

  const config = getAppsScriptConfig(url);
  if (!config.isConfigured) {
    return { selectedId: null, mode: 'local', reason: 'VITE_APPS_SCRIPT_URL not configured' };
  }

  const safeCandidates = candidates.map((item) => ({
    id: String(item.id),
    category: String(item.category || ''),
    title: String(item.title || '')
  }));

  try {
    const data = await postToAppsScript(
      config.url,
      {
        action: 'selectApprovedCandidate',
        language,
        query: redactSensitiveText(query).slice(0, 300),
        candidates: safeCandidates
      },
      fetchImpl
    );

    const allowedIds = new Set(safeCandidates.map((c) => c.id));
    const candidateId = data?.selectedId ? String(data.selectedId) : null;
    if (candidateId && allowedIds.has(candidateId)) {
      return { selectedId: candidateId, mode: 'apps_script' };
    }
    return { selectedId: null, mode: 'apps_script', reason: 'invalid_or_unmatched_candidate' };
  } catch (error) {
    return { selectedId: null, mode: 'local', reason: error?.message || 'Network error' };
  }
};

export const syncGovernanceBundleToSheet = async ({
  store,
  governanceToken = '',
  url = '',
  fetchImpl
}) => {
  const config = getAppsScriptConfig(url);
  if (!config.isConfigured) {
    return {
      ok: false,
      mode: 'local',
      reason: 'Safe local mode active (VITE_APPS_SCRIPT_URL not set).'
    };
  }

  if (!governanceToken || !String(governanceToken).trim()) {
    return {
      ok: false,
      mode: 'apps_script',
      reason: 'Runtime governance authorization token is required to push writes to Google Sheets.'
    };
  }

  try {
    const payload = {
      action: 'syncKnowledgeBundle',
      authToken: String(governanceToken).trim(),
      approvedKnowledge: store?.approvedKnowledge || [],
      pendingDrafts: store?.pendingDrafts || [],
      auditLog: store?.auditLog || []
    };
    const data = await postToAppsScript(config.url, payload, fetchImpl);
    return { ok: Boolean(data?.ok), mode: 'apps_script', data };
  } catch (error) {
    return { ok: false, mode: 'apps_script', reason: error?.message || 'Sync failed' };
  }
};
