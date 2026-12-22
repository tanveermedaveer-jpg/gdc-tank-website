import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, MessageCircle, Send, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { getCollegeDostReply, getGuideCopy, getQuickLinks, GUIDE_LANGUAGES } from '../lib/collegeDostGuide';
import { getGuideReplyWithLocalFallback } from '../services/googleBackendClient';

const MAX_MESSAGE_LENGTH = 500;

export default function CollegeDostWidget() {
  const { language: siteLanguage } = useLanguage();
  const initialLanguage = siteLanguage === 'ur' ? 'ur' : 'en';
  const [language, setLanguage] = useState(initialLanguage);
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState(() => [
    { id: 0, role: 'assistant', text: getGuideCopy(initialLanguage).welcome }
  ]);
  const nextMessageId = useRef(1);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const copy = getGuideCopy(language);
  const direction = GUIDE_LANGUAGES.find((item) => item.code === language)?.direction || 'ltr';
  const quickLinks = getQuickLinks(language);

  useEffect(() => {
    if (isOpen) messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [isOpen, messages]);

  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
  }, [isOpen]);

  const handleLanguageChange = (event) => {
    const selectedLanguage = event.target.value;
    setLanguage(selectedLanguage);
    setMessages((current) => {
      const updatedMessages = current.map((message, index) => (
        index === 0 && message.role === 'assistant'
          ? { ...message, text: getGuideCopy(selectedLanguage).welcome }
          : message
      ));
      return [
        ...updatedMessages,
        {
          id: nextMessageId.current++,
          role: 'assistant',
          text: getGuideCopy(selectedLanguage).languageChanged
        }
      ];
    });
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
      reply = await getGuideReplyWithLocalFallback(
        question,
        language,
        () => getCollegeDostReply(question, language)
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
    const className = 'inline-flex max-w-full items-center rounded-full border border-teal-200 bg-white px-3 py-1.5 text-xs font-semibold text-teal-800 transition hover:border-teal-400 hover:bg-teal-50 focus:outline-none focus:ring-2 focus:ring-teal-500 dark:border-teal-800 dark:bg-slate-900 dark:text-teal-200 dark:hover:bg-slate-800';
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
          {link.label}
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
        {link.label}
      </Link>
    );
  };

  return (
    <div className="college-dost-widget" lang={language} dir={direction}>
      {isOpen && (
        <section
          aria-labelledby="college-dost-title"
          aria-modal="false"
          className="fixed bottom-20 right-3 z-40 flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900 sm:right-5"
          role="dialog"
          style={{
            width: 'min(24rem, calc(100vw - 3rem))',
            height: 'min(42rem, calc(100dvh - 7rem))',
            bottom: 'calc(env(safe-area-inset-bottom) + 5.25rem)'
          }}
        >
          <header className="flex items-center justify-between gap-3 bg-emerald-950 px-4 py-3 text-white">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-400 text-emerald-950">
                <Bot size={20} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 id="college-dost-title" className="truncate text-sm font-bold">College Dost AI</h2>
                <p className="text-[11px] text-teal-100">{copy.quickLinks}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <label className="sr-only" htmlFor="college-dost-language">{copy.language}</label>
              <select
                id="college-dost-language"
                aria-label={copy.language}
                className="max-w-[6.5rem] rounded-lg border border-white/30 bg-emerald-900 px-2 py-1.5 text-xs text-white outline-none focus:ring-2 focus:ring-teal-300"
                onChange={handleLanguageChange}
                value={language}
              >
                {GUIDE_LANGUAGES.map((item) => (
                  <option key={item.code} value={item.code}>{item.label}</option>
                ))}
              </select>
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

          <div
            aria-live="polite"
            className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-slate-50 p-3 dark:bg-slate-950"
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
                      : 'rounded-bl-md border border-slate-200 bg-white text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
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

            <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
              <p className="mb-2 text-xs font-bold text-slate-700 dark:text-slate-200">{copy.quickLinks}</p>
              <div className="flex flex-wrap gap-1.5">
                {quickLinks.map(renderLink)}
              </div>
            </div>
            <div ref={messagesEndRef} />
          </div>

          <form
            className="border-t border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900"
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

      <button
        aria-expanded={isOpen}
        aria-label={isOpen ? copy.close : copy.open}
        className="fixed bottom-4 right-4 z-40 flex h-14 items-center gap-2 rounded-full bg-teal-700 px-4 text-sm font-bold text-white shadow-xl transition hover:-translate-y-0.5 hover:bg-teal-800 focus:outline-none focus:ring-4 focus:ring-teal-500/30 sm:bottom-5 sm:right-5"
        onClick={() => setIsOpen((current) => !current)}
        type="button"
      >
        {isOpen ? <X size={20} aria-hidden="true" /> : <MessageCircle size={20} aria-hidden="true" />}
        <span>College Dost AI</span>
      </button>
    </div>
  );
}
