const configuredUrl = typeof import.meta.env?.VITE_APPS_SCRIPT_URL === 'string'
  ? import.meta.env.VITE_APPS_SCRIPT_URL.trim()
  : '';

const RESTRICTED_RESPONSE_PATTERNS = [
  /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i,
  /\b\d{5}-?\d{7}-?\d\b/,
  /\b(?:\+?92[\s-]?)?0?3\d{2}[\s-]?\d{7}\b/,
  /\b(?:api[\s_-]?key|password|passwd|secret|access[\s_-]?token)\s*[:=]/i,
  /\b(?:exam(?:ination)?\s+)?results?\s+(?:for|of)\s+(?:a\s+)?(?:student|candidate)\b/i,
  /\b\d{1,3}\s*(?:marks|percent|%)\b|\bmarks?\s*[:=]\s*\d{1,3}\b/i,
  /\broll\s*(?:no|number)\s*[:#-]?\s*\d{4,}\b/i
];

function isRestrictedText(value) {
  return typeof value === 'string'
    && RESTRICTED_RESPONSE_PATTERNS.some((pattern) => pattern.test(value));
}

function isSafeLink(link) {
  if (!link || typeof link.href !== 'string') return false;
  return /^\/(?!\/)/.test(link.href)
    || /^https:\/\/[^/@\s]+(?:\/|$)/i.test(link.href);
}

function validateReply(reply) {
  if (!reply || typeof reply !== 'object' || Array.isArray(reply) || reply.matched !== true) {
    return null;
  }
  if (typeof reply.text !== 'string' || reply.text.length > 2000 || isRestrictedText(reply.text)) {
    throw new Error('Google backend returned an unsafe guide response.');
  }
  const links = Array.isArray(reply.links)
    ? reply.links.filter((link) => isSafeLink(link)
      && typeof link.label === 'string'
      && ['page', 'download'].includes(link.kind))
    : [];
  const sources = Array.isArray(reply.sources)
    ? reply.sources.filter((source) => typeof source === 'string' && !isRestrictedText(source))
    : [];
  return { text: reply.text, links, sources };
}

function validateStore(store) {
  if (!store || typeof store !== 'object'
    || !Array.isArray(store.approvedKnowledge)
    || !Array.isArray(store.pendingDrafts)
    || !Array.isArray(store.auditLog)) {
    throw new Error('Google backend returned an invalid governance store.');
  }
  const actor = store.currentActor;
  const validRoles = ['content_editor', 'authorized_approver', 'principal_system_admin'];
  if (!actor || typeof actor.id !== 'string' || !validRoles.includes(actor.role)
    || !actor.permissions || typeof actor.permissions.canEditDrafts !== 'boolean'
    || typeof actor.permissions.canReviewDrafts !== 'boolean') {
    throw new Error('Google backend returned invalid role permissions.');
  }
  return store;
}

export function createGoogleBackendClient({ url = configuredUrl, fetchImpl = globalThis.fetch } = {}) {
  const endpoint = typeof url === 'string' ? url.trim() : '';

  const requireEndpoint = () => {
    if (!endpoint) throw new Error('Google Apps Script URL is not configured.');
    let parsed;
    try {
      parsed = new URL(endpoint);
    } catch {
      throw new Error('Google Apps Script URL is invalid.');
    }
    if (parsed.protocol !== 'https:' || parsed.hostname !== 'script.google.com'
      || !/^\/macros\/s\/[^/]+\/exec$/.test(parsed.pathname)) {
      throw new Error('Use the deployed HTTPS Google Apps Script Web App URL.');
    }
    if (typeof fetchImpl !== 'function') throw new Error('Fetch is unavailable in this browser.');
  };

  const request = async (action, data = {}, adminToken) => {
    requireEndpoint();
    const body = { ...data, action };
    if (adminToken) body.adminToken = adminToken;
    let response;
    try {
      response = await fetchImpl(endpoint, {
        method: 'POST',
        mode: 'cors',
        credentials: 'omit',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify(body)
      });
    } catch {
      throw new Error('Google Apps Script could not be reached. Check the deployment URL and browser network access.');
    }
    if (!response || !response.ok) {
      throw new Error('Google Apps Script returned an unsuccessful response.');
    }

    let result;
    try {
      result = await response.json();
    } catch {
      throw new Error('Google Apps Script returned an unreadable response.');
    }
    if (!result || result.ok !== true) {
      throw new Error(typeof result?.error === 'string' ? result.error : 'Google backend request failed.');
    }
    return result.data;
  };

  return {
    isConfigured: () => Boolean(endpoint),
    guideReply: async (query, language) => validateReply(await request('guide', { query, language })),
    guideReplyWithLocalFallback: async (query, language, localFallback) => {
      if (typeof localFallback !== 'function') throw new Error('A local guide fallback is required.');
      if (!endpoint) return localFallback();
      try {
        return (await request('guide', { query, language })) || localFallback();
      } catch {
        return { ...localFallback(), backendUnavailable: true };
      }
    },
    adminStore: async (adminToken) => validateStore(await request('adminStore', {}, adminToken)),
    createDraft: async (finding, adminToken) => validateStore(await request('createDraft', { finding }, adminToken)),
    saveDraft: async (id, form, adminToken) => validateStore(await request('saveDraft', { id, form }, adminToken)),
    approveDraft: async (id, adminToken) => validateStore(await request('approveDraft', { id }, adminToken)),
    rejectDraft: async (id, adminToken) => validateStore(await request('rejectDraft', { id }, adminToken))
  };
}

const googleBackendClient = createGoogleBackendClient();

export const isGoogleBackendConfigured = () => googleBackendClient.isConfigured();
export const getGoogleGuideReply = (...args) => googleBackendClient.guideReply(...args);
export const getGuideReplyWithLocalFallback = (...args) => googleBackendClient.guideReplyWithLocalFallback(...args);
export const getGoogleAdminStore = (...args) => googleBackendClient.adminStore(...args);
export const createGoogleDraft = (...args) => googleBackendClient.createDraft(...args);
export const saveGoogleDraft = (...args) => googleBackendClient.saveDraft(...args);
export const approveGoogleDraft = (...args) => googleBackendClient.approveDraft(...args);
export const rejectGoogleDraft = (...args) => googleBackendClient.rejectDraft(...args);
