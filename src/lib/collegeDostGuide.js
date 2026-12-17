import {
  UPLOAD_POLICIES,
  VERIFIED_PORTAL_ROUTES,
  loadKnowledgeStore
} from '../data/collegeKnowledge.js';
import {
  containsSensitivePattern,
  sanitizePublicKnowledgeRecord
} from './collegeDostRbac.js';

export const SUPPORTED_LANGUAGES = ['en', 'ur', 'ps'];

const VERIFIED_ROUTE_SET = new Set(VERIFIED_PORTAL_ROUTES.map((r) => r.path));

const PASHTO_CHARS_RE = /[ځڅږښڼؤېګ]/;
const ARABIC_URDU_SCRIPT_RE = /[\u0600-\u06FF]/;

export const detectGuideLanguage = (query = '', preferredLang = 'en') => {
  const safePreferred = SUPPORTED_LANGUAGES.includes(preferredLang) ? preferredLang : 'en';
  if (typeof query !== 'string' || !query.trim()) return safePreferred;
  if (PASHTO_CHARS_RE.test(query)) return 'ps';
  if (ARABIC_URDU_SCRIPT_RE.test(query)) {
    return safePreferred === 'ps' ? 'ps' : 'ur';
  }
  return safePreferred;
};

export const getEightPointUploadGuide = (language = 'en') => {
  const lang = SUPPORTED_LANGUAGES.includes(language) ? language : 'en';

  const guides = {
    en: {
      heading: '8-Point Safe File Upload & Submission Guide',
      sensitiveWarning:
        'Security Notice: NEVER share passwords, API keys, bank PINs, CNIC numbers, or private secrets in chat or public uploads.',
      points: [
        {
          step: 1,
          label: 'Purpose',
          text: 'Confirm why you are uploading a file: sharing campus event media, submitting an EasyPaisa application fee receipt screenshot, or preparing documents for admission.'
        },
        {
          step: 2,
          label: 'Correct Submission Facility',
          text: 'Use /gallery for campus photos/videos, and /payment-gateway for fee receipt screenshots. Note: /apply has NO public file upload field; required admission documents are submitted physically to the Admission Board. Official circular PDFs are uploaded only by staff in /admin.'
        },
        {
          step: 3,
          label: 'Allowed Formats & Max Size',
          text: `Gallery (/gallery): JPEG, PNG, WebP, GIF, AVIF, MP4, MOV, WebM, M4V, OGG, AVI up to ${UPLOAD_POLICIES.gallery.maxSizeMB} MB. Payment Receipt (/payment-gateway): image screenshots up to ${UPLOAD_POLICIES.paymentReceipt.maxSizeMB} MB. Staff Circulars (/admin): PDF up to ${UPLOAD_POLICIES.examinationCircular.maxSizeMB} MB.`
        },
        {
          step: 4,
          label: 'Consent',
          text: 'Only upload photos, videos, or payment slips that you own or have clear permission to submit to the college.'
        },
        {
          step: 5,
          label: 'Policy Verification',
          text: 'Every upload is checked against file type, size limits, and institutional moderation standards before publication or approval.'
        },
        {
          step: 6,
          label: 'Authorized Staff Access Only',
          text: 'Submitted receipts and pending gallery uploads are reviewed strictly by authorized college staff and administrators.'
        },
        {
          step: 7,
          label: 'No Unverified Submission or Reference Claim',
          text: 'Discussing uploads in College Dost AI does NOT submit your file, verify payment, or generate a reference/tracking number. A submission is only valid when completed and confirmed on the official submission page or Admission Desk.'
        },
        {
          step: 8,
          label: 'Next Steps',
          text: 'Proceed to the matching portal page (/gallery, /payment-gateway, or /apply), save your confirmed application/TRX details safely, and contact the Admission Office via /contact if assistance is needed.'
        }
      ]
    },
    ur: {
      heading: 'فائل اپ لوڈ اور دستاویزات جمع کرانے کی 8 نکاتی محفوظ گائیڈ',
      sensitiveWarning:
        'سیکیورٹی تنبیہ: چیٹ یا عوامی اپ لوڈز میں ہرگز پاس ورڈز، API کیز، بینک پن، شناختی کارڈ نمبر یا خفیہ معلومات درج نہ کریں۔',
      points: [
        {
          step: 1,
          label: 'مقصد',
          text: 'واضح کریں کہ فائل کس مقصد کے لیے ہے: کیمپس گیلری میڈیا، EasyPaisa فیس رسید کا اسکرین شاٹ، یا داخلہ دستاویزات۔'
        },
        {
          step: 2,
          label: 'درست سبمشن سہولت',
          text: 'کیمپس تصاویر/ویڈیوز کے لیے /gallery اور فیس رسید کے لیے /payment-gateway استعمال کریں۔ واضح رہے کہ /apply فارم میں عوامی فائل اپ لوڈ کا آپشن موجود نہیں؛ اصل دستاویزات داخلہ بورڈ میں جمع ہوتی ہیں۔ امتحانی PDF سرکلرز صرف مجاز عملہ /admin سے اپ لوڈ کرتا ہے۔'
        },
        {
          step: 3,
          label: 'اجازت یافتہ فارمیٹس اور حد',
          text: `گیلری (/gallery): JPEG, PNG, WebP, GIF, AVIF, MP4, MOV, WebM, M4V, OGG, AVI زیادہ سے زیادہ ${UPLOAD_POLICIES.gallery.maxSizeMB} MB۔ فیس رسید (/payment-gateway): امیج اسکرین شاٹ زیادہ سے زیادہ ${UPLOAD_POLICIES.paymentReceipt.maxSizeMB} MB۔ عملے کے سرکلر (/admin): PDF زیادہ سے زیادہ ${UPLOAD_POLICIES.examinationCircular.maxSizeMB} MB۔`
        },
        {
          step: 4,
          label: 'رضامندی',
          text: 'صرف وہی تصویر، ویڈیو یا رسید جمع کرائیں جس کے آپ خود مجاز ہیں یا جس کی اجازت حاصل ہو۔'
        },
        {
          step: 5,
          label: 'پالیسی کے مطابق جانچ',
          text: 'ہر اپ لوڈ کو فارمیٹ، سائز کی حد اور کالج کی ماڈریشن پالیسی کے مطابق جانچا جاتا ہے۔'
        },
        {
          step: 6,
          label: 'صرف مجاز عملے تک رسائی',
          text: 'جمع کرائی گئی رسیدیں اور زیرِ جائزہ گیلری فائلیں صرف کالج کے مجاز عملے اور ایڈمن کے پاس جاتی ہیں۔'
        },
        {
          step: 7,
          label: 'بغیر تصدیق جمع ہونے یا حوالہ نمبر کا دعویٰ نہیں',
          text: 'College Dost AI چیٹ میں بات کرنے سے کوئی فائل جمع نہیں ہوتی، نہ ہی کوئی فیس تصدیق یا حوالہ/ٹریکنگ نمبر جاری ہوتا ہے۔ اصل تصدیق متعلقہ سرکاری صفحے یا دفتر سے ہی معتبر ہو گی۔'
        },
        {
          step: 8,
          label: 'اگلے مراحل',
          text: 'درست صفحے (/gallery، /payment-gateway یا /apply) پر جائیں، اپنی تصدیق شدہ تفصیلات محفوظ رکھیں، اور مدد کے لیے /contact استعمال کریں۔'
        }
      ]
    },
    ps: {
      heading: 'د فایل پورته کولو 8 نکاتی خوندي لارښود',
      sensitiveWarning:
        'امنیتي خبرداری: هېڅکله پاسورډونه، API کیز، بانکي کوډونه یا محرم معلومات په چیټ یا عامو برخو کې مه لیکئ.',
      points: [
        {
          step: 1,
          label: 'موخه',
          text: 'لومړی موخه روښانه کړئ: د کمپاس انځور/ویډیو شریکول که د فیس رسید اسکرین شاټ سپارل.'
        },
        {
          step: 2,
          label: 'سمه برخه',
          text: 'د انځورونو/ویډیوګانو لپاره /gallery او د فیس رسید لپاره /payment-gateway وکاروئ. د /apply فورمه کې د عام فایل اپلوډ برخه نشته؛ اسناد د داخلې بورډ ته سپارل کېږي. رسمي PDF سرکلرونه یوازې مجاز کارکوونکي په /admin کې پورته کوي.'
        },
        {
          step: 3,
          label: 'اجازه شوي فارمټونه او حد',
          text: `ګالري (/gallery): انځور او ویډیو تر ${UPLOAD_POLICIES.gallery.maxSizeMB} MB پورې. د فیس رسید (/payment-gateway): انځور تر ${UPLOAD_POLICIES.paymentReceipt.maxSizeMB} MB پورې. رسمي PDF سرکلر (/admin): تر ${UPLOAD_POLICIES.examinationCircular.maxSizeMB} MB پورې.`
        },
        {
          step: 4,
          label: 'رضایت',
          text: 'یوازې هغه فایلونه پورته کړئ چې تاسو یې د سپارلو قانوني اجازه لرئ.'
        },
        {
          step: 5,
          label: 'د اصولو پلټنه',
          text: 'ټول پورته شوي فایلونه د فارمټ، اندازې او اداري تګلارې له مخې کتل کېږي.'
        },
        {
          step: 6,
          label: 'یوازې مجاز کارکوونکو ته لاسرسی',
          text: 'سپارل شوي رسیدونه او د ګالري فایلونه یوازې مجاز اداري کارکوونکي ګوري.'
        },
        {
          step: 7,
          label: 'بې له تایید د حوالې شمېرې ادعا نشته',
          text: 'په College Dost AI کې خبرې کول ستاسو فایل نه سپاري او نه کومه د تایید یا تعقیب شمېره ورکوي.'
        },
        {
          step: 8,
          label: 'راتلونکي ګامونه',
          text: 'اړوندې پاڼې (/gallery، /payment-gateway یا /apply) ته لاړ شئ او د مرستې لپاره /contact وکاروئ.'
        }
      ]
    }
  };

  return guides[lang];
};

export const getApprovedDownloads = (approvedKnowledge = [], liveCirculars = []) => {
  const results = [];
  const seenUrls = new Set();

  for (const record of approvedKnowledge) {
    if (!record || record.status !== 'approved' || !Array.isArray(record.downloads)) continue;
    for (const dl of record.downloads) {
      if (dl && typeof dl.url === 'string' && dl.url.trim() && dl.url.trim() !== '#') {
        const cleanUrl = dl.url.trim();
        if (!seenUrls.has(cleanUrl)) {
          seenUrls.add(cleanUrl);
          results.push({
            id: dl.id || `${record.id}-dl`,
            label: dl.label || record.languages?.en?.title || 'Approved Resource',
            labelUr: dl.labelUr || dl.label || '',
            labelPs: dl.labelPs || dl.label || '',
            url: cleanUrl,
            format: dl.format || 'PDF',
            source: record.source?.label || 'Approved KB'
          });
        }
      }
    }
  }

  if (Array.isArray(liveCirculars)) {
    for (const circular of liveCirculars) {
      const candidateUrl = circular?.public_url || circular?.file_url || circular?.url || '';
      if (
        typeof candidateUrl === 'string' &&
        candidateUrl.trim() &&
        candidateUrl.trim() !== '#' &&
        !seenUrls.has(candidateUrl.trim())
      ) {
        seenUrls.add(candidateUrl.trim());
        results.push({
          id: `circ-${circular.id || results.length + 1}`,
          label: circular.title || 'Examination Circular',
          labelUr: circular.title || 'امتحانی سرکلر',
          labelPs: circular.title || 'امتحاني سرکلر',
          url: candidateUrl.trim(),
          format: 'PDF',
          source: 'Published Examination Circulars'
        });
      }
    }
  }

  return results;
};

const TOPIC_RULES = [
  {
    key: 'upload_guide',
    keywords: [
      'upload', 'file', 'document', 'pdf', 'photo', 'video', 'receipt', 'screenshot', 'mb', 'size', 'format',
      'اپ لوڈ', 'فائل', 'دستاویز', 'رسید', 'تصویر', 'اسکرین شاٹ', 'پورته', 'انځور'
    ],
    category: 'gallery_uploads',
    includeUploadGuide: true
  },
  {
    key: 'missing_routes_library_qec_results',
    keywords: [
      'digital library', 'e-library', 'qec', 'quality enhancement', 'result portal', 'check result', 'roll number result',
      'ڈیجیٹل لائبریری', 'کیو ای سی', 'رزلٹ', 'نتیجہ', 'نتائج', 'ډیجیټل کتابتون', 'پایله'
    ],
    category: 'scholarships_career_qec',
    extraRoutes: ['/facilities', '/examination', '/contact']
  },
  {
    key: 'library',
    keywords: ['library', 'books', 'لائبریری', 'کتب', 'کتابتون'],
    category: 'library_facilities'
  },
  {
    key: 'scholarships_career',
    keywords: ['scholarship', 'hed', 'financial aid', 'career', 'اسکالرشپ', 'وظیفہ', 'کیریئر', 'بورس'],
    category: 'scholarships_career_qec'
  },
  {
    key: 'fsc',
    keywords: ['fsc', 'f.sc', 'intermediate', 'hssc', 'ics', 'pre-medical', 'pre-engineering', 'fa', 'انٹرمیڈیٹ', 'ایف ایس سی', 'آئی سی ایس'],
    category: 'programs_fsc'
  },
  {
    key: 'bs',
    keywords: ['bs', 'bachelor', '4-year', 'computer science', 'chemistry', 'physics', 'english', 'political science', 'بی ایس', 'ڈگری', 'سمسٹر'],
    category: 'programs_bs'
  },
  {
    key: 'payment_merit',
    keywords: ['fee', 'easypaisa', 'payment', 'trx', 'merit', 'merit list', 'فیس', 'ایزی پیسہ', 'میرٹ', 'مېرټ'],
    category: 'payment_merit'
  },
  {
    key: 'admissions',
    keywords: ['admission', 'apply', 'form', 'eligibility', 'deadline', 'داخلہ', 'اپلائی', 'فارم', 'داخله'],
    category: 'admissions'
  },
  {
    key: 'examination',
    keywords: ['exam', 'examination', 'date sheet', 'attendance', 'bise', 'gomal', 'circular', 'امتحان', 'ڈیٹ شیٹ', 'سرکلر', 'حاضری', 'ازموینه'],
    category: 'examinations'
  },
  {
    key: 'downloads',
    keywords: ['download', 'prospectus', 'challan', 'ڈاؤن لوڈ', 'پراسپیکٹس', 'ډاونلوډ'],
    category: 'downloads'
  },
  {
    key: 'faculty',
    keywords: ['faculty', 'teacher', 'lecturer', 'professor', 'hod', 'department', 'اساتذہ', 'فیکلٹی', 'شعبہ', 'استادان'],
    category: 'faculty'
  },
  {
    key: 'gallery',
    keywords: ['gallery', 'campus photos', 'sports', 'گیلری', 'کھیل', 'ګالري'],
    category: 'gallery_uploads'
  },
  {
    key: 'notices',
    keywords: ['notice', 'announcement', 'news', 'نوٹس', 'اعلان', 'اعلانات', 'خبرتیا'],
    category: 'notices'
  },
  {
    key: 'contact',
    keywords: ['contact', 'phone', 'address', 'location', 'email', 'office', 'رابطہ', 'فون', 'پتہ', 'دفتر', 'اړیکه', 'پته'],
    category: 'contact'
  }
];

const buildLocalizedFallback = (lang) => {
  if (lang === 'ur') {
    return {
      title: 'College Dost AI رہنمائی',
      answer:
        'میں صرف کالج کے منظور شدہ ریکارڈز اور موجودہ پورٹل صفحات کی بنیاد پر مدد کرتا ہوں۔ اس سوال کے لیے براہِ کرم /all-announcements، /admission، /examination، یا /contact (فون: +92 306 5927447) سے رجوع کریں۔'
    };
  }
  if (lang === 'ps') {
    return {
      title: 'College Dost AI لارښود',
      answer:
        'زه یوازې د کالج د تایید شویو معلوماتو او شته پاڼو پر بنسټ مرسته کوم. مهرباني وکړئ /all-announcements، /admission، /examination یا /contact (+92 306 5927447) وګورئ.'
    };
  }
  return {
    title: 'College Dost AI Guidance',
    answer:
      'I only provide guidance from human-approved college records and verified portal pages. For details not listed here, please check /all-announcements, /admission, /examination, or contact the college office via /contact (+92 306 5927447).'
  };
};

const buildSensitiveWarning = (lang) => {
  if (lang === 'ur') {
    return {
      title: 'حساس معلومات کی حفاظت',
      answer:
        'براہِ کرم چیٹ میں پاس ورڈز، API کیز، شناختی کارڈ نمبر، بینک پن یا ذاتی موبائل نمبر درج نہ کریں۔ آپ کی حفاظت کے لیے یہ پیغام روک دیا گیا ہے۔'
    };
  }
  if (lang === 'ps') {
    return {
      title: 'د محرمو معلوماتو خوندیتوب',
      answer:
        'مهرباني وکړئ په چیټ کې پاسورډونه، API کیز، شناختي کارډ شمېره یا شخصي موبایل مه لیکئ. دا پیغام ستاسو د امنیت لپاره ودرول شو.'
    };
  }
  return {
    title: 'Sensitive Data Blocked',
    answer:
      'Please do NOT share passwords, API keys, CNIC numbers, PINs, or private contact credentials in chat. Your message was blocked locally and never sent externally.'
  };
};

const buildMissingRouteClarification = (lang, queryLower) => {
  const mentionsLibrary = queryLower.includes('digital library') || queryLower.includes('e-library') || queryLower.includes('ڈیجیٹل لائبریری') || queryLower.includes('ډیجیټل کتابتون');
  const mentionsQec = queryLower.includes('qec') || queryLower.includes('quality enhancement') || queryLower.includes('کیو ای سی');
  const mentionsResult = queryLower.includes('result') || queryLower.includes('رزلٹ') || queryLower.includes('نتیج') || queryLower.includes('پایله');

  if (!mentionsLibrary && !mentionsQec && !mentionsResult) return '';

  if (lang === 'ur') {
    return 'نوٹ: ویب سائٹ پر الگ ڈیجیٹل لائبریری، QEC پورٹل، یا براہِ راست آن لائن رزلٹ چیک کرنے کا روٹ موجود نہیں ہے۔ لائبریری معلومات کے لیے /facilities، امتحانی سرکلرز کے لیے /examination، اور QEC/نتائج کی تصدیق کے لیے /contact استعمال کریں۔';
  }
  if (lang === 'ps') {
    return 'یادونه: په دې ویب پاڼه کې جلا ډیجیټل کتابتون، QEC پورټل یا آنلاین د نتایجو برخه نشته. د کتابتون لپاره /facilities، د امتحاني سرکلرونو لپاره /examination او د QEC/پایلې پوښتنې لپاره /contact وکاروئ.';
  }
  return 'Note: This portal does not have a separate Digital Library route, dedicated QEC page, or direct online result-lookup portal. Use /facilities for Central Library details, /examination for BISE/Gomal circular rules, and /contact for QEC or office verification.';
};

export const answerCollegeDostQuery = async ({
  query = '',
  language = 'en',
  knowledgeStore = null,
  liveCirculars = [],
  selectCandidateFn = null
} = {}) => {
  const resolvedLang = detectGuideLanguage(query, language);

  if (containsSensitivePattern(query)) {
    const warn = buildSensitiveWarning(resolvedLang);
    return {
      language: resolvedLang,
      blockedSensitive: true,
      title: warn.title,
      answer: warn.answer,
      routes: ['/contact'],
      downloads: [],
      uploadGuide: null,
      source: { label: 'College Dost Security Guard', documentRef: 'src/lib/collegeDostRbac.js' },
      matchedRecordId: null
    };
  }

  const store = knowledgeStore || loadKnowledgeStore();
  const approvedList = (store?.approvedKnowledge || [])
    .map(sanitizePublicKnowledgeRecord)
    .filter(Boolean);

  const normalizedQuery = String(query || '').toLowerCase().trim();
  const matchedRule = TOPIC_RULES.find((rule) =>
    rule.keywords.some((kw) => normalizedQuery.includes(kw))
  );

  let selectedRecord = null;
  if (matchedRule) {
    selectedRecord = approvedList.find((item) => item.category === matchedRule.category) || null;
  }

  if (!selectedRecord && normalizedQuery) {
    let bestScore = 0;
    const tokens = normalizedQuery.split(/\s+/).filter((t) => t.length >= 2);
    for (const item of approvedList) {
      const langData = item.languages?.[resolvedLang] || item.languages?.en || {};
      const haystack = `${item.category} ${langData.title || ''} ${langData.summary || ''} ${langData.details || ''}`.toLowerCase();
      let score = 0;
      for (const token of tokens) {
        if (haystack.includes(token)) score += 1;
      }
      if (score > bestScore) {
        bestScore = score;
        selectedRecord = item;
      }
    }
  }

  if (!selectedRecord && typeof selectCandidateFn === 'function' && approvedList.length > 0 && normalizedQuery) {
    try {
      const candidates = approvedList.map((item) => ({
        id: item.id,
        category: item.category,
        title: item.languages?.[resolvedLang]?.title || item.languages?.en?.title || item.id
      }));
      const aiResult = await selectCandidateFn({
        query,
        language: resolvedLang,
        candidates
      });
      if (aiResult?.selectedId) {
        selectedRecord = approvedList.find((item) => item.id === aiResult.selectedId) || null;
      }
    } catch {
      // Fall back cleanly when external reranker fails
    }
  }

  const approvedDownloads = getApprovedDownloads(approvedList, liveCirculars);
  const uploadGuide = matchedRule?.includeUploadGuide ? getEightPointUploadGuide(resolvedLang) : null;
  const missingRouteNote = buildMissingRouteClarification(resolvedLang, normalizedQuery);

  if (!selectedRecord && !uploadGuide && !missingRouteNote) {
    const fallback = buildLocalizedFallback(resolvedLang);
    return {
      language: resolvedLang,
      blockedSensitive: false,
      title: fallback.title,
      answer: fallback.answer,
      routes: ['/all-announcements', '/admission', '/examination', '/contact'],
      downloads: normalizedQuery.includes('download') ? approvedDownloads : [],
      uploadGuide: null,
      source: { label: 'Verified Portal Fallback', documentRef: 'src/data/collegeKnowledge.js' },
      matchedRecordId: null
    };
  }

  const localizedContent =
    selectedRecord?.languages?.[resolvedLang]?.title
      ? selectedRecord.languages[resolvedLang]
      : selectedRecord?.languages?.en || buildLocalizedFallback(resolvedLang);

  const combinedRoutes = new Set();
  for (const r of selectedRecord?.relatedRoutes || []) {
    if (VERIFIED_ROUTE_SET.has(r)) combinedRoutes.add(r);
  }
  for (const r of matchedRule?.extraRoutes || []) {
    if (VERIFIED_ROUTE_SET.has(r)) combinedRoutes.add(r);
  }
  if (uploadGuide) {
    combinedRoutes.add('/gallery');
    combinedRoutes.add('/payment-gateway');
    combinedRoutes.add('/apply');
  }

  const downloadsForResponse =
    matchedRule?.key === 'downloads' ||
    matchedRule?.key === 'examination' ||
    normalizedQuery.includes('download') ||
    normalizedQuery.includes('pdf') ||
    normalizedQuery.includes('circular')
      ? approvedDownloads
      : selectedRecord?.downloads || [];

  const answerParts = [localizedContent.details || localizedContent.summary].filter(Boolean);
  if (missingRouteNote) {
    answerParts.push(missingRouteNote);
  }
  if (
    (matchedRule?.key === 'downloads' || normalizedQuery.includes('download')) &&
    downloadsForResponse.length === 0
  ) {
    answerParts.push(
      resolvedLang === 'ur'
        ? 'اس وقت کوئی براہِ راست PDF فائل لنک دستیاب نہیں؛ براہِ کرم /examination یا /contact چیک کریں۔'
        : resolvedLang === 'ps'
          ? 'دا مهال مستقیم PDF فایل نشته؛ مهرباني وکړئ /examination یا /contact وګورئ.'
          : 'No direct PDF file is currently uploaded; please check /examination or /contact for official copies.'
    );
  }

  return {
    language: resolvedLang,
    blockedSensitive: false,
    title: uploadGuide ? uploadGuide.heading : localizedContent.title,
    answer: answerParts.join('\n\n'),
    routes: Array.from(combinedRoutes),
    downloads: downloadsForResponse,
    uploadGuide,
    source: {
      label: selectedRecord?.sourceLabel || 'Verified College Portal',
      documentRef: selectedRecord?.documentRef || 'src/data/collegeKnowledge.js'
    },
    matchedRecordId: selectedRecord?.id || null
  };
};
