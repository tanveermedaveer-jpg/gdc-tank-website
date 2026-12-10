import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  Check,
  FileText,
  Globe,
  MapPin,
  Megaphone,
  Phone
} from 'lucide-react';
import { COLLEGE_PHONE, resolveCollegePhone } from '../lib/contactDetails';
import { subscribeLocalData } from '../lib/adminApi';
import { markNoticeDismissed } from '../lib/noticeModalSession';
import logoImg from '../assets/logo.jpg';
import './Home.css';

const guidelines = [
  'Students must collect their official roll number slips from their respective departments.',
  'Entry to the examination hall requires a valid college ID and roll number slip.',
  'Mobile phones and digital gadgets are strictly prohibited inside the examination centre.',
  'Online admission applications must be completed and submitted before the deadline.'
];

const admissionInstructions = [
  'آن لائن داخلہ فارم پُر کرنے سے پہلے تمام معلومات غور سے پڑھیں۔',
  'نام اور دیگر کوائف میٹرک سرٹیفکیٹ کے مطابق درج کریں۔',
  'درست فون نمبر اور ای میل ایڈریس فراہم کرنا ضروری ہے۔',
  'درخواست کے ساتھ مطلوبہ دستاویزات کی واضح نقول جمع کریں۔',
  'درخواست مکمل کرنے کے بعد معلومات کی تصدیق کرکے مقررہ تاریخ سے پہلے جمع کریں۔'
];

export default function NoticeBoard() {
  const [admissionPhone, setAdmissionPhone] = useState(COLLEGE_PHONE);

  useEffect(() => {
    window.scrollTo(0, 0);
    return subscribeLocalData('settings', (settings) => {
      setAdmissionPhone(resolveCollegePhone(settings.phone));
    }, (error) => console.error('Unable to load local college contact details:', error));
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
              <span className="portal-urgent">Urgent notice for applicants &amp; students</span>
              <h2>Annual Examination Date Sheet &amp; Guidelines &amp; BS Admission 2026-2027</h2>
              <p className="portal-intro">
                The College Examination Section and Admission Directorate have officially announced the date sheet,
                roll number slip distribution, and online BS admission schedule for Session 2026-2027.
              </p>

              <h3 className="portal-guidelines-title">Important Guidelines:</h3>
              <ul className="portal-guidelines">
                {guidelines.map((item) => (
                  <li key={item}><Check aria-hidden="true" size={15} /><span>{item}</span></li>
                ))}
              </ul>

              <div className="portal-contact-bar">
                <a href={`tel:${admissionPhone.replace(/[^\d+]/g, '')}`}><Phone size={14} /> <span>Helpdesk &amp; Inquiries: <b>{admissionPhone}</b></span></a>
                <a href="https://gdc.tank.pk" target="_blank" rel="noreferrer"><Globe size={14} /> <span>gdc.tank.pk</span></a>
                <span><MapPin size={14} /> <span>College Campus, Tank</span></span>
              </div>

              <div className="portal-card-actions">
                <Link to="/apply" className="portal-button portal-button-primary">
                  Apply Online Now <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <Link to="/home" onClick={markNoticeDismissed} className="portal-button portal-button-outline">Continue to Home Page</Link>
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
                {admissionInstructions.map((item, index) => (
                  <li key={item}><span className="portal-instruction-number">{index + 1}</span><span>{item}</span></li>
                ))}
              </ol>
              <div className="portal-deadline">
                <span>داخلہ کی آخری تاریخ: جولائی 2026</span>
                <span lang="en" dir="ltr">Last Date to Apply: July 2026</span>
              </div>
            </div>
          </article>
        </div>
      </section>
    </div>
  );
}
