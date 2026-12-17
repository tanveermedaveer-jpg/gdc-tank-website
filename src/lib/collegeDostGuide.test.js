import { describe, expect, it, vi } from 'vitest';
import {
  VERIFIED_PORTAL_ROUTES,
  createInitialKnowledgeStore
} from '../data/collegeKnowledge.js';
import {
  getAppsScriptConfig,
  selectApprovedCandidateWithGemini
} from './collegeDostAppsScript.js';
import {
  answerCollegeDostQuery,
  detectGuideLanguage,
  getApprovedDownloads,
  getEightPointUploadGuide
} from './collegeDostGuide.js';

describe('College Dost AI - Agent 2 Digital Guide & Apps Script Integration', () => {
  it('supports English, Urdu, and Pashto language detection and responses', async () => {
    const store = createInitialKnowledgeStore();

    expect(detectGuideLanguage('Tell me about BS Computer Science', 'en')).toBe('en');
    expect(detectGuideLanguage('داخلہ کا طریقہ کیا ہے؟', 'en')).toBe('ur');
    expect(detectGuideLanguage('د داخلې پروسه څنګه ده؟', 'en')).toBe('ps');

    const urRes = await answerCollegeDostQuery({
      query: 'داخلہ اور آن لائن اپلائی کا طریقہ بتائیں',
      language: 'ur',
      knowledgeStore: store
    });
    expect(urRes.language).toBe('ur');
    expect(urRes.routes).toContain('/admission');
    expect(urRes.routes).toContain('/apply');

    const psRes = await answerCollegeDostQuery({
      query: 'د داخلې او انلاین اپلای په اړه معلومات راکړئ',
      language: 'ps',
      knowledgeStore: store
    });
    expect(psRes.language).toBe('ps');
    expect(psRes.routes).toContain('/admission');
  });

  it('returns only verified existing portal routes and clarifies missing library/QEC/results routes', async () => {
    const store = createInitialKnowledgeStore();
    const validSet = new Set(VERIFIED_PORTAL_ROUTES.map((r) => r.path));

    const res = await answerCollegeDostQuery({
      query: 'Where is the digital library, QEC portal, and online result portal?',
      language: 'en',
      knowledgeStore: store
    });

    for (const route of res.routes) {
      expect(validSet.has(route)).toBe(true);
    }
    expect(res.routes).not.toContain('/digital-library');
    expect(res.routes).not.toContain('/qec');
    expect(res.routes).not.toContain('/results-portal');
    expect(res.answer).toMatch(/does not have a separate Digital Library route/i);
  });

  it('provides the full 8-point upload guide with exact portal limits and no fake reference claim', async () => {
    const store = createInitialKnowledgeStore();
    const guide = getEightPointUploadGuide('en');
    expect(guide.points).toHaveLength(8);
    expect(guide.sensitiveWarning).toMatch(/NEVER share passwords/i);

    const res = await answerCollegeDostQuery({
      query: 'How do I upload a file, receipt screenshot, or gallery photo?',
      language: 'en',
      knowledgeStore: store
    });

    expect(res.uploadGuide?.points).toHaveLength(8);
    const joined = res.uploadGuide.points.map((p) => p.text).join(' ');
    expect(joined).toContain('5 MB');
    expect(joined).toContain('10 MB');
    expect(joined).toContain('/apply has NO public file upload');
    expect(joined).toContain('does NOT submit your file');
  });

  it('serves only approved downloads and excludes placeholder # links or unapproved drafts', () => {
    const store = createInitialKnowledgeStore();
    store.approvedKnowledge.push({
      id: 'kb-unapproved-dl',
      category: 'downloads',
      status: 'draft',
      languages: { en: { title: 'Draft', summary: 'Draft', details: 'Draft' }, ur: {}, ps: {} },
      source: { label: 'Draft', documentRef: 'D-1' },
      relatedRoutes: [],
      downloads: [{ id: 'dl-draft', label: 'Secret Draft PDF', url: 'https://example.com/draft.pdf' }],
      approval: {}
    });

    const downloads = getApprovedDownloads(store.approvedKnowledge, [
      { id: 'circ-sample', title: 'Placeholder Circular', url: '#' },
      { id: 'circ-real', title: 'Approved Date Sheet PDF', public_url: 'data:application/pdf;base64,JVBERi0x' }
    ]);

    expect(downloads.some((d) => d.url === '#')).toBe(false);
    expect(downloads.some((d) => d.id === 'dl-draft')).toBe(false);
    expect(downloads.some((d) => d.id === 'circ-circ-real')).toBe(true);
  });

  it('blocks sensitive queries locally and operates safely when VITE_APPS_SCRIPT_URL is unset', async () => {
    const store = createInitialKnowledgeStore();
    const fakeToken = ['AIza', 'SyFakeGeminiKey987654321098765'].join('');
    const selectSpy = vi.fn();

    const blockedRes = await answerCollegeDostQuery({
      query: `My key is ${fakeToken} and CNIC is 12101-1234567-1`,
      language: 'en',
      knowledgeStore: store,
      selectCandidateFn: selectSpy
    });

    expect(blockedRes.blockedSensitive).toBe(true);
    expect(selectSpy).not.toHaveBeenCalled();

    const config = getAppsScriptConfig('');
    expect(config.isConfigured).toBe(false);
    expect(config.mode).toBe('local');

    // Constrained Gemini selection rejects hallucinated IDs not in candidate list
    const fakeFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ selectedId: 'hallucinated-id-999' })
    });
    const invalidSelection = await selectApprovedCandidateWithGemini({
      query: 'BS Computer Science',
      candidates: [{ id: 'kb-bs-programs', title: 'BS 4-Year Degree Programs', category: 'programs_bs' }],
      url: 'https://script.google.com/macros/s/demo/exec',
      fetchImpl: fakeFetch
    });
    expect(invalidSelection.selectedId).toBeNull();
  });
});
