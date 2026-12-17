export const COLLEGE_KNOWLEDGE_SCHEMA_VERSION = 5;

export const KNOWLEDGE_CATEGORIES = Object.freeze([
  'institution',
  'programs',
  'admissions',
  'fees',
  'examinations',
  'faculty',
  'facilities',
  'library',
  'scholarships',
  'careers',
  'quality_assurance',
  'contact',
  'announcements',
  'navigation',
  'downloads',
  'uploads',
  'policies'
]);

export const KNOWLEDGE_DRAFT_STATUSES = Object.freeze([
  'draft',
  'pending_review',
  'rejected',
  'needs_revision',
  'approved'
]);

/**
 * @typedef {Object} KnowledgeSource
 * @property {string} id
 * @property {'college_page'|'official_document'|'official_notice'|'human_confirmation'|'project_implementation'} kind
 * @property {string} title
 * @property {{en: string, ur: string, ps: string}|null} [localizedTitle]
 * @property {string} locator
 * @property {string|null} checkedAt ISO 8601 timestamp
 */

/**
 * @typedef {Object} KnowledgeLink
 * @property {{en: string, ur: string, ps: string}} label
 * @property {string} href
 * @property {'page'|'download'} kind
 * @property {string|null} mediaType
 */

/**
 * @typedef {Object} ApprovedUploadGuidance
 * @property {{en: string, ur: string, ps: string}} purpose
 * @property {{en: string, ur: string, ps: string}} acceptedFormats
 * @property {number|null} maxSizeBytes
 * @property {string|null} destinationRoute
 * @property {'public'|'admin'|'not_available'} accessScope
 * @property {{en: string, ur: string, ps: string}} notes
 */

/**
 * Approved content consumed by future College Dost AI agents.
 * Approval and sources must be human-reviewed and authoritative for the stated scope.
 *
 * @typedef {Object} ApprovedKnowledgeEntry
 * @property {string} id
 * @property {string} category One of KNOWLEDGE_CATEGORIES
 * @property {string} title
 * @property {string[]} keywords Search terms in any supported language
 * @property {{en: string, ur: string, ps: string}} content
 * @property {string[]} audiences
 * @property {string[]} routes Internal site routes relevant to the entry
 * @property {KnowledgeLink[]} links
 * @property {KnowledgeSource[]} sources
 * @property {ApprovedUploadGuidance|null} uploadGuidance
 * @property {{validFrom: string|null, validUntil: string|null, checkedAt: string|null}} validity
 * @property {{approvedBy: string, approvedAt: string, note: string}} approval
 * @property {string} updatedAt ISO 8601 timestamp
 */

/**
 * @typedef {Object} PendingKnowledgeDraft
 * @property {string} id
 * @property {Partial<ApprovedKnowledgeEntry>} proposedEntry
 * @property {'agent1'|'agent2'|'human'} createdBy
 * @property {string} createdAt ISO 8601 timestamp
 * @property {string} changeReason
 * @property {KnowledgeSource[]} sources
 * @property {string|null} [findingId]
 * @property {'draft'|'pending_review'|'rejected'|'needs_revision'|'approved'} status
 * @property {{reviewedBy: string|null, reviewedAt: string|null, note: string}} review
 */

/**
 * Audit events record workflow metadata, not copies of potentially sensitive content.
 *
 * @typedef {Object} KnowledgeAuditEvent
 * @property {string} id
 * @property {'human'|'agent1'|'agent2'|'system'} actorType
 * @property {string} actorId
 * @property {string} actorRole
 * @property {string} action
 * @property {'draft'|'pending_review'|'approved'|'rejected'|'not_applicable'} approvalStatus
 * @property {'approved_knowledge'|'pending_draft'} entityType
 * @property {string} entityId
 * @property {string} occurredAt ISO 8601 timestamp
 * @property {string[]} changedFields
 * @property {KnowledgeSource[]} sources
 * @property {string} summary
 */

/**
 * Returns an empty versioned store shape for consumers that need an initializer.
 * Persistence and human approval are handled by collegeDostGovernance.js.
 *
 * @returns {{
 *   schemaVersion: number,
 *   approvedKnowledge: ApprovedKnowledgeEntry[],
 *   pendingDrafts: PendingKnowledgeDraft[],
 *   auditLog: KnowledgeAuditEvent[]
 * }}
 */
export function createEmptyCollegeKnowledgeStore() {
  return {
    schemaVersion: COLLEGE_KNOWLEDGE_SCHEMA_VERSION,
    approvedKnowledge: [],
    pendingDrafts: [],
    auditLog: []
  };
}

const UPLOAD_FACTS_REVIEWED_AT = '2026-12-17T02:14:00.000Z';

const createApprovedUploadEntry = ({ id, title, keywords, content, audiences, routes, links, source, uploadGuidance }) => ({
  id,
  category: 'uploads',
  title,
  keywords,
  content,
  audiences,
  routes,
  links,
  sources: [{ ...source, checkedAt: UPLOAD_FACTS_REVIEWED_AT }],
  uploadGuidance,
  validity: { validFrom: null, validUntil: null, checkedAt: UPLOAD_FACTS_REVIEWED_AT },
  approval: {
    approvedBy: 'Project owner (user-directed implementation facts)',
    approvedAt: UPLOAD_FACTS_REVIEWED_AT,
    note: 'Verified against current project code and approved for guide use as implementation details, not institutional policy.'
  },
  updatedAt: UPLOAD_FACTS_REVIEWED_AT
});

const approvedProjectUploadKnowledge = [
  createApprovedUploadEntry({
    id: 'public-gallery-upload-rules',
    title: 'Public gallery upload rules',
    keywords: [
      'gallery upload file types 5 mb', 'gallery photo video upload limit',
      'گیلری اپ لوڈ فائل حد', 'گیلری تصویر ویڈیو 5 ایم بی',
      'د ګالري فایل پورته کول', 'د انځور ویډیو 5 ایم بي'
    ],
    content: {
      en: 'The current public gallery form accepts JPEG, PNG, WebP, GIF, and AVIF images, plus MP4, QuickTime, WebM, M4V, Ogg, and AVI videos, up to 5 MB per file. Submissions are reviewed before public display. This describes the current website implementation, not a broader college policy.',
      ur: 'موجودہ عوامی گیلری فارم JPEG، PNG، WebP، GIF اور AVIF تصاویر، نیز MP4، QuickTime، WebM، M4V، Ogg اور AVI ویڈیوز قبول کرتا ہے؛ فی فائل حد 5 MB ہے۔ مواد عوامی نمائش سے پہلے جائزے کے لیے جاتا ہے۔ یہ موجودہ ویب سائٹ کے عمل کی وضاحت ہے، کالج کی کسی وسیع پالیسی کا دعویٰ نہیں۔',
      ps: 'د ګالري اوسنی عامه فورم JPEG، PNG، WebP، GIF او AVIF انځورونه، او MP4، QuickTime، WebM، M4V، Ogg او AVI ویډیوګانې مني؛ د هر فایل حد 5 MB دی. مواد له عامه خپرېدو مخکې کتل کېږي. دا د اوسني وېب‌سایټ د چلند بیان دی، د کالج د پراخې پالیسۍ ادعا نه ده.'
    },
    audiences: ['student', 'parent', 'visitor', 'faculty'],
    routes: ['/gallery'],
    links: [{
      label: { en: 'Gallery upload page', ur: 'گیلری اپ لوڈ صفحہ', ps: 'د ګالري اپلوډ پاڼه' },
      href: '/gallery',
      kind: 'page',
      mediaType: null
    }],
    source: {
      id: 'source-gallery-upload-validation',
      kind: 'project_implementation',
      title: 'Gallery upload validation',
      localizedTitle: { en: 'Gallery upload validation', ur: 'گیلری اپ لوڈ کی جانچ', ps: 'د ګالري اپلوډ ارزونه' },
      locator: 'src/pages/Gallery.jsx#GALLERY_FILE_TYPES,handleFileChange'
    },
    uploadGuidance: {
      purpose: {
        en: 'Share a non-sensitive college or campus image/video for gallery review.',
        ur: 'گیلری کے جائزے کے لیے کالج/کیمپس کی غیر حساس تصویر یا ویڈیو شیئر کریں۔',
        ps: 'د ګالري د کتنې لپاره د کالج/کېمپس غیرحساس انځور یا ویډیو شریک کړئ.'
      },
      acceptedFormats: {
        en: 'JPEG, PNG, WebP, GIF, or AVIF images; MP4, QuickTime, WebM, M4V, Ogg, or AVI videos.',
        ur: 'JPEG، PNG، WebP، GIF یا AVIF تصاویر؛ MP4، QuickTime، WebM، M4V، Ogg یا AVI ویڈیوز۔',
        ps: 'JPEG، PNG، WebP، GIF یا AVIF انځورونه؛ MP4، QuickTime، WebM، M4V، Ogg یا AVI ویډیوګانې.'
      },
      maxSizeBytes: 5 * 1024 * 1024,
      destinationRoute: '/gallery',
      accessScope: 'public',
      notes: {
        en: 'Gallery submissions are reviewed before they appear publicly.',
        ur: 'گیلری کی جمع شدہ فائل عوامی ہونے سے پہلے دیکھی جاتی ہے۔',
        ps: 'د ګالري فایل له عامه کېدو مخکې کتل کېږي.'
      }
    }
  }),
  createApprovedUploadEntry({
    id: 'payment-receipt-upload-rules',
    title: 'Payment receipt upload rules',
    keywords: [
      'payment receipt upload jpg png pdf 5 mb', 'fee receipt file type size',
      'فیس رسید اپ لوڈ فارمیٹ سائز', 'ادائیگی رسید 5 ایم بی',
      'د فیس رسید پورته کول', 'رسید jpg png pdf 5 ایم بي'
    ],
    content: {
      en: 'The current payment gateway receipt field accepts JPG/JPEG, PNG, or PDF files up to 5 MB. Uploading a receipt is not confirmation that a payment was verified. This describes the current website form, not a broader college policy.',
      ur: 'موجودہ ادائیگی گیٹ وے کا رسید والا خانہ JPG/JPEG، PNG یا PDF فائل زیادہ سے زیادہ 5 MB تک قبول کرتا ہے۔ رسید اپ لوڈ ہونا ادائیگی کی تصدیق نہیں ہے۔ یہ موجودہ ویب فارم کی وضاحت ہے، کالج کی کسی وسیع پالیسی کا دعویٰ نہیں۔',
      ps: 'د اوسني تادیې ګېټ‌وې د رسید برخه JPG/JPEG، PNG یا PDF فایل تر 5 MB پورې مني. د رسید پورته کول د تادیې تایید نه دی. دا د اوسني وېب‌فورم بیان دی، د کالج د پراخې پالیسۍ ادعا نه ده.'
    },
    audiences: ['student', 'parent'],
    routes: ['/payment-gateway'],
    links: [{
      label: { en: 'Payment and receipt page', ur: 'ادائیگی اور رسید صفحہ', ps: 'د تادیې او رسید پاڼه' },
      href: '/payment-gateway',
      kind: 'page',
      mediaType: null
    }],
    source: {
      id: 'source-payment-receipt-validation',
      kind: 'project_implementation',
      title: 'Payment gateway receipt validation',
      localizedTitle: { en: 'Payment gateway receipt validation', ur: 'ادائیگی گیٹ وے رسید کی جانچ', ps: 'د تادیې ګېټ‌وې د رسید ارزونه' },
      locator: 'src/pages/PaymentGateway.jsx#handleFileChange,receipt-file-accept'
    },
    uploadGuidance: {
      purpose: {
        en: 'Provide the receipt file requested by the payment gateway for payment verification.',
        ur: 'ادائیگی کی تصدیق کے عمل میں گیٹ وے کی مطلوبہ رسید فراہم کریں۔',
        ps: 'د تادیې د تایید لپاره هغه رسید ورکړئ چې ګېټ‌وې یې غواړي.'
      },
      acceptedFormats: {
        en: 'JPG/JPEG, PNG, or PDF.',
        ur: 'JPG/JPEG، PNG یا PDF۔',
        ps: 'JPG/JPEG، PNG یا PDF.'
      },
      maxSizeBytes: 5 * 1024 * 1024,
      destinationRoute: '/payment-gateway',
      accessScope: 'public',
      notes: {
        en: 'The chat cannot confirm payment or receipt verification.',
        ur: 'چیٹ ادائیگی یا رسید کی تصدیق نہیں کر سکتی۔',
        ps: 'خبرې د تادیې یا رسید تایید نه شي کولای.'
      }
    }
  }),
  createApprovedUploadEntry({
    id: 'exam-circular-upload-rules',
    title: 'Admin examination circular upload rules',
    keywords: [
      'exam circular upload pdf 10 mb admin', 'examination date sheet publish upload',
      'امتحانی سرکلر اپ لوڈ پی ڈی ایف 10 ایم بی', 'انتظامیہ سرکلر اپ لوڈ',
      'د ازموینې سرکلر اپلوډ pdf 10 mb', 'د ادارې سرکلر خپرول'
    ],
    content: {
      en: 'The current admin dashboard circular form accepts PDF files up to 10 MB for publishing examination circulars. This is an admin-dashboard publishing control, not a public student upload facility.',
      ur: 'موجودہ ایڈمن ڈیش بورڈ کا سرکلر فارم امتحانی سرکلر شائع کرنے کے لیے زیادہ سے زیادہ 10 MB کی PDF قبول کرتا ہے۔ یہ ایڈمن ڈیش بورڈ کا اشاعتی فیچر ہے، طلباء کے لیے عوامی اپ لوڈ سہولت نہیں۔',
      ps: 'د اوسني اډمین ډشبورډ د سرکلر فورم د ازموینې سرکلرونو د خپرولو لپاره تر 10 MB پورې PDF مني. دا د اډمین ډشبورډ د خپرولو برخه ده، د زده‌کوونکو لپاره عامه اپلوډ نه دی.'
    },
    audiences: ['faculty', 'staff'],
    routes: ['/login', '/examination'],
    links: [{
      label: { en: 'Staff login', ur: 'اسٹاف لاگ اِن', ps: 'د کارکوونکو ننوتل' },
      href: '/login',
      kind: 'page',
      mediaType: null
    }, {
      label: { en: 'Examination page', ur: 'امتحانات کا صفحہ', ps: 'د ازموینو پاڼه' },
      href: '/examination',
      kind: 'page',
      mediaType: null
    }],
    source: {
      id: 'source-admin-circular-validation',
      kind: 'project_implementation',
      title: 'Admin dashboard circular upload validation',
      localizedTitle: { en: 'Admin circular upload validation', ur: 'ایڈمن سرکلر اپ لوڈ کی جانچ', ps: 'د اډمین سرکلر اپلوډ ارزونه' },
      locator: 'src/pages/AdminDashboard.jsx#handleUploadCircular,circular-upload;src/lib/adminApi.js#MAX_CIRCULAR_SIZE_BYTES'
    },
    uploadGuidance: {
      purpose: {
        en: 'Publish an official examination circular through the admin dashboard.',
        ur: 'ایڈمن ڈیش بورڈ کے ذریعے سرکاری امتحانی سرکلر شائع کریں۔',
        ps: 'د اډمین ډشبورډ له لارې رسمي د ازموینې سرکلر خپور کړئ.'
      },
      acceptedFormats: {
        en: 'PDF only.',
        ur: 'صرف PDF۔',
        ps: 'یوازې PDF.'
      },
      maxSizeBytes: 10 * 1024 * 1024,
      destinationRoute: '/login',
      accessScope: 'admin',
      notes: {
        en: 'This is not a public student upload. Never send confidential or unreleased exam material through the guide.',
        ur: 'یہ طلباء کے لیے عوامی اپ لوڈ نہیں۔ خفیہ یا غیر جاری شدہ امتحانی مواد چیٹ کے ذریعے ہرگز نہ بھیجیں۔',
        ps: 'دا د زده‌کوونکو عامه اپلوډ نه دی. محرم یا نه خپور شوی د ازموینې مواد د خبرو له لارې هېڅکله مه لېږئ.'
      }
    }
  }),
  createApprovedUploadEntry({
    id: 'public-admission-document-upload-availability',
    title: 'Public admission document upload availability',
    keywords: [
      'admission document upload file', 'application upload certificate document',
      'داخلہ دستاویز اپ لوڈ کہاں', 'درخواست سرٹیفکیٹ فائل جمع',
      'د داخلې سند پورته کول', 'د غوښتنلیک سند فایل'
    ],
    content: {
      en: 'The current public online application form has no document file-upload field. Do not use the payment receipt or gallery uploader for admission records; contact the college for an authorized submission method.',
      ur: 'موجودہ عوامی آن لائن درخواست فارم میں دستاویز اپ لوڈ کرنے کا خانہ موجود نہیں۔ داخلہ ریکارڈ کے لیے ادائیگی کی رسید یا گیلری اپ لوڈر استعمال نہ کریں؛ مجاز طریقہ معلوم کرنے کے لیے کالج سے رابطہ کریں۔',
      ps: 'د اوسني عامه آنلاین غوښتنلیک په فورم کې د سند پورته کولو برخه نشته. د داخلې اسناد د تادیې د رسید یا ګالري له لارې مه لېږئ؛ د مجازې لارې لپاره له کالج سره اړیکه ونیسئ.'
    },
    audiences: ['student', 'parent'],
    routes: ['/apply', '/contact'],
    links: [{
      label: { en: 'Contact the college', ur: 'کالج سے رابطہ', ps: 'له کالج سره اړیکه' },
      href: '/contact',
      kind: 'page',
      mediaType: null
    }],
    source: {
      id: 'source-public-admission-form-fields',
      kind: 'project_implementation',
      title: 'Public online application form fields',
      localizedTitle: { en: 'Public application form fields', ur: 'عوامی درخواست فارم کے خانے', ps: 'د عامه غوښتنلیک فورمې برخې' },
      locator: 'src/pages/ApplyNow.jsx#application-form'
    },
    uploadGuidance: {
      purpose: {
        en: 'Only submit an admission document when the college provides an authorized upload field or method.',
        ur: 'داخلہ دستاویز صرف اسی وقت دیں جب کالج مجاز اپ لوڈ خانہ یا طریقہ فراہم کرے۔',
        ps: 'د داخلې سند یوازې هغه وخت وسپارئ چې کالج د پورته کولو مجازه برخه یا لاره درکړي.'
      },
      acceptedFormats: {
        en: 'No public admission-document upload format is specified.',
        ur: 'عوامی داخلہ دستاویز اپ لوڈ کے لیے کوئی فارمیٹ مقرر نہیں۔',
        ps: 'د عامه داخلې سند پورته کولو لپاره کومه بڼه نه ده ټاکل شوې.'
      },
      maxSizeBytes: null,
      destinationRoute: '/contact',
      accessScope: 'not_available',
      notes: {
        en: 'The current public application page has no file-upload field.',
        ur: 'موجودہ عوامی درخواست صفحے پر فائل اپ لوڈ کرنے کا خانہ نہیں۔',
        ps: 'د اوسني عامه غوښتنلیک په پاڼه کې د فایل پورته کولو برخه نشته.'
      }
    }
  })
];

export const COLLEGE_KNOWLEDGE_STORE = Object.freeze({
  schemaVersion: COLLEGE_KNOWLEDGE_SCHEMA_VERSION,
  approvedKnowledge: Object.freeze(approvedProjectUploadKnowledge),
  pendingDrafts: Object.freeze([]),
  auditLog: Object.freeze([])
});
