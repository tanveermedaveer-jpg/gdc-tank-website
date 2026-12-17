import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bot,
  X,
  Send,
  ShieldAlert,
  ExternalLink,
  Download,
  UploadCloud,
  Sparkles
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { subscribeKnowledgeStore } from '../data/collegeKnowledge';
import { subscribeLocalData } from '../lib/adminApi';
import { answerCollegeDostQuery } from '../lib/collegeDostGuide';
import {
  getAppsScriptConfig,
  selectApprovedCandidateWithGemini
} from '../lib/collegeDostAppsScript';

const WIDGET_UI = {
  en: {
    buttonLabel: 'College Dost AI',
    subtitle: 'Verified Digital Guide (GDC Tank)',
    placeholder: 'Ask about F.Sc, BS, Admissions, Merit, Upload Guide...',
    send: 'Send',
    warning: 'Do not enter passwords, API keys, CNICs, or private secrets.',
    quickTopics: [
      { label: 'Admissions & Apply', query: 'How to apply for admission?' },
      { label: 'F.Sc & ICS', query: 'Tell me about FSc and ICS programs' },
      { label: 'BS 4-Year', query: 'BS 4-Year programs eligibility' },
      { label: '8-Point Upload Guide', query: 'Show 8-point file upload guide and limits' },
      { label: 'Downloads', query: 'Where can I download official circulars?' },
      { label: 'Contact', query: 'College phone and address' }
    ],
    greeting:
      'Assalam-o-Alaikum! I am College Dost AI (Agent 2). Ask me about F.Sc, BS programs, admissions, fee verification, circular downloads, or the 8-point file upload guide.',
    openPage: 'Open',
    sourcePrefix: 'Source:',
    localBadge: 'Safe Local Mode',
    connectedBadge: 'Sheets + Gemini Linked'
  },
  ur: {
    buttonLabel: 'کالج دوست AI',
    subtitle: 'مصدقہ ڈیجیٹل گائیڈ (GDC ٹانک)',
    placeholder: 'F.Sc، BS، داخلہ، میرٹ یا اپ لوڈ گائیڈ کے بارے میں پوچھیں...',
    send: 'بھیجیں',
    warning: 'چیٹ میں پاس ورڈ، API key، شناختی کارڈ یا خفیہ معلومات نہ لکھیں۔',
    quickTopics: [
      { label: 'داخلہ و اپلائی', query: 'داخلہ کیسے لیں اور آن لائن اپلائی کیسے کریں؟' },
      { label: 'F.Sc اور ICS', query: 'FSc اور ICS پروگرامز کی تفصیل' },
      { label: 'BS پروگرامز', query: 'BS پروگرامز کی معلومات' },
      { label: '8 نکاتی اپ لوڈ گائیڈ', query: 'فائل اپ لوڈ کی 8 نکاتی گائیڈ دکھائیں' },
      { label: 'ڈاؤن لوڈز', query: 'سرکلرز کہاں سے ڈاؤن لوڈ ہوں گے؟' },
      { label: 'رابطہ', query: 'کالج کا پتہ اور فون نمبر' }
    ],
    greeting:
      'السلام علیکم! میں College Dost AI (Agent 2) ہوں۔ آپ مجھ سے F.Sc، BS پروگرامز، داخلہ، فیس تصدیق، سرکلر ڈاؤن لوڈز اور 8 نکاتی اپ لوڈ گائیڈ کے بارے میں پوچھ سکتے ہیں۔',
    openPage: 'کھولیں',
    sourcePrefix: 'ماخذ:',
    localBadge: 'محفوظ مقامی موڈ',
    connectedBadge: 'گوگل شیٹس فعال'
  },
  ps: {
    buttonLabel: 'کالج دوست AI',
    subtitle: 'تایید شوی ډیجیټل لارښود (GDC ټانک)',
    placeholder: 'د F.Sc، BS، داخلې، مېرټ یا اپلوډ لارښود په اړه وپوښتئ...',
    send: 'استول',
    warning: 'پاسورډونه، API کیز یا شناختي کارډ معلومات مه لیکئ.',
    quickTopics: [
      { label: 'داخله او اپلای', query: 'د داخلې او انلاین اپلای پروسه څنګه ده؟' },
      { label: 'F.Sc او ICS', query: 'FSc او ICS پروګرامونه' },
      { label: 'BS پروګرامونه', query: 'BS پروګرامونه' },
      { label: '8 نکاتی اپلوډ', query: 'د فایل اپلوډ 8 نکاتی لارښود وښایاست' },
      { label: 'ډاونلوډونه', query: 'امتحاني سرکلر ډاونلوډ' },
      { label: 'اړیکه', query: 'د کالج پته او ټیلیفون' }
    ],
    greeting:
      'السلام علیکم! زه College Dost AI (Agent 2) یم. د F.Sc، BS، داخلې، فیس تصدیق، ډاونلوډونو او د فایل پورته کولو 8 نکاتی لارښود په اړه پوښتنه وکړئ.',
    openPage: 'خلاص کړئ',
    sourcePrefix: 'سرچینه:',
    localBadge: 'خوندي سیمه‌ییز موډ',
    connectedBadge: 'ګوګل شیټس فعال'
  }
};

export default function CollegeDostWidget() {
  const { language: siteLanguage } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [chatLang, setChatLang] = useState(() => (siteLanguage === 'ur' ? 'ur' : 'en'));
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [knowledgeStore, setKnowledgeStore] = useState(null);
  const [liveCirculars, setLiveCirculars] = useState([]);
  const [messages, setMessages] = useState([]);

  const appsScriptConfig = getAppsScriptConfig();
  const ui = WIDGET_UI[chatLang] || WIDGET_UI.en;
  const isRtl = chatLang === 'ur' || chatLang === 'ps';

  useEffect(() => {
    setChatLang((prev) => (prev === 'ps' ? 'ps' : siteLanguage === 'ur' ? 'ur' : 'en'));
  }, [siteLanguage]);

  useEffect(() => {
    const unsubKb = subscribeKnowledgeStore((store) => setKnowledgeStore(store));
    const unsubCirculars = subscribeLocalData('circulars', (items) => {
      setLiveCirculars(Array.isArray(items) ? items : []);
    });
    return () => {
      unsubKb();
      if (typeof unsubCirculars === 'function') unsubCirculars();
    };
  }, []);

  useEffect(() => {
    if (messages.length === 0) {
      setMessages([
        {
          id: 'welcome',
          role: 'assistant',
          language: chatLang,
          title: ui.buttonLabel,
          text: ui.greeting,
          routes: ['/admission', '/academics', '/examination'],
          downloads: [],
          uploadGuide: null
        }
      ]);
    }
  }, [chatLang, messages.length, ui.buttonLabel, ui.greeting]);

  const submitQuery = async (rawQuery) => {
    const trimmed = String(rawQuery || '').trim();
    if (!trimmed || isSending) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsSending(true);

    try {
      const result = await answerCollegeDostQuery({
        query: trimmed,
        language: chatLang,
        knowledgeStore,
        liveCirculars,
        selectCandidateFn: appsScriptConfig.isConfigured
          ? selectApprovedCandidateWithGemini
          : null
      });

      const assistantMsg = {
        id: `bot-${Date.now()}`,
        role: 'assistant',
        language: result.language,
        blockedSensitive: result.blockedSensitive,
        title: result.title,
        text: result.answer,
        routes: result.routes || [],
        downloads: result.downloads || [],
        uploadGuide: result.uploadGuide || null,
        source: result.source
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } finally {
      setIsSending(false);
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    submitQuery(input);
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 flex flex-col items-end">
      {isOpen && (
        <div
          dir={isRtl ? 'rtl' : 'ltr'}
          className="mb-3 w-[calc(100vw-2rem)] sm:w-[400px] max-h-[80vh] flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden"
          role="dialog"
          aria-label="College Dost AI Digital Guide"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-slate-900 via-teal-900 to-blue-950 text-white px-4 py-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center flex-shrink-0">
                <Bot className="w-5 h-5 text-teal-300" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="text-sm font-bold truncate">{ui.buttonLabel}</h3>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-teal-200 font-medium">
                    {appsScriptConfig.isConfigured ? ui.connectedBadge : ui.localBadge}
                  </span>
                </div>
                <p className="text-[11px] text-teal-200/80 truncate">{ui.subtitle}</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 flex-shrink-0">
              <select
                aria-label="Select chat language"
                value={chatLang}
                onChange={(e) => setChatLang(e.target.value)}
                className="bg-slate-800/90 text-white text-[11px] font-semibold px-2 py-1 rounded-lg border border-slate-700 outline-none"
              >
                <option value="en">EN</option>
                <option value="ur">اردو</option>
                <option value="ps">پښتو</option>
              </select>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close College Dost AI"
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Sensitive info warning */}
          <div className="bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200/70 dark:border-amber-800/50 px-3 py-1.5 flex items-center gap-2 text-[11px] text-amber-800 dark:text-amber-300">
            <ShieldAlert className="w-3.5 h-3.5 flex-shrink-0" />
            <span>{ui.warning}</span>
          </div>

          {/* Quick Topic Chips */}
          <div className="px-3 py-2 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 flex gap-1.5 overflow-x-auto">
            {ui.quickTopics.map((topic) => (
              <button
                key={topic.label}
                type="button"
                onClick={() => submitQuery(topic.query)}
                className="whitespace-nowrap text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-slate-700 transition-colors flex-shrink-0"
              >
                {topic.label}
              </button>
            ))}
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs bg-slate-50/40 dark:bg-slate-950/30">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 shadow-sm ${
                    msg.role === 'user'
                      ? 'bg-teal-700 text-white'
                      : msg.blockedSensitive
                        ? 'bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200'
                        : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100'
                  }`}
                >
                  {msg.role === 'assistant' && msg.title && (
                    <div className="font-bold text-teal-700 dark:text-teal-300 mb-1 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 flex-shrink-0" />
                      <span>{msg.title}</span>
                    </div>
                  )}

                  <p className="whitespace-pre-line leading-relaxed">{msg.text}</p>

                  {/* 8-Point Upload Guide Block */}
                  {msg.uploadGuide && Array.isArray(msg.uploadGuide.points) && (
                    <div className="mt-2.5 pt-2 border-t border-slate-200 dark:border-slate-700 space-y-1.5">
                      <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white text-[11px]">
                        <UploadCloud className="w-3.5 h-3.5 text-teal-600" />
                        <span>{msg.uploadGuide.heading}</span>
                      </div>
                      <ol className="space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                        {msg.uploadGuide.points.map((pt) => (
                          <li key={pt.step} className="leading-snug">
                            <strong className="text-slate-800 dark:text-slate-100">
                              {pt.step}. {pt.label}:
                            </strong>{' '}
                            {pt.text}
                          </li>
                        ))}
                      </ol>
                      <p className="text-[10px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 p-1.5 rounded-lg">
                        {msg.uploadGuide.sensitiveWarning}
                      </p>
                    </div>
                  )}

                  {/* Verified Routes */}
                  {Array.isArray(msg.routes) && msg.routes.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-700/70 flex flex-wrap gap-1.5">
                      {msg.routes.map((route) => (
                        <Link
                          key={route}
                          to={route}
                          onClick={() => setIsOpen(false)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200/70 dark:border-teal-800/60 text-[11px] font-semibold hover:bg-teal-100 dark:hover:bg-teal-900/60 transition-colors"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>
                            {ui.openPage} {route}
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}

                  {/* Approved Downloads */}
                  {Array.isArray(msg.downloads) && msg.downloads.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-700/70 space-y-1">
                      {msg.downloads.map((dl) =>
                        dl.url.startsWith('/') ? (
                          <Link
                            key={dl.id}
                            to={dl.url}
                            onClick={() => setIsOpen(false)}
                            className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-700/60 text-slate-800 dark:text-slate-100 hover:bg-teal-50 dark:hover:bg-teal-950/60 text-[11px] font-semibold"
                          >
                            <span className="truncate">{dl.label}</span>
                            <Download className="w-3.5 h-3.5 text-teal-600 flex-shrink-0" />
                          </Link>
                        ) : (
                          <a
                            key={dl.id}
                            href={dl.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-700/60 text-slate-800 dark:text-slate-100 hover:bg-teal-50 dark:hover:bg-teal-950/60 text-[11px] font-semibold"
                          >
                            <span className="truncate">{dl.label}</span>
                            <Download className="w-3.5 h-3.5 text-teal-600 flex-shrink-0" />
                          </a>
                        )
                      )}
                    </div>
                  )}

                  {msg.role === 'assistant' && msg.source?.label && (
                    <div className="mt-1.5 text-[10px] text-slate-400">
                      {ui.sourcePrefix} {msg.source.label}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Input Form */}
          <form
            onSubmit={handleFormSubmit}
            className="p-2.5 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={ui.placeholder}
              className="flex-1 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-xl px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-teal-500"
            />
            <button
              type="submit"
              disabled={isSending || !input.trim()}
              className="bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1 transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{ui.send}</span>
            </button>
          </form>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={ui.buttonLabel}
        className="flex items-center gap-2 bg-gradient-to-r from-teal-700 to-blue-900 hover:from-teal-600 hover:to-blue-800 text-white font-bold px-4 py-3 rounded-full shadow-xl border border-teal-400/30 transition-all hover:scale-105"
      >
        <Bot className="w-5 h-5 text-teal-200" />
        <span className="text-xs sm:text-sm">{ui.buttonLabel}</span>
      </button>
    </div>
  );
}
