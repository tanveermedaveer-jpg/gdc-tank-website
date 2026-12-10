import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { subscribeHomeContent } from '../lib/adminApi';

const defaultAnnouncements = [
  'Admissions are open for BS 4-Year Degree Programs Session 2026-2027.',
  'College sports week will start from next Monday.',
  'Apply Online before deadline.'
];

export default function NewsTicker() {
  const [announcements, setAnnouncements] = useState(defaultAnnouncements);
  const [reverse, setReverse] = useState(false);

  useEffect(() => subscribeHomeContent((content) => {
    if (Array.isArray(content.tickerAnnouncements) && content.tickerAnnouncements.length > 0) {
      setAnnouncements(content.tickerAnnouncements);
    }
  }, (error) => console.error('Unable to subscribe to shared ticker announcements:', error)), []);

  const tickerText = announcements.join('  •  ');

  return (
    <div className="portal-ticker">
      <div className="portal-ticker-label">Announcements</div>
      <div className="portal-ticker-window" aria-label="College announcements">
        <div className={`portal-ticker-track${reverse ? ' portal-ticker-reverse' : ''}`}>
          <span>{tickerText}</span>
          <span aria-hidden="true">{tickerText}</span>
        </div>
      </div>
      <div className="portal-ticker-controls">
        <button type="button" aria-label="Scroll announcements left" onClick={() => setReverse(false)}>
          <ChevronLeft size={14} />
        </button>
        <button type="button" aria-label="Scroll announcements right" onClick={() => setReverse(true)}>
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}
