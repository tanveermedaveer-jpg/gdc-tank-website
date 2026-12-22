import { COLLEGE_ADDRESS, COLLEGE_ADDRESS_URDU, COLLEGE_PHONE } from '../lib/contactDetails.js';
import { redactSensitiveText } from '../lib/collegeDostRbac.js';

export const COLLEGE_KNOWLEDGE_SCHEMA_VERSION = 5;
export const COLLEGE_KNOWLEDGE_STORAGE_KEY = 'casdct_college_dost_kb_v5';
export const LEGACY_KNOWLEDGE_STORAGE_KEYS = [
  'casdct_college_dost_kb_v4',
  'casdct_college_dost_kb_v3',
  'casdct_college_dost_kb_v2',
  'casdct_college_dost_kb_v1',
  'college_dost_knowledge'
];

export const VERIFIED_PORTAL_ROUTES = [
  { path: '/', label: 'Notice Board / Entry' },
  { path: '/home', label: 'Home' },
  { path: '/about/history', label: 'History & Background' },
  { path: '/about/vision', label: 'Vision & Mission' },
  { path: '/academics', label: 'Academics Overview' },
  { path: '/academics/pre-medical', label: 'F.Sc Pre-Medical' },
  { path: '/academics/pre-engineering', label: 'F.Sc Pre-Engineering' },
  { path: '/academics/ics', label: 'ICS (Computer Science)' },
  { path: '/academics/fa', label: 'F.A (Arts & Humanities)' },
  { path: '/academics/bs-programs', label: 'BS 4-Year Programs' },
  { path: '/admission', label: 'Admissions' },
  { path: '/merit-list', label: 'Published Merit Lists' },
  { path: '/apply', label: 'Online Admission Application' },
  { path: '/payment-gateway', label: 'Payment & Fee Verification Gateway' },
  { path: '/departments', label: 'Departments' },
  { path: '/examination', label: 'Examinations & Circulars' },
  { path: '/faculty', label: 'Faculty' },
  { path: '/facilities', label: 'Campus Facilities & Central Library' },
  { path: '/gallery', label: 'Campus Photo Gallery' },
  { path: '/contact', label: 'Contact Us' },
  { path: '/all-announcements', label: 'All Announcements & Notice Board' }
];

export const UPLOAD_POLICIES = {
  gallery: {
    route: '/gallery',
    allowedFormats: ['JPEG', 'PNG', 'WebP', 'GIF', 'AVIF', 'MP4', 'MOV', 'WebM', 'M4V', 'OGG', 'AVI'],
    maxSizeMB: 5,
    moderationRequired: true
  },
  paymentReceipt: {
    route: '/payment-gateway',
    allowedFormats: ['JPEG', 'PNG', 'WebP', 'GIF', 'AVIF'],
    maxSizeMB: 5,
    moderationRequired: true
  },
  examinationCircular: {
    route: '/admin',
    allowedFormats: ['PDF'],
    maxSizeMB: 10,
    staffOnly: true
  },
  onlineAdmissionForm: {
    route: '/apply',
    publicFileUploadSupported: false,
    note: 'The 5-step /apply form collects application details only; physical document copies are submitted at the Admission Board.'
  }
};

export const REQUIRED_KNOWLEDGE_CATEGORIES = [
  'notices',
  'programs_fsc',
  'programs_bs',
  'admissions',
  'payment_merit',
  'examinations',
  'faculty',
  'library_facilities',
  'scholarships_career_qec',
  'gallery_uploads',
  'contact',
  'downloads'
];

export const DEFAULT_APPROVED_KNOWLEDGE = [
  {
    id: 'kb-home-notices',
    category: 'notices',
    languages: {
      en: {
        title: 'Official Announcements & Notice Board',
        summary: 'View latest official college announcements, admission schedules, and scholarship notices.',
        details:
          'Official notices and announcements for Government Captain Ashfaq Shaheed Degree College, Tank are published on the Home page and the full Notice Board (/all-announcements). Always check notice dates with full year confirmation from the college office if a date appears without a year.'
      },
      ur: {
        title: 'سرکاری اعلانات اور نوٹس بورڈ',
        summary: 'کالج کے تازہ ترین سرکاری اعلانات، داخلہ شیڈول اور اسکالرشپ نوٹس دیکھیں۔',
        details:
          'گورنمنٹ کیپٹن اشفاق شہید ڈگری کالج ٹانک کے سرکاری اعلانات ہوم پیج (/) اور مکمل نوٹس بورڈ (/all-announcements) پر شائع کیے جاتے ہیں۔ اگر کسی پرانے اعلان پر سال درج نہ ہو تو کالج دفتر سے تصدیق ضرور کریں۔'
      },
      ps: {
        title: 'رسمي اعلانونه او خبرتیاوې',
        summary: 'د کالج تازه رسمي اعلانونه، د داخلې مهالویش او د بورسونو خبرتیاوې وګورئ.',
        details:
          'د ګورنمنټ کیپټن اشفاق شهید ډګري کالج ټانک رسمي اعلانونه په کور پاڼه (/) او د اعلانونو برخه (/all-announcements) کې خپرېږي.'
      }
    },
    source: {
      label: 'College Portal Notice Board',
      documentRef: 'src/pages/Home.jsx & src/pages/AllAnnouncements.jsx',
      verifiedBy: 'Prof. Shabir Ahmad',
      verifiedAt: '2026-08-24T09:00:00Z'
    },
    relatedRoutes: ['/', '/all-announcements'],
    downloads: [],
    effectiveDate: '2026-08-01',
    expiryDate: '2027-07-31',
    status: 'approved',
    approval: {
      approvedBy: 'Prof. Shabir Ahmad',
      approverRole: 'principal_admin',
      approvedAt: '2026-08-24T09:00:00Z',
      reviewNote: 'Verified baseline portal notice board routes.'
    }
  },
  {
    id: 'kb-fsc-programs',
    category: 'programs_fsc',
    languages: {
      en: {
        title: 'Intermediate (HSSC / F.Sc, ICS, F.A) Programs',
        summary: 'F.Sc Pre-Medical, F.Sc Pre-Engineering, ICS (Computer Science), and F.A (Arts & Humanities) affiliated with BISE D.I. Khan.',
        details:
          'The college offers 2-year Intermediate programs under BISE Dera Ismail Khan rules: F.Sc Pre-Medical (/academics/pre-medical), F.Sc Pre-Engineering (/academics/pre-engineering), ICS Computer Science (/academics/ics), and F.A Arts & Humanities (/academics/fa).'
      },
      ur: {
        title: 'انٹرمیڈیٹ (F.Sc، ICS، F.A) پروگرامز',
        summary: 'بورڈ آف انٹرمیڈیٹ اینڈ سیکنڈری ایجوکیشن ڈی آئی خان سے الحاق شدہ F.Sc پری میڈیکل، پری انجینئرنگ، ICS اور F.A پروگرامز۔',
        details:
          'کالج میں BISE ڈی آئی خان کے تحت دو سالہ انٹرمیڈیٹ پروگرامز پیش کیے جاتے ہیں: F.Sc پری میڈیکل (/academics/pre-medical)، F.Sc پری انجینئرنگ (/academics/pre-engineering)، ICS کمپیوٹر سائنس (/academics/ics)، اور F.A آرٹس و ہیومینٹیز (/academics/fa)۔'
      },
      ps: {
        title: 'انټرمېډیټ (F.Sc، ICS، F.A) پروګرامونه',
        summary: 'د BISE ډي آيي خان لاندې F.Sc پري میډیکل، پري انجینیرنګ، ICS او F.A پروګرامونه.',
        details:
          'کالج د دوه کلن انټرمېډیټ پروګرامونه وړاندې کوي: پري میډیکل (/academics/pre-medical)، پري انجینیرنګ (/academics/pre-engineering)، ICS (/academics/ics) او F.A (/academics/fa).'
      }
    },
    source: {
      label: 'Academics & Home Program Catalog',
      documentRef: 'src/pages/Academics/ProgramDetail.jsx',
      verifiedBy: 'Prof. Shabir Ahmad',
      verifiedAt: '2026-08-24T09:00:00Z'
    },
    relatedRoutes: [
      '/academics',
      '/academics/pre-medical',
      '/academics/pre-engineering',
      '/academics/ics',
      '/academics/fa'
    ],
    downloads: [],
    effectiveDate: '2026-08-01',
    expiryDate: '2027-07-31',
    status: 'approved',
    approval: {
      approvedBy: 'Prof. Shabir Ahmad',
      approverRole: 'principal_admin',
      approvedAt: '2026-08-24T09:00:00Z',
      reviewNote: 'Verified intermediate streams and routes.'
    }
  },
  {
    id: 'kb-bs-programs',
    category: 'programs_bs',
    languages: {
      en: {
        title: 'BS 4-Year Degree Programs (8 Semesters)',
        summary: 'HEC-aligned BS Computer Science, BS Chemistry, BS Physics, BS English, and BS Political Science affiliated with Gomal University.',
        details:
          'BS 4-Year (8 Semesters) programs run under Gomal University D.I. Khan semester regulations: BS Computer Science, BS Chemistry, BS Physics, BS English, and BS Political Science. Full eligibility criteria and program details are listed on /academics/bs-programs.'
      },
      ur: {
        title: 'بی ایس 4 سالہ ڈگری پروگرامز (8 سمسٹر)',
        summary: 'گومل یونیورسٹی سے الحاق شدہ اور HEC سے ہم آہنگ BS کمپیوٹر سائنس، کیمسٹری، فزکس، انگلش اور پولیٹیکل سائنس۔',
        details:
          'کالج میں گومل یونیورسٹی ڈی آئی خان کے سمسٹر سسٹم کے تحت 4 سالہ BS پروگرامز پیش کیے جاتے ہیں: BS کمپیوٹر سائنس، کیمسٹری، فزکس، انگریزی اور سیاسیات۔ اہلیت اور تفصیلات /academics/bs-programs پر موجود ہیں۔'
      },
      ps: {
        title: 'د بي اېس (BS) څلور کلن ډګري پروګرامونه',
        summary: 'د ګومل پوهنتون سره تړلي BS کمپیوټر ساینس، کیمیا، فزیک، انګلیسي او سیاسي علوم.',
        details:
          'څلور کلن (8 سمسټر) BS پروګرامونه د ګومل پوهنتون د اصولو له مخې چلېږي. بشپړ معلومات په /academics/bs-programs کې وګورئ.'
      }
    },
    source: {
      label: 'BS Programs Catalog',
      documentRef: 'src/pages/BSPrograms.jsx',
      verifiedBy: 'Prof. Shabir Ahmad',
      verifiedAt: '2026-08-24T09:00:00Z'
    },
    relatedRoutes: ['/academics/bs-programs', '/departments'],
    downloads: [],
    effectiveDate: '2026-08-01',
    expiryDate: '2027-07-31',
    status: 'approved',
    approval: {
      approvedBy: 'Prof. Shabir Ahmad',
      approverRole: 'principal_admin',
      approvedAt: '2026-08-24T09:00:00Z',
      reviewNote: 'Verified BS 4-year offerings and eligibility.'
    }
  },
  {
    id: 'kb-admissions-apply',
    category: 'admissions',
    languages: {
      en: {
        title: 'Admissions Process & Online Application (/apply)',
        summary: 'Check admission guidelines on /admission and submit the 5-step application on /apply; physical documents are verified at the Admission Board.',
        details:
          'Prospective F.Sc and BS students can review admission steps and required documents on /admission and complete the guided application on /apply. Note: /apply does not accept public file uploads; printed copies of Matric/Intermediate mark sheets, character certificate, KP domicile, CNIC/Form-B, and 4 passport photographs must be presented to the College Admission Board before the officially announced closing date. Exact session deadlines should always be confirmed on /all-announcements or the Admission Desk.'
      },
      ur: {
        title: 'داخلہ کا طریقہ کار اور آن لائن درخواست (/apply)',
        summary: '/admission پر داخلہ ہدایات دیکھیں اور /apply پر 5 مرحلہ وار فارم پُر کریں؛ اصل دستاویزات داخلہ بورڈ پر جمع ہوں گی۔',
        details:
          'امیدوار /admission پر شرائط دیکھ کر /apply کے ذریعے آن لائن درخواست جمع کروا سکتے ہیں۔ واضح رہے کہ /apply فارم میں عوامی فائل اپ لوڈ کا خانہ موجود نہیں؛ میٹرک/انٹرمیڈیٹ مارک شیٹ، کریکٹر سرٹیفکیٹ، ڈومیسائل، شناختی کارڈ/فارم-B اور 4 تصاویر کی تصدیق شدہ نقول کالج داخلہ بورڈ میں جمع کرانا ہوتی ہیں۔ حتمی آخری تاریخ کی تصدیق /all-announcements یا داخلہ ڈیسک سے کریں۔'
      },
      ps: {
        title: 'د داخلې پروسه او انلاین غوښتنلیک (/apply)',
        summary: 'په /admission کې لارښوونې وګورئ او په /apply کې 5 پړاوه فورمه ډکه کړئ.',
        details:
          'د /apply په فورمه کې د فایل پورته کولو برخه نشته؛ اړین اسناد لکه رزلټ کارډ، ډومیسائل، شناختي کارډ او 4 عکسونه د کالج د داخلې بورډ ته سپارل کېږي. دقیقې وروستۍ نېټې په /all-announcements کې وګورئ.'
      }
    },
    source: {
      label: 'Admissions & Guided Apply Workflow',
      documentRef: 'src/pages/Admission.jsx & src/pages/ApplyNow.jsx',
      verifiedBy: 'Prof. Shabir Ahmad',
      verifiedAt: '2026-08-24T09:00:00Z'
    },
    relatedRoutes: ['/admission', '/apply', '/contact'],
    downloads: [],
    effectiveDate: '2026-08-01',
    expiryDate: '2027-07-31',
    status: 'approved',
    approval: {
      approvedBy: 'Prof. Shabir Ahmad',
      approverRole: 'principal_admin',
      approvedAt: '2026-08-24T09:00:00Z',
      reviewNote: 'Verified admission steps without unconfirmed deadline claims.'
    }
  },
  {
    id: 'kb-payment-merit',
    category: 'payment_merit',
    languages: {
      en: {
        title: 'Fee Verification Gateway (/payment-gateway) & Live Merit List (/admission)',
        summary: 'Verify application processing fee via /payment-gateway and check published merit lists on /admission.',
        details:
          'After submitting /apply, applicants proceed to /payment-gateway to view the active official payment instructions, enter their 11-digit EasyPaisa TRX ID, and upload a payment receipt screenshot (image up to 5 MB) for administrative verification. Do not rely on guessed fee figures; check the live fee displayed on /payment-gateway or confirm with the college office. Published merit lists appear on /admission when enabled by Administration.'
      },
      ur: {
        title: 'فیس تصدیق گیٹ وے (/payment-gateway) اور لائیو میرٹ لسٹ (/admission)',
        summary: '/payment-gateway پر فیس رسید (TRX ID اور اسکرین شاٹ، زیادہ سے زیادہ 5 MB) جمع کرائیں اور /admission پر میرٹ لسٹ دیکھیں۔',
        details:
          '/apply جمع کرانے کے بعد /payment-gateway پر موجودہ سرکاری ہدایات کے مطابق EasyPaisa کا 11 ہندسوں والا TRX ID درج کریں اور رسید کا اسکرین شاٹ (زیادہ سے زیادہ 5 MB) اپ لوڈ کریں تاکہ ایڈمن تصدیق کر سکے۔ فیس کی درست رقم ہمیشہ /payment-gateway یا کالج دفتر سے دیکھیں۔ شائع شدہ میرٹ لسٹ /admission پر دیکھی جا سکتی ہے۔'
      },
      ps: {
        title: 'د فیس تصدیق (/payment-gateway) او د مېرټ لېست (/admission)',
        summary: 'په /payment-gateway کې د EasyPaisa TRX ID او رسید انځور (تر 5 MB پورې) وسپارئ او په /admission کې مېرټ لېست وګورئ.',
        details:
          'د فیس کره اندازه تل په /payment-gateway پاڼه یا د کالج له دفتر څخه تایید کړئ. خپور شوی مېرټ لېست په /admission کې ښودل کېږي.'
      }
    },
    source: {
      label: 'Payment Gateway & Merit Subscription',
      documentRef: 'src/pages/PaymentGateway.jsx & src/pages/Admission.jsx',
      verifiedBy: 'Prof. Shabir Ahmad',
      verifiedAt: '2026-08-24T09:00:00Z'
    },
    relatedRoutes: ['/payment-gateway', '/merit-list', '/admission', '/apply'],
    downloads: [],
    effectiveDate: '2026-08-01',
    expiryDate: '2027-07-31',
    status: 'approved',
    approval: {
      approvedBy: 'Prof. Shabir Ahmad',
      approverRole: 'principal_admin',
      approvedAt: '2026-08-24T09:00:00Z',
      reviewNote: 'Verified payment gateway and merit list flow.'
    }
  },
  {
    id: 'kb-examination-circulars',
    category: 'examinations',
    languages: {
      en: {
        title: 'Examination Rules, Attendance & Circular Downloads (/examination)',
        summary: 'Minimum 75% attendance required; BS grading uses 20% internal, 30% midterm, and 50% final term. Official circular PDFs are listed on /examination.',
        details:
          'Intermediate exams follow BISE D.I. Khan annual rules and BS exams follow Gomal University semester regulations (20% internal assessment, 30% midterm, 50% final term). Minimum 75% attendance is mandatory for exam eligibility, and Unfair Means (UFM) cases face strict disciplinary action. Note: There is no direct online student result lookup portal on this site; check official circulars on /examination or contact the Examination Office.'
      },
      ur: {
        title: 'امتحانی قواعد، حاضری اور سرکلرز (/examination)',
        summary: 'کم از کم 75 فیصد حاضری لازمی؛ بی ایس میں 20% انٹرنل، 30% مڈٹرم اور 50% فائنل تشخیص۔ سرکلرز /examination پر دستیاب ہیں۔',
        details:
          'انٹرمیڈیٹ امتحانات BISE ڈی آئی خان اور BS امتحانات گومل یونیورسٹی کے تحت منعقد ہوتے ہیں۔ کم از کم 75% حاضری لازمی ہے اور نقل (UFM) پر سخت کارروائی ہوتی ہے۔ واضح رہے کہ ویب سائٹ پر براہِ راست آن لائن رزلٹ پورٹل موجود نہیں؛ امتحانی سرکلرز کے لیے /examination یا کالج امتحانی دفتر سے رجوع کریں۔'
      },
      ps: {
        title: 'د ازموینو اصول، حاضري او سرکلرونه (/examination)',
        summary: 'لږ تر لږه 75% حاضري لازمي ده؛ په BS کې 20% داخلي، 30% منځمهاله او 50% وروستۍ نمرې دي.',
        details:
          'رسمي امتحاني سرکلرونه په /examination پاڼه کې خپرېږي. د مستقیم آنلاین پایلو پورټل نشته؛ د پایلو او مهالویش لپاره د ازموینو دفتر یا /examination وګورئ.'
      }
    },
    source: {
      label: 'Examination Rules & Circulars Page',
      documentRef: 'src/pages/Examination.jsx',
      verifiedBy: 'Prof. Shabir Ahmad',
      verifiedAt: '2026-08-24T09:00:00Z'
    },
    relatedRoutes: ['/examination', '/contact'],
    downloads: [
      {
        id: 'dl-exam-portal',
        label: 'Official Examination Circulars Page (/examination)',
        labelUr: 'سرکاری امتحانی سرکلرز کا صفحہ (/examination)',
        labelPs: 'د رسمي امتحاني سرکلرونو پاڼه (/examination)',
        url: '/examination',
        format: 'PORTAL_PAGE',
        maxSizeLabel: 'Admin PDF uploads up to 10 MB'
      }
    ],
    effectiveDate: '2026-08-01',
    expiryDate: '2027-07-31',
    status: 'approved',
    approval: {
      approvedBy: 'Prof. Shabir Ahmad',
      approverRole: 'principal_admin',
      approvedAt: '2026-08-24T09:00:00Z',
      reviewNote: 'Verified examination rules and circular portal reference.'
    }
  },
  {
    id: 'kb-faculty-departments',
    category: 'faculty',
    languages: {
      en: {
        title: 'Teaching Faculty & Academic Departments',
        summary: 'Browse faculty profiles on /faculty and academic departments on /departments.',
        details:
          'Qualified lecturers and Heads of Departments across Science, Computing, English, and Humanities are listed on /faculty and /departments. Contact details for departmental inquiries are also available through /contact.'
      },
      ur: {
        title: 'تدریسی عملہ اور تعلیمی شعبہ جات',
        summary: 'اساتذہ کی تفصیلات /faculty پر اور شعبہ جات کی معلومات /departments پر دستیاب ہیں۔',
        details:
          'سائنس، کمپیوٹر سائنس، انگریزی اور ہیومینٹیز کے اہل اساتذہ اور شعبہ جات کے سربراہان کی فہرست /faculty اور /departments پر دیکھی جا سکتی ہے۔'
      },
      ps: {
        title: 'استادان او علمي څانګې',
        summary: 'د استادانو لیست په /faculty او د څانګو معلومات په /departments پاڼه کې دي.',
        details:
          'د ساینس، کمپیوټر ساینس، انګلیسي او بشري علومو استادان او څانګې په /faculty او /departments کې وګورئ.'
      }
    },
    source: {
      label: 'Faculty & Departments Directory',
      documentRef: 'src/pages/Faculty.jsx & src/pages/Departments.jsx',
      verifiedBy: 'Prof. Shabir Ahmad',
      verifiedAt: '2026-08-24T09:00:00Z'
    },
    relatedRoutes: ['/faculty', '/departments'],
    downloads: [],
    effectiveDate: '2026-08-01',
    expiryDate: '2027-07-31',
    status: 'approved',
    approval: {
      approvedBy: 'Prof. Shabir Ahmad',
      approverRole: 'principal_admin',
      approvedAt: '2026-08-24T09:00:00Z',
      reviewNote: 'Verified faculty and department routes.'
    }
  },
  {
    id: 'kb-facilities-library',
    category: 'library_facilities',
    languages: {
      en: {
        title: 'Campus Facilities & Central Library (/facilities)',
        summary: 'Central Library (5,000+ books), Computer Lab (30+ systems), Science Labs, Hostel, Transport, and Sports Ground.',
        details:
          'Campus infrastructure details are published on /facilities, including the Central Library (5,000+ academic books and reading area), air-conditioned Computer Lab, Physics/Chemistry/Zoology/Botany Labs, Student Hostel, Transport Shuttles, and Sports Ground. Note: There is no separate online Digital Library route on this portal; visit /facilities or the on-campus Central Library.'
      },
      ur: {
        title: 'کیمپس سہولیات اور مرکزی لائبریری (/facilities)',
        summary: 'مرکزی لائبریری (5,000 سے زائد کتب)، کمپیوٹر لیب، سائنس لیبز، ہاسٹل، ٹرانسپورٹ اور کھیلوں کا میدان۔',
        details:
          'کیمپس کی تمام سہولیات کی تفصیل /facilities پر موجود ہے۔ واضح رہے کہ اس پورٹل پر الگ ڈیجیٹل لائبریری کا لنک موجود نہیں؛ کتابوں اور مطالعہ کی سہولت کے لیے /facilities دیکھیں یا کالج کی مرکزی لائبریری تشریف لائیں۔'
      },
      ps: {
        title: 'د کمپاس اسانتیاوې او مرکزي کتابتون (/facilities)',
        summary: 'مرکزي کتابتون (له 5,000 زیات کتابونه)، کمپیوټر لابراتوار، ساینس لابراتوارونه، لیلیه، ټرانسپورټ او د لوبو میدان.',
        details:
          'په دې ویب پاڼه کې جلا ډیجیټل کتابتون نشته؛ د کتابتون او لابراتوارونو معلومات په /facilities پاڼه کې وګورئ.'
      }
    },
    source: {
      label: 'Campus Facilities Catalog',
      documentRef: 'src/pages/Facilities.jsx',
      verifiedBy: 'Prof. Shabir Ahmad',
      verifiedAt: '2026-08-24T09:00:00Z'
    },
    relatedRoutes: ['/facilities', '/contact'],
    downloads: [],
    effectiveDate: '2026-08-01',
    expiryDate: '2027-07-31',
    status: 'approved',
    approval: {
      approvedBy: 'Prof. Shabir Ahmad',
      approverRole: 'principal_admin',
      approvedAt: '2026-08-24T09:00:00Z',
      reviewNote: 'Verified library and campus facilities guidance.'
    }
  },
  {
    id: 'kb-scholarships-career-qec',
    category: 'scholarships_career_qec',
    languages: {
      en: {
        title: 'Scholarships, Career Guidance & QEC Inquiries',
        summary: 'Scholarship notices appear on /all-announcements; Career & QEC inquiries are handled via /contact as no separate /qec portal route exists.',
        details:
          'HED KP and institutional scholarship updates are shared through /all-announcements and the Scholarship Cell. Because this portal does not have dedicated /qec or /career routes, please use /contact or visit the college administration office for Quality Enhancement Cell (QEC) feedback, academic counseling, and career guidance.'
      },
      ur: {
        title: 'اسکالرشپس، کیریئر گائیڈنس اور QEC معلومات',
        summary: 'اسکالرشپ اعلانات /all-announcements پر شائع ہوتے ہیں؛ کیریئر اور QEC کے لیے الگ ویب روٹ موجود نہیں، /contact استعمال کریں۔',
        details:
          'HED کے پی اسکالرشپ کے اعلانات /all-announcements پر دیکھے جا سکتے ہیں۔ چونکہ ویب سائٹ پر /qec یا /career کا الگ صفحہ موجود نہیں، اس لیے کیریئر رہنمائی یا QEC استفسار کے لیے /contact یا کالج دفتر سے رابطہ کریں۔'
      },
      ps: {
        title: 'بورسونه، مسلکي لارښوونه او QEC معلومات',
        summary: 'د بورسونو اعلانونه په /all-announcements کې خپرېږي؛ د QEC یا مسلکي لارښوونې لپاره جلا پاڼه نشته، /contact وکاروئ.',
        details:
          'د HED KP بورسونو خبرتیاوې په /all-announcements کې وګورئ او د QEC یا مشورې لپاره د /contact له لارې له ادارې سره اړیکه ونیسئ.'
      }
    },
    source: {
      label: 'Announcements & Administration Contact Policy',
      documentRef: 'src/pages/AllAnnouncements.jsx & src/pages/Contact.jsx',
      verifiedBy: 'Prof. Shabir Ahmad',
      verifiedAt: '2026-08-24T09:00:00Z'
    },
    relatedRoutes: ['/all-announcements', '/contact', '/admission'],
    downloads: [],
    effectiveDate: '2026-08-01',
    expiryDate: '2027-07-31',
    status: 'approved',
    approval: {
      approvedBy: 'Prof. Shabir Ahmad',
      approverRole: 'principal_admin',
      approvedAt: '2026-08-24T09:00:00Z',
      reviewNote: 'Verified fallback guidance for scholarships, career, and QEC.'
    }
  },
  {
    id: 'kb-gallery-uploads',
    category: 'gallery_uploads',
    languages: {
      en: {
        title: 'Campus Photo Gallery & Visitor Upload Policy (/gallery)',
        summary: 'Visitor photo/video uploads on /gallery support images/videos up to 5 MB and require admin approval before appearing publicly.',
        details:
          'Students and visitors can browse approved campus and sports photos on /gallery and submit campus media (JPEG, PNG, WebP, GIF, AVIF, MP4, MOV, WebM, M4V, OGG, AVI up to 5 MB). Every public gallery upload stays pending until reviewed and approved by authorized college staff.'
      },
      ur: {
        title: 'کیمپس فوٹو گیلری اور اپ لوڈ پالیسی (/gallery)',
        summary: '/gallery پر تصویر یا ویڈیو اپ لوڈ (زیادہ سے زیادہ 5 MB) ایڈمن کی منظوری کے بعد ہی عوامی طور پر ظاہر ہوتا ہے۔',
        details:
          'طلباء اور وزیٹرز /gallery پر منظور شدہ کیمپس و اسپورٹس تصاویر دیکھ سکتے ہیں اور 5 MB تک کی تصویر یا ویڈیو شیئر کر سکتے ہیں، جو ایڈمن کی منظوری کے بعد شائع ہوتی ہے۔'
      },
      ps: {
        title: 'د کمپاس انځورونو ګالري او د پورته کولو اصول (/gallery)',
        summary: 'په /gallery کې تر 5 MB پورې انځورونه یا ویډیوګانې د اډمین له تایید وروسته خپرېږي.',
        details:
          'زده کوونکي کولی شي په /gallery کې تر 5 MB پورې انځور/ویډیو وسپاري چې تر تایید وروسته خپرېږي.'
      }
    },
    source: {
      label: 'Gallery Moderation Policy',
      documentRef: 'src/pages/Gallery.jsx',
      verifiedBy: 'Prof. Shabir Ahmad',
      verifiedAt: '2026-08-24T09:00:00Z'
    },
    relatedRoutes: ['/gallery'],
    downloads: [],
    effectiveDate: '2026-08-01',
    expiryDate: '2027-07-31',
    status: 'approved',
    approval: {
      approvedBy: 'Prof. Shabir Ahmad',
      approverRole: 'principal_admin',
      approvedAt: '2026-08-24T09:00:00Z',
      reviewNote: 'Verified gallery size limits and moderation policy.'
    }
  },
  {
    id: 'kb-contact-office',
    category: 'contact',
    languages: {
      en: {
        title: 'Official Campus Contact & Office Inquiries (/contact)',
        summary: `${COLLEGE_ADDRESS} | Phone: ${COLLEGE_PHONE} | Email: admissions@casdct.edu.pk`,
        details:
          `Government Captain Ashfaq Shaheed Degree College, Tank is located at ${COLLEGE_ADDRESS}. Official contact number: ${COLLEGE_PHONE}, Admissions Email: admissions@casdct.edu.pk. Submit written inquiries via /contact.`
      },
      ur: {
        title: 'کالج کا سرکاری پتہ اور رابطہ (/contact)',
        summary: `${COLLEGE_ADDRESS_URDU} | فون: ${COLLEGE_PHONE} | ای میل: admissions@casdct.edu.pk`,
        details:
          `گورنمنٹ کیپٹن اشفاق شہید ڈگری کالج ٹانک کا پتہ: ${COLLEGE_ADDRESS_URDU}۔ فون نمبر: ${COLLEGE_PHONE}، ای میل: admissions@casdct.edu.pk۔ آن لائن پیغام کے لیے /contact استعمال کریں۔`
      },
      ps: {
        title: 'د کالج رسمي پته او اړیکه (/contact)',
        summary: `${COLLEGE_ADDRESS} | ټیلیفون: ${COLLEGE_PHONE} | برېښنالیک: admissions@casdct.edu.pk`,
        details:
          `پته: ${COLLEGE_ADDRESS}، ټیلیفون: ${COLLEGE_PHONE}. د پیغام استولو لپاره /contact پاڼه وکاروئ.`
      }
    },
    source: {
      label: 'Official Contact Details Module',
      documentRef: 'src/lib/contactDetails.js & src/pages/Contact.jsx',
      verifiedBy: 'Prof. Shabir Ahmad',
      verifiedAt: '2026-08-24T09:00:00Z'
    },
    relatedRoutes: ['/contact', '/about/history', '/about/vision'],
    downloads: [],
    effectiveDate: '2026-08-01',
    expiryDate: '2027-07-31',
    status: 'approved',
    approval: {
      approvedBy: 'Prof. Shabir Ahmad',
      approverRole: 'principal_admin',
      approvedAt: '2026-08-24T09:00:00Z',
      reviewNote: 'Verified official college address and phone number.'
    }
  },
  {
    id: 'kb-downloads-policy',
    category: 'downloads',
    languages: {
      en: {
        title: 'Approved Portal Downloads & Verification Policy',
        summary: 'Only verified circular PDFs published on /examination and live merit notices on /admission are approved for download.',
        details:
          'College Dost AI only shares verified, human-approved download links. Placeholder sample files without live PDFs are withheld; if a requested document is not yet uploaded, check /examination or contact the college office via /contact.'
      },
      ur: {
        title: 'منظور شدہ ڈاؤن لوڈز اور تصدیق پالیسی',
        summary: 'صرف /examination پر شائع شدہ تصدیق شدہ PDF سرکلرز اور /admission پر لائیو میرٹ لسٹ ہی ڈاؤن لوڈ کے لیے دستیاب ہیں۔',
        details:
          'College Dost AI صرف منظور شدہ اور مستند ڈاؤن لوڈ لنکس فراہم کرتا ہے۔ اگر کوئی مطلوبہ دستاویز ویب سائٹ پر اپ لوڈ نہ ہو تو /examination چیک کریں یا /contact کے ذریعے دفتر سے رابطہ کریں۔'
      },
      ps: {
        title: 'تایید شوي ډاونلوډونه او پالیسي',
        summary: 'یوازې په /examination کې تایید شوي PDF سرکلرونه او په /admission کې مېرټ لېست د لاسرسي وړ دي.',
        details:
          'که کوم سند لا نه وي اپلوډ شوی، مهرباني وکړئ /examination وګورئ یا د /contact له لارې اړیکه ونیسئ.'
      }
    },
    source: {
      label: 'Circular Downloads & Portal Policy',
      documentRef: 'src/pages/Examination.jsx & src/lib/adminApi.js',
      verifiedBy: 'Prof. Shabir Ahmad',
      verifiedAt: '2026-08-24T09:00:00Z'
    },
    relatedRoutes: ['/examination', '/admission', '/all-announcements'],
    downloads: [
      {
        id: 'dl-approved-circulars',
        label: 'Examination Circular Downloads (/examination)',
        labelUr: 'امتحانی سرکلرز ڈاؤن لوڈز (/examination)',
        labelPs: 'د امتحاني سرکلرونو ډاونلوډ (/examination)',
        url: '/examination',
        format: 'PORTAL_PAGE',
        maxSizeLabel: 'Up to 10 MB PDFs'
      }
    ],
    effectiveDate: '2026-08-01',
    expiryDate: '2027-07-31',
    status: 'approved',
    approval: {
      approvedBy: 'Prof. Shabir Ahmad',
      approverRole: 'principal_admin',
      approvedAt: '2026-08-24T09:00:00Z',
      reviewNote: 'Verified approved downloads policy.'
    }
  }
];

const clone = (value) => JSON.parse(JSON.stringify(value));

const normalizeLanguageBlock = (langObj, fallbackTitle = '') => ({
  title: typeof langObj?.title === 'string' ? langObj.title.trim() : fallbackTitle,
  summary: typeof langObj?.summary === 'string' ? langObj.summary.trim() : '',
  details: typeof langObj?.details === 'string' ? langObj.details.trim() : ''
});

const normalizeKnowledgeRecord = (item, fallbackStatus = 'approved') => {
  const safeId = item?.id || `kb-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const enFallback = item?.title || item?.languages?.en?.title || 'Untitled Record';
  const enSummary = item?.summary || item?.content || item?.languages?.en?.summary || '';
  const enDetails = item?.details || item?.content || item?.languages?.en?.details || enSummary;

  const languages = {
    en: normalizeLanguageBlock(
      item?.languages?.en || { title: enFallback, summary: enSummary, details: enDetails },
      enFallback
    ),
    ur: normalizeLanguageBlock(
      item?.languages?.ur || {
        title: item?.titleUr || '',
        summary: item?.summaryUr || '',
        details: item?.detailsUr || ''
      },
      ''
    ),
    ps: normalizeLanguageBlock(
      item?.languages?.ps || {
        title: item?.titlePs || '',
        summary: item?.summaryPs || '',
        details: item?.detailsPs || ''
      },
      ''
    )
  };

  const source =
    typeof item?.source === 'string'
      ? { label: item.source, documentRef: item.sourceRef || '', verifiedBy: '', verifiedAt: '' }
      : {
          label: item?.source?.label || '',
          documentRef: item?.source?.documentRef || '',
          verifiedBy: item?.source?.verifiedBy || '',
          verifiedAt: item?.source?.verifiedAt || ''
        };

  const status = item?.status || fallbackStatus;

  return {
    id: String(safeId),
    category: item?.category || 'general',
    languages,
    source,
    relatedRoutes: Array.isArray(item?.relatedRoutes) ? item.relatedRoutes.filter(Boolean) : [],
    downloads: Array.isArray(item?.downloads)
      ? item.downloads.filter((d) => d && typeof d.url === 'string' && d.url.trim() && d.url.trim() !== '#')
      : [],
    effectiveDate: item?.effectiveDate || '',
    expiryDate: item?.expiryDate || '',
    status,
    approval: item?.approval
      ? {
          approvedBy: item.approval.approvedBy || '',
          approverRole: item.approval.approverRole || '',
          approvedAt: item.approval.approvedAt || '',
          reviewNote: item.approval.reviewNote || ''
        }
      : {
          approvedBy: item?.approvedBy || '',
          approverRole: item?.approverRole || '',
          approvedAt: item?.approvedAt || '',
          reviewNote: item?.reviewNote || ''
        }
  };
};

const normalizeDraftRecord = (draft) => {
  const base = normalizeKnowledgeRecord(draft, 'draft');
  return {
    ...base,
    createdBy: draft?.createdBy || 'agent_1',
    createdByRole: draft?.createdByRole || 'content_editor',
    createdAt: draft?.createdAt || new Date().toISOString(),
    reviewStatus: draft?.reviewStatus || 'pending_review',
    reviewNote: draft?.reviewNote || '',
    reviewedBy: draft?.reviewedBy || '',
    reviewedAt: draft?.reviewedAt || '',
    approverRole: draft?.approverRole || ''
  };
};

export const normalizeAuditEntry = (entry) => ({
  id: String(entry?.id || `aud-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`),
  timestamp: entry?.timestamp || new Date().toISOString(),
  action: String(entry?.action || 'unknown_action'),
  actor: redactSensitiveText(String(entry?.actor || 'system')),
  actorRole: String(entry?.actorRole || 'system'),
  targetType: String(entry?.targetType || 'knowledge'),
  targetId: String(entry?.targetId || ''),
  changedFields: Array.isArray(entry?.changedFields) ? entry.changedFields.map(String) : [],
  sourceRef: redactSensitiveText(String(entry?.sourceRef || '')),
  summary: redactSensitiveText(String(entry?.summary || ''))
});

export const createInitialKnowledgeStore = () => ({
  version: COLLEGE_KNOWLEDGE_SCHEMA_VERSION,
  migratedAt: new Date().toISOString(),
  approvedKnowledge: clone(DEFAULT_APPROVED_KNOWLEDGE),
  pendingDrafts: [],
  auditLog: [
    normalizeAuditEntry({
      id: 'aud-init-v5',
      timestamp: '2026-08-24T09:00:00Z',
      action: 'schema_initialized',
      actor: 'Prof. Shabir Ahmad',
      actorRole: 'principal_admin',
      targetType: 'knowledge_store',
      targetId: 'v5',
      changedFields: ['approvedKnowledge', 'pendingDrafts', 'auditLog'],
      sourceRef: 'src/data/collegeKnowledge.js',
      summary: 'Initialized College Dost AI Knowledge Base Schema v5 with verified baseline records.'
    })
  ]
});

/**
 * Migrates v1-v4 (or legacy flat structures) safely to Schema v5.
 */
export const migrateKnowledgeStore = (rawStore) => {
  if (!rawStore || typeof rawStore !== 'object') {
    return createInitialKnowledgeStore();
  }

  const incomingApproved = Array.isArray(rawStore.approvedKnowledge)
    ? rawStore.approvedKnowledge
    : Array.isArray(rawStore.approved)
      ? rawStore.approved
      : Array.isArray(rawStore.items)
        ? rawStore.items
        : [];

  const incomingDrafts = Array.isArray(rawStore.pendingDrafts)
    ? rawStore.pendingDrafts
    : Array.isArray(rawStore.drafts)
      ? rawStore.drafts
      : [];

  const incomingAudit = Array.isArray(rawStore.auditLog)
    ? rawStore.auditLog
    : Array.isArray(rawStore.audit)
      ? rawStore.audit
      : [];

  const normalizedApproved =
    incomingApproved.length > 0
      ? incomingApproved.map((item) => normalizeKnowledgeRecord(item, 'approved'))
      : clone(DEFAULT_APPROVED_KNOWLEDGE);

  const normalizedDrafts = incomingDrafts.map(normalizeDraftRecord);
  const normalizedAudit = incomingAudit.map(normalizeAuditEntry);

  const prevVersion = Number(rawStore.version || rawStore.schemaVersion || 1);
  if (prevVersion < COLLEGE_KNOWLEDGE_SCHEMA_VERSION) {
    normalizedAudit.unshift(
      normalizeAuditEntry({
        id: `aud-migrate-v${prevVersion}-to-v5-${Date.now()}`,
        timestamp: new Date().toISOString(),
        action: 'schema_migrated',
        actor: 'system_migration',
        actorRole: 'principal_admin',
        targetType: 'knowledge_store',
        targetId: `v${prevVersion}->v${COLLEGE_KNOWLEDGE_SCHEMA_VERSION}`,
        changedFields: ['version', 'approvedKnowledge', 'pendingDrafts', 'auditLog'],
        sourceRef: 'collegeKnowledge.migrateKnowledgeStore',
        summary: `Migrated knowledge base from schema v${prevVersion} to v${COLLEGE_KNOWLEDGE_SCHEMA_VERSION}.`
      })
    );
  }

  return {
    version: COLLEGE_KNOWLEDGE_SCHEMA_VERSION,
    migratedAt: rawStore.migratedAt || new Date().toISOString(),
    approvedKnowledge: normalizedApproved,
    pendingDrafts: normalizedDrafts,
    auditLog: normalizedAudit
  };
};

const getStorage = () => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
};

export const loadKnowledgeStore = () => {
  const storage = getStorage();
  if (!storage) {
    return createInitialKnowledgeStore();
  }

  try {
    const rawCurrent = storage.getItem(COLLEGE_KNOWLEDGE_STORAGE_KEY);
    if (rawCurrent) {
      const parsed = JSON.parse(rawCurrent);
      const migrated = migrateKnowledgeStore(parsed);
      if (Number(parsed?.version) !== COLLEGE_KNOWLEDGE_SCHEMA_VERSION) {
        storage.setItem(COLLEGE_KNOWLEDGE_STORAGE_KEY, JSON.stringify(migrated));
      }
      return migrated;
    }

    for (const legacyKey of LEGACY_KNOWLEDGE_STORAGE_KEYS) {
      const rawLegacy = storage.getItem(legacyKey);
      if (rawLegacy) {
        const parsedLegacy = JSON.parse(rawLegacy);
        const migrated = migrateKnowledgeStore(parsedLegacy);
        storage.setItem(COLLEGE_KNOWLEDGE_STORAGE_KEY, JSON.stringify(migrated));
        return migrated;
      }
    }
  } catch {
    // Fallback cleanly if stored JSON is corrupted
  }

  const initial = createInitialKnowledgeStore();
  try {
    storage.setItem(COLLEGE_KNOWLEDGE_STORAGE_KEY, JSON.stringify(initial));
  } catch {
    // Ignore storage quota errors
  }
  return initial;
};

export const saveKnowledgeStore = (store) => {
  const normalized = migrateKnowledgeStore(store);
  const storage = getStorage();
  if (storage) {
    try {
      storage.setItem(COLLEGE_KNOWLEDGE_STORAGE_KEY, JSON.stringify(normalized));
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('casdct-kb-updated', { detail: normalized }));
      }
    } catch {
      // Ignore storage quota errors
    }
  }
  return normalized;
};

export const resetKnowledgeStore = () => {
  const initial = createInitialKnowledgeStore();
  return saveKnowledgeStore(initial);
};

export const subscribeKnowledgeStore = (callback) => {
  if (typeof callback !== 'function') return () => {};
  callback(loadKnowledgeStore());

  if (typeof window === 'undefined') return () => {};

  const handleUpdate = (event) => {
    callback(event?.detail || loadKnowledgeStore());
  };
  const handleStorage = (event) => {
    if (!event.key || event.key === COLLEGE_KNOWLEDGE_STORAGE_KEY) {
      callback(loadKnowledgeStore());
    }
  };

  window.addEventListener('casdct-kb-updated', handleUpdate);
  window.addEventListener('storage', handleStorage);

  return () => {
    window.removeEventListener('casdct-kb-updated', handleUpdate);
    window.removeEventListener('storage', handleStorage);
  };
};
