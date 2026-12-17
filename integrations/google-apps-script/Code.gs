/**
 * College Dost AI - Google Apps Script Web App Backend
 * Sheet Name: College_Dost_AI_Knowledge
 * Tabs: Approved_KB, Pending_Drafts, Audit_Log
 *
 * Security Rules:
 * - Store GEMINI_API_KEY and GOVERNANCE_SHARED_TOKEN in Apps Script Script Properties ONLY.
 * - Never log or return secrets, passwords, CNICs, or raw sensitive user text.
 * - Gemini is optional and strictly constrained to selecting an ID from approved candidates.
 */

var SHEET_TABS = {
  APPROVED: 'Approved_KB',
  DRAFTS: 'Pending_Drafts',
  AUDIT: 'Audit_Log'
};

var HEADERS = {
  Approved_KB: [
    'id',
    'category',
    'status',
    'en_title',
    'en_summary',
    'ur_title',
    'ur_summary',
    'ps_title',
    'ps_summary',
    'source_label',
    'source_ref',
    'related_routes_json',
    'downloads_json',
    'effective_date',
    'expiry_date',
    'approved_by',
    'approver_role',
    'approved_at',
    'review_note'
  ],
  Pending_Drafts: [
    'id',
    'category',
    'review_status',
    'en_title',
    'en_summary',
    'ur_title',
    'ur_summary',
    'ps_title',
    'ps_summary',
    'source_label',
    'source_ref',
    'created_by',
    'created_by_role',
    'created_at',
    'reviewed_by',
    'reviewed_at',
    'review_note'
  ],
  Audit_Log: [
    'id',
    'timestamp',
    'action',
    'actor',
    'actor_role',
    'target_type',
    'target_id',
    'changed_fields_json',
    'source_ref',
    'summary'
  ]
};

function doGet() {
  return jsonResponse({
    ok: true,
    service: 'College Dost AI Apps Script Gateway',
    tabs: [SHEET_TABS.APPROVED, SHEET_TABS.DRAFTS, SHEET_TABS.AUDIT],
    geminiConfigured: Boolean(getScriptProp('GEMINI_API_KEY'))
  });
}

function doPost(e) {
  try {
    var payload = e && e.postData && e.postData.contents ? JSON.parse(e.postData.contents) : {};
    var action = String(payload.action || '');

    if (action === 'health') {
      return jsonResponse({
        ok: true,
        geminiConfigured: Boolean(getScriptProp('GEMINI_API_KEY'))
      });
    }

    if (action === 'getApprovedKnowledge') {
      return jsonResponse({
        ok: true,
        approvedKnowledge: readApprovedKnowledge()
      });
    }

    if (action === 'selectApprovedCandidate') {
      return jsonResponse(handleSelectApprovedCandidate(payload));
    }

    if (action === 'syncKnowledgeBundle') {
      if (!isAuthorizedWrite(payload.authToken)) {
        return jsonResponse({ ok: false, error: 'UNAUTHORIZED_WRITE' });
      }
      return jsonResponse(handleSyncBundle(payload));
    }

    return jsonResponse({ ok: false, error: 'UNSUPPORTED_ACTION' });
  } catch (err) {
    return jsonResponse({ ok: false, error: 'REQUEST_FAILED', detail: String(err && err.message ? err.message : err) });
  }
}

function getScriptProp(key) {
  return PropertiesService.getScriptProperties().getProperty(key) || '';
}

function isAuthorizedWrite(token) {
  var expected = getScriptProp('GOVERNANCE_SHARED_TOKEN');
  if (!expected) return false;
  return String(token || '') === String(expected);
}

function getOrCreateSheet(tabName) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(tabName);
  if (!sheet) {
    sheet = ss.insertSheet(tabName);
    sheet.appendRow(HEADERS[tabName]);
  } else if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS[tabName]);
  }
  return sheet;
}

function redactSensitive(text) {
  var str = String(text || '');
  return str
    .replace(/AIza[0-9A-Za-z\-_]{20,}/g, '[REDACTED]')
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, '[REDACTED]')
    .replace(/\b\d{5}-\d{7}-\d\b/g, '[REDACTED]');
}

function readApprovedKnowledge() {
  var sheet = getOrCreateSheet(SHEET_TABS.APPROVED);
  var values = sheet.getDataRange().getValues();
  if (values.length <= 1) return [];

  var rows = [];
  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    if (String(row[2]) !== 'approved') continue;
    rows.push({
      id: String(row[0] || ''),
      category: String(row[1] || 'general'),
      status: 'approved',
      languages: {
        en: { title: String(row[3] || ''), summary: String(row[4] || ''), details: String(row[4] || '') },
        ur: { title: String(row[5] || ''), summary: String(row[6] || ''), details: String(row[6] || '') },
        ps: { title: String(row[7] || ''), summary: String(row[8] || ''), details: String(row[8] || '') }
      },
      source: { label: String(row[9] || ''), documentRef: String(row[10] || '') },
      relatedRoutes: safeJsonParse(row[11], []),
      downloads: safeJsonParse(row[12], []),
      effectiveDate: String(row[13] || ''),
      expiryDate: String(row[14] || ''),
      approval: {
        approvedBy: String(row[15] || ''),
        approverRole: String(row[16] || ''),
        approvedAt: String(row[17] || ''),
        reviewNote: String(row[18] || '')
      }
    });
  }
  return rows;
}

function handleSelectApprovedCandidate(payload) {
  var apiKey = getScriptProp('GEMINI_API_KEY');
  var candidates = Array.isArray(payload.candidates) ? payload.candidates : [];
  if (!apiKey || candidates.length === 0) {
    return { ok: true, selectedId: null, fallback: true };
  }

  var cleanQuery = redactSensitive(payload.query || '').slice(0, 300);
  var compactCandidates = candidates.map(function (c) {
    return { id: String(c.id), category: String(c.category || ''), title: String(c.title || '') };
  });

  var prompt = [
    'Select the single best matching approved record ID for the student query.',
    'Return ONLY valid JSON: {"selectedId":"<id or null>"}. Never invent facts.',
    'Query: ' + cleanQuery,
    'Candidates: ' + JSON.stringify(compactCandidates)
  ].join('\n');

  var endpoint =
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' +
    encodeURIComponent(apiKey);

  var response = UrlFetchApp.fetch(endpoint, {
    method: 'post',
    contentType: 'application/json',
    muteHttpExceptions: true,
    payload: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0 }
    })
  });

  if (response.getResponseCode() !== 200) {
    return { ok: true, selectedId: null, fallback: true };
  }

  var parsed = safeJsonParse(response.getContentText(), {});
  var rawText =
    parsed &&
    parsed.candidates &&
    parsed.candidates[0] &&
    parsed.candidates[0].content &&
    parsed.candidates[0].content.parts &&
    parsed.candidates[0].content.parts[0]
      ? parsed.candidates[0].content.parts[0].text
      : '';

  var jsonMatch = String(rawText).match(/\{[\s\S]*\}/);
  var decision = jsonMatch ? safeJsonParse(jsonMatch[0], {}) : {};
  var allowed = {};
  for (var j = 0; j < compactCandidates.length; j++) {
    allowed[compactCandidates[j].id] = true;
  }

  var selectedId = decision && decision.selectedId && allowed[String(decision.selectedId)]
    ? String(decision.selectedId)
    : null;

  return { ok: true, selectedId: selectedId };
}

function handleSyncBundle(payload) {
  var approved = Array.isArray(payload.approvedKnowledge) ? payload.approvedKnowledge : [];
  var drafts = Array.isArray(payload.pendingDrafts) ? payload.pendingDrafts : [];
  var audit = Array.isArray(payload.auditLog) ? payload.auditLog : [];

  var approvedSheet = getOrCreateSheet(SHEET_TABS.APPROVED);
  approvedSheet.clearContents();
  approvedSheet.appendRow(HEADERS.Approved_KB);
  for (var i = 0; i < approved.length; i++) {
    var r = approved[i];
    approvedSheet.appendRow([
      r.id || '',
      r.category || '',
      r.status || 'approved',
      r.languages && r.languages.en ? r.languages.en.title : '',
      r.languages && r.languages.en ? r.languages.en.summary : '',
      r.languages && r.languages.ur ? r.languages.ur.title : '',
      r.languages && r.languages.ur ? r.languages.ur.summary : '',
      r.languages && r.languages.ps ? r.languages.ps.title : '',
      r.languages && r.languages.ps ? r.languages.ps.summary : '',
      r.source ? r.source.label : '',
      r.source ? r.source.documentRef : '',
      JSON.stringify(r.relatedRoutes || []),
      JSON.stringify(r.downloads || []),
      r.effectiveDate || '',
      r.expiryDate || '',
      r.approval ? r.approval.approvedBy : '',
      r.approval ? r.approval.approverRole : '',
      r.approval ? r.approval.approvedAt : '',
      r.approval ? r.approval.reviewNote : ''
    ]);
  }

  var draftSheet = getOrCreateSheet(SHEET_TABS.DRAFTS);
  draftSheet.clearContents();
  draftSheet.appendRow(HEADERS.Pending_Drafts);
  for (var d = 0; d < drafts.length; d++) {
    var df = drafts[d];
    draftSheet.appendRow([
      df.id || '',
      df.category || '',
      df.reviewStatus || 'pending_review',
      df.languages && df.languages.en ? df.languages.en.title : '',
      df.languages && df.languages.en ? df.languages.en.summary : '',
      df.languages && df.languages.ur ? df.languages.ur.title : '',
      df.languages && df.languages.ur ? df.languages.ur.summary : '',
      df.languages && df.languages.ps ? df.languages.ps.title : '',
      df.languages && df.languages.ps ? df.languages.ps.summary : '',
      df.source ? df.source.label : '',
      df.source ? df.source.documentRef : '',
      df.createdBy || '',
      df.createdByRole || '',
      df.createdAt || '',
      df.reviewedBy || '',
      df.reviewedAt || '',
      df.reviewNote || ''
    ]);
  }

  var auditSheet = getOrCreateSheet(SHEET_TABS.AUDIT);
  auditSheet.clearContents();
  auditSheet.appendRow(HEADERS.Audit_Log);
  for (var a = 0; a < audit.length; a++) {
    var au = audit[a];
    auditSheet.appendRow([
      au.id || '',
      au.timestamp || '',
      au.action || '',
      redactSensitive(au.actor || ''),
      au.actorRole || '',
      au.targetType || '',
      au.targetId || '',
      JSON.stringify(au.changedFields || []),
      redactSensitive(au.sourceRef || ''),
      redactSensitive(au.summary || '')
    ]);
  }

  return {
    ok: true,
    counts: {
      approved: approved.length,
      drafts: drafts.length,
      audit: audit.length
    }
  };
}

function safeJsonParse(raw, fallback) {
  try {
    return JSON.parse(raw);
  } catch (e) {
    return fallback;
  }
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
