import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { subscribeHomeContent } from '../lib/adminApi';
import { DEFAULT_NOTICE_BOARD_CONTENT } from '../lib/siteContentDefaults';
import MeritListMention from './MeritListMention';

export default function NewsTicker() {
  const [announcements, setAnnouncements] = useState(DEFAULT_NOTICE_BOARD_CONTENT.tickerAnnouncements);
  const [reverse, setReverse] = useState(false);

  useEffect(() => subscribeHomeContent((content) => {
    if (Array.isArray(content.tickerAnnouncements)) {
      setAnnouncements(content.tickerAnnouncements);
    }
  }, (error) => console.error('Unable to subscribe to shared ticker announcements:', error)), []);

  const tickerText = announcements.join('  •  ');

  return (
    <div className="portal-ticker">
      <div className="portal-ticker-label">Announcements</div>
      <div className="portal-ticker-window" aria-label="College announcements">
        <div className={`portal-ticker-track${reverse ? ' portal-ticker-reverse' : ''}`}>
          <span><MeritListMention text={tickerText} inverted /></span>
          <span aria-hidden="true"><MeritListMention text={tickerText} linkTabIndex={-1} inverted /></span>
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
