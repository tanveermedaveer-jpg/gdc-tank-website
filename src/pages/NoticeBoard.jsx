import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  Check,
  FileText,
  Globe,
  Mail,
  MapPin,
  Megaphone,
  Phone
} from 'lucide-react';
import { subscribeHomeContent } from '../lib/adminApi';
import { markNoticeDismissed } from '../lib/noticeModalSession';
import MeritListMention from '../components/MeritListMention';
import {
  DEFAULT_NOTICE_BOARD_CONTENT,
  normalizeNoticeBoardContent
} from '../lib/siteContentDefaults';
import logoImg from '../assets/logo.jpg';
import './Home.css';

export default function NoticeBoard() {
  const [noticeBoard, setNoticeBoard] = useState(DEFAULT_NOTICE_BOARD_CONTENT);

  useEffect(() => {
    window.scrollTo(0, 0);
    return subscribeHomeContent((content) => {
      setNoticeBoard(normalizeNoticeBoardContent(content.noticeBoard, content.tickerAnnouncements));
    });
  }, []);

  return (
    <div className="portal-home">
      <header className="portal-entry-header">
        <div className="portal-entry-header-inner">
          <Link to="/home" onClick={markNoticeDismissed} className="portal-entry-brand">
            <img src={logoImg} alt="College crest" />
            <span>
              <strong>Captain Ashfaq Shaheed</strong>
              <small>DEGREE COLLEGE, TANK</small>
            </span>
          </Link>
          <div className="portal-entry-actions">
            <Link to="/apply" className="portal-button portal-button-primary">Apply Now</Link>
            <Link to="/home" onClick={markNoticeDismissed} className="portal-button portal-button-skip">
              Skip to Home Page <span aria-hidden="true">×</span>
            </Link>
          </div>
        </div>
      </header>

      <section className="portal-sub-banner" aria-label="Portal notice">
        <div className="portal-sub-banner-inner">
          <Megaphone aria-hidden="true" size={17} />
          <p><strong>INITIAL PORTAL NOTICE:</strong> IMPORTANT ADMISSION &amp; EXAMINATION ANNOUNCEMENT FOR APPLICANTS</p>
        </div>
      </section>

      <section className="portal-stage" id="portal-notice">
        <div className="portal-stage-backdrop" aria-hidden="true" />
        <div className="portal-cards">
          <article className="portal-card portal-main-card">
            <header className="portal-card-heading">
              <div className="portal-heading-title">
                <Bell size={17} aria-hidden="true" />
                <h1>Official Announcement &amp; Notice Board <span lang="ur">| اہم اطلاع</span></h1>
              </div>
              <span className="portal-live"><i /> Live Notice</span>
            </header>

            <div className="portal-card-content">
              <span className="portal-urgent"><MeritListMention text={noticeBoard.urgentLabel} /></span>
              <h2><MeritListMention text={noticeBoard.title} /></h2>
              <p className="portal-intro"><MeritListMention text={noticeBoard.summary} /></p>

              <h3 className="portal-guidelines-title">Important Guidelines:</h3>
              <ul className="portal-guidelines">
                {noticeBoard.guidelines.map((item, index) => (
                  <li key={`${index}-${item}`}><Check aria-hidden="true" size={15} /><span><MeritListMention text={item} /></span></li>
                ))}
              </ul>

              <div className="portal-contact-bar">
                <a href={`tel:${noticeBoard.helpdeskPhone.replace(/[^\d+]/g, '')}`}><Phone size={14} /> <span>Helpdesk &amp; Inquiries: <b>{noticeBoard.helpdeskPhone}</b></span></a>
                <a href={`mailto:${noticeBoard.helpdeskEmail}`}><Mail size={14} /> <span>{noticeBoard.helpdeskEmail}</span></a>
                <a href={`https://${noticeBoard.website.replace(/^https?:\/\//, '')}`} target="_blank" rel="noreferrer"><Globe size={14} /> <span>{noticeBoard.website}</span></a>
                <span><MapPin size={14} /> <span>{noticeBoard.campus}</span></span>
              </div>

              <div className="portal-card-actions">
                <Link to="/apply" className="portal-button portal-button-primary">
                  {noticeBoard.applyButtonLabel} <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <Link to="/home" onClick={markNoticeDismissed} className="portal-button portal-button-outline">{noticeBoard.homeButtonLabel}</Link>
              </div>
            </div>
          </article>

          <article className="portal-card portal-instructions-card">
            <header className="portal-card-heading">
              <div className="portal-heading-title">
                <FileText size={17} aria-hidden="true" />
                <h2>Instructions For Admission <span lang="ur">/ ضروری ہدایات</span></h2>
              </div>
            </header>
            <div className="portal-instructions-content" dir="rtl" lang="ur">
              <h3>ضروری ہدایات</h3>
              <ol>
                {noticeBoard.instructions.map((item, index) => (
                  <li key={`${index}-${item}`}><span className="portal-instruction-number">{index + 1}</span><span>{item}</span></li>
                ))}
              </ol>
              <div className="portal-deadline">
                <span><MeritListMention text={noticeBoard.deadlineUrdu} /></span>
                <span lang="en" dir="ltr"><MeritListMention text={noticeBoard.deadlineEnglish} /></span>
              </div>
            </div>
          </article>
        </div>
      </section>
    </div>
  );
}
