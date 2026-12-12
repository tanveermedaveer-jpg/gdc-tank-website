export const DEFAULT_NOTICE_BOARD_CONTENT = {
  tickerAnnouncements: [
    'Admissions are open for BS 4-Year Degree Programs Session 2026-2027.',
    'College sports week will start from next Monday.',
    'Apply Online before deadline.'
  ],
  urgentLabel: 'Urgent notice for applicants & students',
  title: 'Annual Examination Date Sheet & Guidelines & BS Admission 2026-2027',
  summary: 'The College Examination Section and Admission Directorate have officially announced the date sheet, roll number slip distribution, and online BS admission schedule for Session 2026-2027.',
  guidelines: [
    'Students must collect their official roll number slips from their respective departments.',
    'Entry to the examination hall requires a valid college ID and roll number slip.',
    'Mobile phones and digital gadgets are strictly prohibited inside the examination centre.',
    'Online admission applications must be completed and submitted before the deadline.'
  ],
  helpdeskPhone: '+92 306 5927447',
  helpdeskEmail: 'admissions@casdct.edu.pk',
  website: 'gdc.tank.pk',
  campus: 'College Campus, Tank',
  applyButtonLabel: 'Apply Online Now',
  homeButtonLabel: 'Continue to Home Page',
  instructions: [
    'آن لائن داخلہ فارم پُر کرنے سے پہلے تمام معلومات غور سے پڑھیں۔',
    'نام اور دیگر کوائف میٹرک سرٹیفکیٹ کے مطابق درج کریں۔',
    'درست فون نمبر اور ای میل ایڈریس فراہم کرنا ضروری ہے۔',
    'درخواست کے ساتھ مطلوبہ دستاویزات کی واضح نقول جمع کریں۔',
    'درخواست مکمل کرنے کے بعد معلومات کی تصدیق کرکے مقررہ تاریخ سے پہلے جمع کریں۔'
  ],
  deadlineUrdu: 'داخلہ کی آخری تاریخ: جولائی 2026',
  deadlineEnglish: 'Last Date to Apply: July 2026'
};

export function normalizeNoticeBoardContent(value, legacyTickerAnnouncements) {
  const noticeBoard = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const tickerAnnouncements = Array.isArray(noticeBoard.tickerAnnouncements)
    ? noticeBoard.tickerAnnouncements
    : Array.isArray(legacyTickerAnnouncements) && legacyTickerAnnouncements.length > 0
      ? legacyTickerAnnouncements
      : DEFAULT_NOTICE_BOARD_CONTENT.tickerAnnouncements;

  return {
    ...DEFAULT_NOTICE_BOARD_CONTENT,
    ...noticeBoard,
    tickerAnnouncements,
    guidelines: Array.isArray(noticeBoard.guidelines)
      ? noticeBoard.guidelines
      : DEFAULT_NOTICE_BOARD_CONTENT.guidelines,
    instructions: Array.isArray(noticeBoard.instructions)
      ? noticeBoard.instructions
      : DEFAULT_NOTICE_BOARD_CONTENT.instructions
  };
}

export const DEFAULT_HOME_CONTENT = {
  heroTitle: 'Government Captain Ashfaq Shaheed Degree College Tank',
  heroDesc: 'A premier educational institution in Khyber Pakhtunkhwa, dedicated to academic excellence, character building, and career guidance.',
  stats: [
    { value: '1,200+', label: 'Active Students' },
    { value: '45+', label: 'Qualified Lecturers' },
    { value: '10+', label: 'BS & Inter Programs' },
    { value: '100%', label: 'Dedicated Support' }
  ],
  notices: [],
  tickerAnnouncements: DEFAULT_NOTICE_BOARD_CONTENT.tickerAnnouncements,
  noticeBoard: DEFAULT_NOTICE_BOARD_CONTENT
};
