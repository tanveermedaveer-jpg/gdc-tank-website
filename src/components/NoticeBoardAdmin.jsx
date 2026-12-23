import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bell,
  Check,
  FileText,
  Globe,
  Mail,
  MapPin,
  Megaphone,
  Phone,
  Save
} from 'lucide-react';
import { adminRequest, subscribeHomeContent } from '../lib/adminApi';
import MeritListMention from './MeritListMention';
import {
  DEFAULT_NOTICE_BOARD_CONTENT,
  normalizeNoticeBoardContent
} from '../lib/siteContentDefaults';
import logoImg from '../assets/logo.jpg';
import '../pages/Home.css';

const fieldClass = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white';
const labelClass = 'mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-300';

function TextField({ label, value, onChange, type = 'text', placeholder }) {
  return (
    <label className="block">
      <span className={labelClass}>{label}</span>
      <input
        className={fieldClass}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
      />
    </label>
  );
}

function TextAreaField({ label, value, onChange, rows = 4, hint }) {
  return (
    <label className="block">
      <span className={labelClass}>{label}</span>
      <textarea className={`${fieldClass} resize-y leading-relaxed`} rows={rows} value={value} onChange={(event) => onChange(event.target.value)} />
      {hint && <span className="mt-1 block text-[11px] text-slate-500 dark:text-slate-400">{hint}</span>}
    </label>
  );
}

export default function NoticeBoardAdmin({ showToast }) {
  const [draft, setDraft] = useState(DEFAULT_NOTICE_BOARD_CONTENT);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => subscribeHomeContent((content) => {
    setDraft(normalizeNoticeBoardContent(content.noticeBoard, content.tickerAnnouncements));
  }, (subscriptionError) => {
    console.error('Unable to subscribe to notice board content:', subscriptionError);
    setError('Notice board content could not be loaded.');
  }), []);

  const update = (key, value) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setError('');
  };

  const updateLines = (key, value) => {
    update(key, value.split('\n').map((line) => line.trim()).filter(Boolean));
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setError('');
    if (!draft.title.trim() || !draft.summary.trim()) {
      setError('Enter a notice title and summary before publishing.');
      return;
    }
    if (draft.tickerAnnouncements.length === 0) {
      setError('Add at least one announcement for the scrolling ticker.');
      return;
    }

    setIsSaving(true);
    try {
      const noticeBoard = normalizeNoticeBoardContent({
        ...draft,
        tickerAnnouncements: draft.tickerAnnouncements.map((line) => line.trim()).filter(Boolean),
        guidelines: draft.guidelines.map((line) => line.trim()).filter(Boolean),
        instructions: draft.instructions.map((line) => line.trim()).filter(Boolean)
      });
      await adminRequest('admin.homeContent.save', {
        homeContent: {
          tickerAnnouncements: noticeBoard.tickerAnnouncements,
          noticeBoard
        }
      });
      window.dispatchEvent(new Event('casdct_local_storage_updated'));
      setDraft(noticeBoard);
      showToast('Notice board published in this browser profile.', 'success');
    } catch (saveError) {
      console.error('Unable to publish notice board content:', saveError);
      setError(saveError.message || 'Notice board could not be saved.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="w-full min-w-0 space-y-5 pb-8">
      <div className="rounded-2xl border border-teal-900/10 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[.16em] text-teal-700 dark:text-teal-400">Entry Notice Board</p>
            <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">Notice Board &amp; Ticker</h2>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Edit the entry screen and ticker together. Changes are saved to this browser profile and appear in this profile’s public preview.
            </p>
          </div>
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            Browser-local publishing
          </span>
        </div>
      </div>

      <form id="notice-board-publish-form" onSubmit={handleSave} className="grid min-w-0 items-start gap-5 xl:grid-cols-2">
        <section className="min-w-0 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
            <h3 className="font-bold text-slate-900 dark:text-white">Published content</h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Each line in ticker, checklist, and Urdu instructions becomes one item.</p>
          </div>

          <TextAreaField
            label="Top scrolling announcements"
            rows={3}
            value={draft.tickerAnnouncements.join('\n')}
            onChange={(value) => updateLines('tickerAnnouncements', value)}
            hint="One ticker message per line."
          />
          <TextField label="Urgent badge" value={draft.urgentLabel} onChange={(value) => update('urgentLabel', value)} />
          <TextField label="Notice title" value={draft.title} onChange={(value) => update('title', value)} />
          <TextAreaField label="Summary" rows={3} value={draft.summary} onChange={(value) => update('summary', value)} />
          <TextAreaField label="Important guidelines" rows={5} value={draft.guidelines.join('\n')} onChange={(value) => updateLines('guidelines', value)} />

          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Helpdesk phone" value={draft.helpdeskPhone} onChange={(value) => update('helpdeskPhone', value)} />
            <TextField label="Helpdesk email" type="email" value={draft.helpdeskEmail} onChange={(value) => update('helpdeskEmail', value)} />
            <TextField label="Website" value={draft.website} onChange={(value) => update('website', value)} />
            <TextField label="Campus location" value={draft.campus} onChange={(value) => update('campus', value)} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Apply button label" value={draft.applyButtonLabel} onChange={(value) => update('applyButtonLabel', value)} />
            <TextField label="Home button label" value={draft.homeButtonLabel} onChange={(value) => update('homeButtonLabel', value)} />
          </div>

          <TextAreaField label="Urdu instructions" rows={6} value={draft.instructions.join('\n')} onChange={(value) => updateLines('instructions', value)} />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Last date (Urdu)" value={draft.deadlineUrdu} onChange={(value) => update('deadlineUrdu', value)} />
            <TextField label="Last date (English)" value={draft.deadlineEnglish} onChange={(value) => update('deadlineEnglish', value)} />
          </div>

          {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">{error}</p>}

          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-teal-800 disabled:cursor-wait disabled:opacity-60"
          >
            <Save size={16} />
            {isSaving ? 'Saving…' : 'Save & Publish Notice Board'}
          </button>
        </section>

        <section className="min-w-0 space-y-3">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white">Live preview</h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Preview updates as you edit; saving publishes it to this browser profile.</p>
          </div>
          <div className="admin-notice-preview overflow-hidden rounded-xl border border-slate-200 shadow-sm dark:border-slate-700">
            <div className="portal-ticker">
              <div className="portal-ticker-label">Announcements</div>
              <div className="portal-ticker-window">
                <div className="portal-ticker-track">
                  <span><MeritListMention text={draft.tickerAnnouncements.join('  •  ')} inverted /></span>
                  <span aria-hidden="true"><MeritListMention text={draft.tickerAnnouncements.join('  •  ')} linkTabIndex={-1} inverted /></span>
                </div>
              </div>
            </div>
            <header className="portal-entry-header">
              <div className="portal-entry-header-inner">
                <div className="portal-entry-brand">
                  <img src={logoImg} alt="" />
                  <span><strong>Captain Ashfaq Shaheed</strong><small>DEGREE COLLEGE, TANK</small></span>
                </div>
                <div className="portal-entry-actions">
                  <span className="portal-button portal-button-primary">Apply Now</span>
                  <span className="portal-button portal-button-skip">Skip to Home Page <span aria-hidden="true">×</span></span>
                </div>
              </div>
            </header>
            <div className="portal-sub-banner">
              <div className="portal-sub-banner-inner"><Megaphone size={15} /><p><strong>INITIAL PORTAL NOTICE:</strong> IMPORTANT ADMISSION &amp; EXAMINATION ANNOUNCEMENT FOR APPLICANTS</p></div>
            </div>
            <div className="portal-stage">
              <div className="portal-stage-backdrop" aria-hidden="true" />
              <div className="portal-cards" style={{ gridTemplateColumns: 'minmax(0, 1fr)' }}>
                <article className="portal-card portal-main-card">
                  <header className="portal-card-heading">
                    <div className="portal-heading-title"><Bell size={16} /><h1>Official Announcement &amp; Notice Board <span lang="ur">| اہم اطلاع</span></h1></div>
                    <span className="portal-live"><i /> Live Notice</span>
                  </header>
                  <div className="portal-card-content">
                    <span className="portal-urgent"><MeritListMention text={draft.urgentLabel} /></span>
                    <h2><MeritListMention text={draft.title || 'Notice title preview'} /></h2>
                    <p className="portal-intro"><MeritListMention text={draft.summary || 'Notice summary preview'} /></p>
                    <h3 className="portal-guidelines-title">Important Guidelines:</h3>
                    <ul className="portal-guidelines">
                      {draft.guidelines.map((line, index) => <li key={`${index}-${line}`}><Check size={14} /><span><MeritListMention text={line} /></span></li>)}
                    </ul>
                    <div className="portal-contact-bar">
                      <span><Phone size={13} /><span>{draft.helpdeskPhone}</span></span>
                      <span><Mail size={13} /><span>{draft.helpdeskEmail}</span></span>
                      <span><Globe size={13} /><span>{draft.website}</span></span>
                      <span><MapPin size={13} /><span>{draft.campus}</span></span>
                    </div>
                    <div className="portal-card-actions">
                      <span className="portal-button portal-button-primary">{draft.applyButtonLabel}<ArrowRight size={14} /></span>
                      <span className="portal-button portal-button-outline">{draft.homeButtonLabel}</span>
                    </div>
                  </div>
                </article>
                <article className="portal-card portal-instructions-card">
                  <header className="portal-card-heading">
                    <div className="portal-heading-title"><FileText size={16} /><h2>Instructions For Admission <span lang="ur">/ ضروری ہدایات</span></h2></div>
                  </header>
                  <div className="portal-instructions-content" dir="rtl" lang="ur">
                    <h3>ضروری ہدایات</h3>
                    <ol>
                      {draft.instructions.map((line, index) => <li key={`${index}-${line}`}><span className="portal-instruction-number">{index + 1}</span><span><MeritListMention text={line} /></span></li>)}
                    </ol>
                    <div className="portal-deadline"><span><MeritListMention text={draft.deadlineUrdu} /></span><span dir="ltr" lang="en"><MeritListMention text={draft.deadlineEnglish} /></span></div>
                  </div>
                </article>
              </div>
            </div>
          </div>
        </section>
      </form>
    </div>
  );
}
