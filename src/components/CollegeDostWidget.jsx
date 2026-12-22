import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Send, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { getCollegeDostReply, getGuideCopy, getQuickLinks, GUIDE_LANGUAGES } from '../lib/collegeDostGuide';
import { getGuideReplyWithLocalFallback } from '../services/googleBackendClient';
import { isSupabaseConfigured } from '../lib/supabase';
import { canFallbackToLocal, loadVerifiedGovernanceKnowledge } from '../lib/supabaseGovernance';
import { getCollegeKnowledgeStore } from '../lib/collegeDostGovernance.js';
import collegeEmblem from '../assets/college-dost-agent-mark.svg';

const MAX_MESSAGE_LENGTH = 500;
const QUICK_ACTION_IDS = new Set(['admission', 'apply', 'merit', 'payment', 'contact']);
const QUICK_ACTION_LABELS = {
  admission: 'Admission Guide',
  apply: 'Online Admission',
  merit: 'Merit Lists',
  payment: 'Fee Verification',
  contact: 'Contact'
};

function getWelcomeMessage(language) {
  if (language === 'en') {
    return 'Assalam-o-Alaikum! Welcome to the official digital portal of Govt. Captain Ashfaq Shaheed Degree College, Tank. I am College Dost AI, here to guide you through admissions, merit lists, academic programs, fee verification, and student services.';
  }
  return getGuideCopy(language).welcome;
}

export default function CollegeDostWidget() {
  const { language: siteLanguage } = useLanguage();
  const initialLanguage = siteLanguage === 'ur' ? 'ur' : 'en';
  const [language, setLanguage] = useState(initialLanguage);
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [approvedKnowledge, setApprovedKnowledge] = useState(() => (
    isSupabaseConfigured ? [] : getCollegeKnowledgeStore().approvedKnowledge.filter((entry) => !entry.archivedAt)
  ));
  const [messages, setMessages] = useState(() => [
    { id: 0, role: 'assistant', text: getWelcomeMessage(initialLanguage) }
  ]);
  const nextMessageId = useRef(1);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const copy = getGuideCopy(language);
  const direction = GUIDE_LANGUAGES.find((item) => item.code === language)?.direction || 'ltr';
  const quickLinks = getQuickLinks(language).filter((link) => QUICK_ACTION_IDS.has(link.id));

  useEffect(() => {
    if (isOpen) messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [isOpen, messages]);

  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
  }, [isOpen]);

  useEffect(() => {
    if (!isSupabaseConfigured || !isOpen) return undefined;
    let active = true;
    loadVerifiedGovernanceKnowledge()
      .then((records) => { if (active) setApprovedKnowledge(records); })
      .catch((error) => {
        if (!active) return;
        if (canFallbackToLocal(error)) setApprovedKnowledge(getCollegeKnowledgeStore().approvedKnowledge.filter((entry) => !entry.archivedAt));
        else setApprovedKnowledge([]);
      });
    return () => { active = false; };
  }, [isOpen]);

  const handleLanguageChange = (event) => {
    const selectedLanguage = event.target.value;
    setLanguage(selectedLanguage);
    setMessages([{ id: 0, role: 'assistant', text: getWelcomeMessage(selectedLanguage) }]);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const question = input.trim();
    if (!question) return;

    setMessages((current) => [
      ...current,
      { id: nextMessageId.current++, role: 'user', text: question }
    ]);
    setInput('');

    let reply;
    try {
      let currentApprovedKnowledge = approvedKnowledge;
      if (isSupabaseConfigured) {
        try {
          currentApprovedKnowledge = (await loadVerifiedGovernanceKnowledge()) || [];
          setApprovedKnowledge(currentApprovedKnowledge);
        } catch (knowledgeError) {
          if (canFallbackToLocal(knowledgeError)) {
            currentApprovedKnowledge = getCollegeKnowledgeStore().approvedKnowledge.filter((entry) => !entry.archivedAt);
            setApprovedKnowledge(currentApprovedKnowledge);
          } else {
            currentApprovedKnowledge = [];
            setApprovedKnowledge([]);
          }
        }
      }
      reply = await getGuideReplyWithLocalFallback(
        question,
        language,
        () => getCollegeDostReply(question, language, currentApprovedKnowledge)
      );
      if (reply.backendUnavailable) {
        reply = {
          ...reply,
          warning: copy.backendUnavailable
        };
        delete reply.backendUnavailable;
      }
    } catch (error) {
      console.error('Unable to load approved College Dost knowledge:', error);
      reply = {
        text: copy.knowledgeUnavailable,
        links: getQuickLinks(language).filter((link) => link.href === '/contact')
      };
    }
    setMessages((current) => [
      ...current,
      { id: nextMessageId.current++, role: 'assistant', ...reply }
    ]);
  };

  const renderLink = (link) => {
    const className = 'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-teal-800 transition hover:border-teal-500 hover:bg-teal-50 focus:outline-none focus:ring-2 focus:ring-teal-500';
    const label = language === 'en' ? QUICK_ACTION_LABELS[link.id] : link.label;
    const chipContent = <><ArrowRight aria-hidden="true" size={12} /><span>{label}</span></>;
    if (link.external || link.kind === 'download') {
      return (
        <a
          key={link.id}
          className={className}
          href={link.href}
          download={!link.external && link.kind === 'download' ? true : undefined}
          target={link.external ? '_blank' : undefined}
          rel={link.external ? 'noreferrer' : undefined}
        >
          {chipContent}
        </a>
      );
    }

    return (
      <Link
        key={link.id}
        className={className}
        to={link.href}
        onClick={() => setIsOpen(false)}
      >
        {chipContent}
      </Link>
    );
  };

  return (
    <div className="college-dost-widget" lang={language} dir={direction}>
      {isOpen && (
        <section
          aria-labelledby="college-dost-title"
          aria-modal="false"
          className="fixed inset-x-0 bottom-0 z-40 flex h-[min(46rem,calc(100dvh-env(safe-area-inset-top)-0.5rem))] max-h-[calc(100dvh-env(safe-area-inset-top)-0.5rem)] flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:inset-x-auto sm:bottom-20 sm:right-5 sm:h-[min(42rem,calc(100dvh-7rem))] sm:max-h-[calc(100dvh-7rem)] sm:w-[min(440px,calc(100vw-2rem))] sm:rounded-2xl"
          role="dialog"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          <header className="flex items-center justify-between gap-3 bg-[#0B523B] px-4 py-4 text-white sm:px-5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-amber-300/80 bg-white p-1 shadow-sm"><img alt="College Dost AI agent mark" className="h-full w-full rounded-full object-contain" src={collegeEmblem} /></span>
              <div className="min-w-0">
                <h2 id="college-dost-title" className="truncate text-base font-bold">College Dost AI</h2>
                <p className="text-[11px] leading-snug text-emerald-100">Official Institutional Agent | Govt. Captain Ashfaq Shaheed Degree College, Tank</p>
                <p className="mt-1 flex items-center gap-1 text-[11px] text-emerald-100"><span className="h-2 w-2 rounded-full bg-emerald-300" /> Active</p>
                <span className="mt-2 inline-flex max-w-full rounded-full border border-white/25 bg-white/10 px-2.5 py-1 text-[10px] leading-tight text-white/95">Connected to Official Admin Knowledge Base (Verified)</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                aria-label={copy.close}
                className="rounded-lg p-2 text-white/90 transition hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-teal-300"
                onClick={() => setIsOpen(false)}
                type="button"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
          </header>

          <div className="border-b border-slate-200 bg-white px-4 py-3 sm:px-5">
            <div aria-label={copy.language} className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2">
              <span className="mr-1 text-xs font-semibold text-slate-600">{copy.language}:</span>
              {GUIDE_LANGUAGES.map((item) => (
                <button key={item.code} aria-pressed={language === item.code} className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${language === item.code ? 'border-emerald-800 bg-emerald-800 text-white' : 'border-slate-300 bg-white text-slate-800 hover:border-emerald-500'}`} onClick={() => handleLanguageChange({ target: { value: item.code } })} type="button">{item.label}</button>
              ))}
            </div>
          </div>

          <div
            aria-live="polite"
            className="min-h-[10rem] flex-1 space-y-3 overflow-y-auto bg-gradient-to-b from-emerald-50/60 to-white p-4 sm:min-h-[13rem] sm:p-5"
          >
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[90%] space-y-2 ${message.role === 'user' ? 'text-right' : 'text-left'}`}>
                  <p className={`whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    message.role === 'user'
                      ? 'rounded-br-md bg-teal-700 text-white'
                      : 'rounded-bl-md border border-emerald-800/30 bg-white text-slate-800 shadow-sm'
                  }`}>
                    {message.text}
                  </p>
                  {message.steps?.length > 0 && (
                    <ol className="space-y-2 rounded-xl border border-slate-200 bg-white p-3 text-left dark:border-slate-700 dark:bg-slate-900">
                      {message.steps.map((step, index) => (
                        <li key={`${message.id}-step-${index}`} className="flex gap-2 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-100 text-[10px] font-bold text-teal-800 dark:bg-teal-900 dark:text-teal-100">
                            {index + 1}
                          </span>
                          <span>
                            <strong className="font-bold">{step.title}: </strong>
                            {step.detail}
                          </span>
                        </li>
                      ))}
                    </ol>
                  )}
                  {message.warning && (
                    <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold leading-relaxed text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
                      {message.warning}
                    </p>
                  )}
                  {message.sources?.length > 0 && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {copy.sources}: {message.sources.join(', ')}
                    </p>
                  )}
                  {message.links?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {message.links.map(renderLink)}
                    </div>
                  )}
                </div>
              </div>
            ))}

            <div ref={messagesEndRef} />
          </div>

          <nav aria-label={copy.quickLinks} className="flex min-h-11 flex-nowrap items-center gap-1.5 overflow-x-auto border-y border-slate-200 bg-slate-50 px-4 py-2 sm:px-5">
            {quickLinks.map(renderLink)}
          </nav>

          <form
            className="bg-white p-3 sm:px-5"
            onSubmit={handleSubmit}
          >
            <div className="flex items-end gap-2">
              <label className="sr-only" htmlFor="college-dost-message">{copy.message}</label>
              <textarea
                ref={inputRef}
                id="college-dost-message"
                className="max-h-24 min-h-11 flex-1 resize-none rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-500 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                dir="auto"
                maxLength={MAX_MESSAGE_LENGTH}
                onChange={(event) => setInput(event.target.value)}
                placeholder={copy.placeholder}
                rows={1}
                value={input}
              />
              <button
                aria-label={copy.send}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white transition hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={!input.trim()}
                type="submit"
              >
                <Send size={17} aria-hidden="true" />
              </button>
            </div>
            <p className="mt-2 text-center text-[10px] text-slate-500 dark:text-slate-400">{copy.footer}</p>
          </form>
        </section>
      )}

      {!isOpen && <button
        aria-expanded={isOpen}
        aria-label={isOpen ? copy.close : copy.open}
        className="fixed bottom-4 right-4 z-40 flex h-14 items-center gap-2 rounded-full bg-teal-700 px-4 text-sm font-bold text-white shadow-xl transition hover:-translate-y-0.5 hover:bg-teal-800 focus:outline-none focus:ring-4 focus:ring-teal-500/30 sm:bottom-5 sm:right-5"
        onClick={() => setIsOpen((current) => !current)}
        type="button"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-amber-300/80 bg-white p-0.5"><img alt="" aria-hidden="true" className="h-full w-full rounded-full object-contain" src={collegeEmblem} /></span>
        <span>College Dost AI</span>
      </button>}
    </div>
  );
}
