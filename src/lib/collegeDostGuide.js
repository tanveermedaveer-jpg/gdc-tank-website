import { getCollegeKnowledgeStore } from './collegeDostGovernance.js';

export const GUIDE_LANGUAGES = Object.freeze([
  { code: 'en', label: 'English', direction: 'ltr' },
  { code: 'ur', label: 'اردو', direction: 'rtl' },
  { code: 'ps', label: 'پښتو', direction: 'rtl' }
]);

const COPY = {
  en: {
    welcome: 'Hi! I’m College Dost AI. I can guide you to college pages. I only share answers found in the approved knowledge base, and I cannot verify individual applications or payments.',
    placeholder: 'Ask a question…',
    send: 'Send',
    language: 'Chat language',
    message: 'Message',
    open: 'Open College Dost AI chat',
    close: 'Close chat',
    quickLinks: 'Quick links',
    sources: 'Sources',
    unverified: 'I don’t have approved, verified information for that yet, so I won’t guess. Please check a relevant college page or contact the college.',
    knowledgeUnavailable: 'I can’t safely load the approved knowledge right now, so I won’t guess. Please contact the college.',
    backendUnavailable: 'The Google guide is temporarily unavailable. This reply uses the existing local approved knowledge and may not include newer Sheet updates.',
    statusUnverified: 'I can’t access college application or payment records to verify an individual status. Please check the relevant page or contact the college; this chat does not confirm that anything was received or paid.',
    documentUnavailable: 'I don’t have an approved document or download link for that yet, so I won’t create one. Check the relevant page or contact the college.',
    documentLinksAvailable: 'Here are the approved document links I found:',
    uploadIntro: 'Before uploading, review these eight checks. This chat does not upload files.',
    uploadPurposeUnknown: 'Identify the exact purpose first. Do not upload an unrelated file.',
    uploadDestinationUnknown: 'Use only a college page that explicitly asks for this file. If you cannot confirm the correct upload field, contact the college first.',
    uploadUsePage: 'Use the linked page only for the purpose described above.',
    uploadAdminOnly: 'The available uploader is in the admin dashboard, not a public student form. Use it only if you are officially authorized.',
    uploadNoPublicMethod: 'The current public application form has no document upload field. Contact the college for an authorized method; do not use another form as a substitute.',
    uploadRuleUnknown: 'No approved format or size limit is recorded for this file type. Check the destination form or ask the college; do not guess.',
    uploadFileRule: 'Accepted formats: {formats} Maximum size: {size}.',
    uploadSizeUnknown: 'not specified',
    uploadConsent: 'Confirm that you have permission to share this file and understand why it is requested. This chat does not collect consent. If the page does not explain the purpose or privacy terms, stop and ask the college.',
    uploadValidation: 'Check the selected file against the destination page’s type and size rules. This guide does not inspect or scan file contents.',
    uploadAccess: 'This chat cannot confirm who can access uploaded files or guarantee access is limited to authorized staff. Do not upload sensitive records unless the college confirms the approved channel.',
    uploadConfirmation: 'Only treat an upload as received if the destination page itself shows a genuine confirmation or reference. This chat cannot submit, verify, or create one.',
    uploadNextSteps: 'Follow only the next steps shown by the destination page. If no confirmation appears, do not assume the file was received; use the relevant page or contact the college.',
    uploadSensitiveWarning: 'Never share passwords, API keys, confidential or unreleased exam material, or unrelated sensitive information.',
    uploadSteps: ['Purpose', 'Correct submission page', 'Allowed file type and size', 'Your consent', 'Check the file', 'Access and privacy', 'Confirmation or reference', 'Next steps'],
    navigation: 'Here are the relevant college pages:',
    facultyGuidance: 'The current Faculty page provides the college directory. I don’t have an approved staff-profile record to confirm individual names, roles, or contact details. Please use the directory page or contact the college.',
    examinationGuidance: 'Use the Examinations page for college exam guidance and circulars. I don’t have an approved direct results-portal link for BISE D.I. Khan or Gomal University, and I cannot access individual results. Merit lists are for admissions, not exam results; please use the available pages or contact the college.',
    resultStatusUnverified: 'I can’t access or verify individual examination results. Use the Examinations page for guidance, and contact the college or the relevant official publisher for your result. This chat does not confirm any result.',
    libraryGuidance: 'The Campus Facilities page includes information about the central library. I don’t have an approved digital-library platform, login, or download link to share. Please check the facilities page or contact the college.',
    scholarshipCareerGuidance: 'I don’t have approved current scholarship eligibility, deadlines, award decisions, or a dedicated career-service record. You can check the public announcements, admission, and program pages, then contact the college to confirm current details.',
    qualityGuidance: 'I don’t find a dedicated public QEC page or an approved institutional report record. The Vision page offers general institutional information; please contact the college for verified QEC or report information.',
    programsGuidance: 'The site has FSc and BS program pages, but I can’t confirm current eligibility, fees, or deadlines without an approved knowledge record. Please check the program and admission pages or contact the college.',
    footer: 'This chat does not submit forms or verify records.',
    languageChanged: 'I’ll use this language for future replies.'
  },
  ur: {
    welcome: 'السلام علیکم! میں College Dost AI ہوں۔ میں آپ کو کالج کے صفحات تک رہنمائی دے سکتا ہوں۔ جواب صرف منظور شدہ نالج بیس سے دوں گا، اور انفرادی درخواست یا ادائیگی کی تصدیق نہیں کر سکتا۔',
    placeholder: 'اپنا سوال لکھیں…',
    send: 'بھیجیں',
    language: 'چیٹ کی زبان',
    message: 'پیغام',
    open: 'College Dost AI چیٹ کھولیں',
    close: 'چیٹ بند کریں',
    quickLinks: 'اہم صفحات',
    sources: 'ماخذ',
    unverified: 'اس بارے میں منظور شدہ اور تصدیق شدہ معلومات دستیاب نہیں، اس لیے میں اندازہ نہیں لگاؤں گا۔ متعلقہ کالج صفحہ دیکھیں یا کالج سے رابطہ کریں۔',
    knowledgeUnavailable: 'منظور شدہ معلومات اس وقت محفوظ طریقے سے نہیں کھل رہیں، اس لیے میں اندازہ نہیں لگاؤں گا۔ براہِ کرم کالج سے رابطہ کریں۔',
    backendUnavailable: 'گوگل گائیڈ فی الحال دستیاب نہیں۔ یہ جواب موجودہ مقامی منظور شدہ معلومات سے ہے اور اس میں شیٹ کی نئی تبدیلیاں شامل نہ ہوں۔',
    statusUnverified: 'میں کالج کے درخواست یا ادائیگی کے ریکارڈ تک رسائی حاصل کرکے کسی فرد کی حیثیت کی تصدیق نہیں کر سکتا۔ متعلقہ صفحہ دیکھیں یا کالج سے رابطہ کریں؛ اس چیٹ سے درخواست موصول ہونے یا ادائیگی ہونے کی تصدیق نہیں ہوتی۔',
    documentUnavailable: 'اس دستاویز یا ڈاؤن لوڈ لنک کے لیے منظور شدہ معلومات موجود نہیں، اس لیے میں خود سے لنک نہیں بناؤں گا۔ متعلقہ صفحہ دیکھیں یا کالج سے رابطہ کریں۔',
    documentLinksAvailable: 'منظور شدہ دستاویزات کے لنکس:',
    uploadIntro: 'اپ لوڈ سے پہلے یہ آٹھ باتیں دیکھ لیں۔ یہ چیٹ فائل اپ لوڈ نہیں کرتی۔',
    uploadPurposeUnknown: 'پہلے اپ لوڈ کا واضح مقصد معلوم کریں۔ غیر متعلقہ فائل ہرگز نہ بھیجیں۔',
    uploadDestinationUnknown: 'صرف اسی کالج صفحے کا اپ لوڈ خانہ استعمال کریں جو یہ فائل واضح طور پر مانگتا ہو۔ درست خانہ معلوم نہ ہو تو پہلے کالج سے پوچھیں۔',
    uploadUsePage: 'لنک شدہ صفحہ صرف اوپر بیان کردہ مقصد کے لیے استعمال کریں۔',
    uploadAdminOnly: 'موجودہ اپ لوڈر ایڈمن ڈیش بورڈ میں ہے، عوامی طلباء فارم میں نہیں۔ اسے صرف اسی صورت استعمال کریں جب آپ کو باقاعدہ اجازت ہو۔',
    uploadNoPublicMethod: 'موجودہ عوامی درخواست فارم میں دستاویز اپ لوڈ کرنے کا خانہ نہیں۔ مجاز طریقہ معلوم کرنے کے لیے کالج سے رابطہ کریں؛ کسی دوسرے فارم کو متبادل نہ بنائیں۔',
    uploadRuleUnknown: 'اس فائل کے لیے منظور شدہ فارمیٹ یا سائز کی حد درج نہیں۔ متعلقہ فارم دیکھیں یا کالج سے پوچھیں؛ خود سے حد نہ بنائیں۔',
    uploadFileRule: 'قابلِ قبول فارمیٹ: {formats} زیادہ سے زیادہ سائز: {size}۔',
    uploadSizeUnknown: 'درج نہیں',
    uploadConsent: 'یقین کریں کہ آپ کو یہ فائل شیئر کرنے کی اجازت ہے اور آپ اس کے مقصد کو سمجھتے ہیں۔ یہ چیٹ رضامندی ریکارڈ نہیں کرتی۔ صفحہ مقصد یا رازداری کی شرائط واضح نہ کرے تو رکیں اور کالج سے پوچھیں۔',
    uploadValidation: 'منتخب فائل کو متعلقہ صفحے کے فارمیٹ اور سائز کے اصولوں کے مطابق چیک کریں۔ یہ رہنما فائل کے مواد کی جانچ یا اسکین نہیں کرتا۔',
    uploadAccess: 'یہ چیٹ تصدیق نہیں کر سکتی کہ اپ لوڈ کی گئی فائل تک کس کی رسائی ہے یا صرف مجاز عملہ اسے دیکھ سکتا ہے۔ کالج سے مجاز طریقہ معلوم کیے بغیر حساس ریکارڈ اپ لوڈ نہ کریں۔',
    uploadConfirmation: 'فائل موصول ہونے کو صرف تب درست سمجھیں جب متعلقہ صفحہ خود واضح تصدیق یا حوالہ نمبر دکھائے۔ یہ چیٹ فائل جمع، تصدیق یا حوالہ نمبر جاری نہیں کرتی۔',
    uploadNextSteps: 'صرف متعلقہ صفحے پر دکھائے گئے اگلے مراحل پر عمل کریں۔ تصدیق نہ آئے تو فائل موصول ہونے کا اندازہ نہ لگائیں؛ متعلقہ صفحہ دیکھیں یا کالج سے رابطہ کریں۔',
    uploadSensitiveWarning: 'پاس ورڈ، API کی، خفیہ یا غیر جاری شدہ امتحانی مواد، یا غیر متعلقہ حساس معلومات ہرگز شیئر نہ کریں۔',
    uploadSteps: ['مقصد', 'درست سبمشن صفحہ', 'مجاز فائل فارمیٹ اور سائز', 'آپ کی رضامندی', 'فائل کی جانچ', 'رسائی اور رازداری', 'تصدیق یا حوالہ نمبر', 'اگلے مراحل'],
    navigation: 'متعلقہ کالج صفحات:',
    facultyGuidance: 'موجودہ Faculty صفحے پر کالج کی ڈائریکٹری موجود ہے۔ انفرادی نام، عہدے یا رابطہ معلومات کی تصدیق کے لیے میرے پاس منظور شدہ عملے کا ریکارڈ نہیں۔ براہِ کرم ڈائریکٹری دیکھیں یا کالج سے رابطہ کریں۔',
    examinationGuidance: 'کالج کے امتحانی رہنمائی اور سرکلرز کے لیے Examinations صفحہ دیکھیں۔ میرے پاس BISE ڈیرہ اسماعیل خان یا گومل یونیورسٹی کے نتائج کے پورٹل کا منظور شدہ براہِ راست لنک نہیں، اور میں انفرادی نتائج تک رسائی نہیں رکھتا۔ میرٹ لسٹ داخلوں کے لیے ہے، امتحانی نتیجہ نہیں؛ متعلقہ صفحہ دیکھیں یا کالج سے رابطہ کریں۔',
    resultStatusUnverified: 'میں انفرادی امتحانی نتائج تک رسائی یا ان کی تصدیق نہیں کر سکتا۔ رہنمائی کے لیے Examinations صفحہ دیکھیں اور نتیجے کے لیے کالج یا متعلقہ سرکاری ادارے سے رابطہ کریں۔ یہ چیٹ کسی نتیجے کی تصدیق نہیں کرتی۔',
    libraryGuidance: 'Campus Facilities صفحے میں مرکزی لائبریری کی معلومات ہیں۔ میرے پاس ڈیجیٹل لائبریری، لاگ اِن یا ڈاؤن لوڈ لنک کا منظور شدہ ریکارڈ نہیں۔ سہولیات کا صفحہ دیکھیں یا کالج سے رابطہ کریں۔',
    scholarshipCareerGuidance: 'موجودہ اسکالرشپ اہلیت، آخری تاریخ، فیصلے یا مخصوص کیریئر سروس کے لیے منظور شدہ معلومات دستیاب نہیں۔ عوامی اعلانات، داخلہ اور پروگرام صفحات دیکھیں، پھر موجودہ تفصیل کی تصدیق کالج سے کریں۔',
    qualityGuidance: 'QEC کے مخصوص عوامی صفحے یا ادارہ جاتی رپورٹ کا منظور شدہ ریکارڈ نہیں ملا۔ عمومی ادارہ جاتی معلومات کے لیے Vision صفحہ دیکھیں؛ تصدیق شدہ QEC یا رپورٹ معلومات کے لیے کالج سے رابطہ کریں۔',
    programsGuidance: 'ویب سائٹ پر FSc اور BS پروگرام صفحات موجود ہیں، لیکن منظور شدہ نالج ریکارڈ کے بغیر میں موجودہ اہلیت، فیس یا آخری تاریخ کی تصدیق نہیں کر سکتا۔ پروگرام اور داخلہ صفحات دیکھیں یا کالج سے رابطہ کریں۔',
    footer: 'یہ چیٹ فارم جمع نہیں کرتی اور ریکارڈ کی تصدیق نہیں کرتی۔',
    languageChanged: 'آئندہ جوابات اسی زبان میں ہوں گے۔'
  },
  ps: {
    welcome: 'سلام! زه College Dost AI یم. د کالج پاڼو ته لارښوونه درکولی شم. ځوابونه یوازې د منظور شوې پوهې له زېرمتون څخه شریکوم، او د انفرادي غوښتنلیک یا تادیې حالت نه شم تاییدولای.',
    placeholder: 'خپله پوښتنه ولیکئ…',
    send: 'لېږل',
    language: 'د خبرو ژبه',
    message: 'پیغام',
    open: 'د College Dost AI خبرې پرانیزئ',
    close: 'خبرې بندې کړئ',
    quickLinks: 'چټک لینکونه',
    sources: 'سرچینې',
    unverified: 'د دې په اړه لا منظور شوي او تایید شوي معلومات نشته، نو اټکل نه کوم. د کالج اړونده پاڼه وګورئ یا له کالج سره اړیکه ونیسئ.',
    knowledgeUnavailable: 'منظور شوې پوهه اوس په خوندي ډول نه شي لوستل کېدای، نو اټکل نه کوم. مهرباني وکړئ له کالج سره اړیکه ونیسئ.',
    backendUnavailable: 'د ګوګل لارښود اوس لنډمهاله نه شته. دا ځواب د ځايي منظور شوې پوهې څخه دی او کېدای شي د شیټ وروستي بدلونونه ونه لري.',
    statusUnverified: 'زه د کالج د غوښتنلیک یا تادیې ریکارډونو ته لاسرسی نه لرم چې د یوه کس حالت تایید کړم. اړونده پاڼه وګورئ یا له کالج سره اړیکه ونیسئ؛ دا خبرې د ترلاسه کېدو یا تادیې تایید نه کوي.',
    documentUnavailable: 'د دې سند یا ښکته کولو لینک لپاره منظور شوي معلومات نشته، نو لینک نه جوړوم. اړونده پاڼه وګورئ یا له کالج سره اړیکه ونیسئ.',
    documentLinksAvailable: 'دا د منظور شویو اسنادو لینکونه دي:',
    uploadIntro: 'له پورته کولو مخکې دا اته ټکي وګورئ. دا خبرې فایلونه نه پورته کوي.',
    uploadPurposeUnknown: 'لومړی د پورته کولو کره موخه معلومه کړئ. نااړوند فایل مه لېږئ.',
    uploadDestinationUnknown: 'یوازې د کالج هغه پاڼه وکاروئ چې دا فایل په څرګنده غواړي. که سمه برخه نه شئ تاییدولای، لومړی له کالج سره اړیکه ونیسئ.',
    uploadUsePage: 'لینک شوې پاڼه یوازې د پورته یاد شوي مقصد لپاره وکاروئ.',
    uploadAdminOnly: 'اوسنی اپلوډر د اډمین ډشبورډ کې دی، د زده‌کوونکو په عامه فورم کې نه دی. یوازې هغه وخت یې وکاروئ چې رسمي اجازه لرئ.',
    uploadNoPublicMethod: 'د اوسني عامه غوښتنلیک په فورم کې د سند پورته کولو برخه نشته. د مجازې لارې لپاره له کالج سره اړیکه ونیسئ؛ بل فورم د بدیل په توګه مه کاروئ.',
    uploadRuleUnknown: 'د دې فایل لپاره منظور شوې بڼه یا اندازه نه ده ثبت شوې. اړوند فورم وګورئ یا له کالج سره اړیکه ونیسئ؛ اټکل مه کوئ.',
    uploadFileRule: 'منل شوې بڼې: {formats} اعظمي اندازه: {size}.',
    uploadSizeUnknown: 'نه ده ټاکل شوې',
    uploadConsent: 'ډاډ ترلاسه کړئ چې د فایل د شریکولو اجازه لرئ او موخه یې درته روښانه ده. دا خبرې رضایت نه ثبتوي. که پاڼه موخه یا د محرمیت شرطونه نه بیانوي، ودرېږئ او له کالج سره اړیکه ونیسئ.',
    uploadValidation: 'ټاکل شوی فایل د اړوندې پاڼې د بڼې او اندازې له اصولو سره پرتله کړئ. دا لارښود د فایل منځپانګه نه ګوري او نه یې سکین کوي.',
    uploadAccess: 'دا خبرې نه شي تاییدولای چې فایل چا ته د لاسرسي وړ دی یا یوازې مجاز کارکوونکي یې لیدلای شي. د کالج له تایید پرته حساس اسناد مه پورته کوئ.',
    uploadConfirmation: 'فایل یوازې هغه وخت ترلاسه شوی وبولئ چې اړونده پاڼه خپله روښانه تایید یا د حوالې شمېره وښيي. دا خبرې فایل نه لېږي، نه یې تاییدوي او نه شمېره جوړوي.',
    uploadNextSteps: 'یوازې د اړوندې پاڼې ښودل شوي راتلونکي ګامونه تعقیب کړئ. که تایید نه ښکاري، د فایل د ترلاسه کېدو اټکل مه کوئ؛ پاڼه وګورئ یا له کالج سره اړیکه ونیسئ.',
    uploadSensitiveWarning: 'پاسورډونه، API کیلي، محرم یا نه خپور شوی د ازموینې مواد، او نااړوند حساس معلومات هېڅکله مه شریکوئ.',
    uploadSteps: ['موخه', 'د سپارلو سمه پاڼه', 'اجازه شوې بڼه او اندازه', 'ستاسو رضایت', 'د فایل کتنه', 'لاسرسی او محرمیت', 'تایید یا د حوالې شمېره', 'راتلونکي ګامونه'],
    navigation: 'د کالج اړوندې پاڼې:',
    facultyGuidance: 'د کالج اوسنۍ Faculty پاڼه ډایرکټرۍ لري. د اشخاصو نومونه، دندې یا د اړیکې معلوماتو د تایید لپاره منظور شوی کارکوونکيز ریکارډ نه لرم. ډایرکټرۍ وګورئ یا له کالج سره اړیکه ونیسئ.',
    examinationGuidance: 'د کالج د ازموینو لارښوونې او سرکلرونو لپاره د Examinations پاڼه وګورئ. د BISE ډیره اسماعیل خان یا ګومل پوهنتون د پایلو پورټل لپاره منظور شوی مستقیم لینک نه لرم او انفرادي پایلو ته لاسرسی نه شم لرلای. د وړتیاوو لېست د داخلې لپاره دی، د ازموینې پایله نه ده؛ اړونده پاڼې وګورئ یا له کالج سره اړیکه ونیسئ.',
    resultStatusUnverified: 'زه انفرادي ازموینې پایلې نه شم کتلای یا تاییدولای. د لارښوونې لپاره د Examinations پاڼه وګورئ او د پایلې لپاره له کالج یا اړوند رسمي خپروونکي سره اړیکه ونیسئ. دا خبرې پایله نه تاییدوي.',
    libraryGuidance: 'د Campus Facilities پاڼه د مرکزي کتابتون معلومات لري. د ډیجیټل کتابتون، ننوتلو یا ښکته کولو لینک لپاره منظور شوی ریکارډ نه لرم. د اسانتیاوو پاڼه وګورئ یا له کالج سره اړیکه ونیسئ.',
    scholarshipCareerGuidance: 'د اوسني سکالرشپ وړتیا، وروستۍ نېټې، پرېکړو یا ځانګړي مسلکي خدمت لپاره منظور شوي معلومات نه لرم. عامه خبرتیاوې، د داخلې او پروګرام پاڼې وګورئ، بیا له کالج سره اوسني معلومات تایید کړئ.',
    qualityGuidance: 'د QEC ځانګړې عامه پاڼه یا د ادارې د راپور منظور شوی ریکارډ نه و موندل شوی. د عمومي اداري معلوماتو لپاره د Vision پاڼه وګورئ؛ د تایید شویو QEC یا راپور معلوماتو لپاره له کالج سره اړیکه ونیسئ.',
    programsGuidance: 'وېب‌سایټ د FSc او BS پروګرام پاڼې لري، خو د منظور شوي پوهې ریکارډ پرته د اوسني وړتیا، فیس یا وروستۍ نېټې تایید نه شم کولای. د پروګرام او داخلې پاڼې وګورئ یا له کالج سره اړیکه ونیسئ.',
    footer: 'دا خبرې فورم نه لېږي او ریکارډونه نه تاییدوي.',
    languageChanged: 'راتلونکي ځوابونه به په همدې ژبه وي.'
  }
};

const PAGE_LINKS = [
  {
    id: 'notice',
    href: '/',
    labels: { en: 'Notice board', ur: 'نوٹس بورڈ', ps: 'خبرتیاوې' },
    terms: {
      en: ['notice board', 'notices', 'home', 'announcement'],
      ur: ['نوٹس بورڈ', 'اطلاع', 'اعلان', 'ہوم'],
      ps: ['خبرتیا', 'اعلان', 'کور']
    }
  },
  {
    id: 'home',
    href: '/home',
    labels: { en: 'Home page', ur: 'ہوم پیج', ps: 'کور پاڼه' },
    terms: { en: ['home page', 'college home'], ur: ['ہوم پیج'], ps: ['کور پاڼه'] }
  },
  {
    id: 'fsc-medical',
    href: '/academics/pre-medical',
    labels: { en: 'FSc Pre-Medical', ur: 'ایف ایس سی پری میڈیکل', ps: 'ایف ایس سي پری میډیکل' },
    terms: {
      en: ['fsc', 'f.sc', 'intermediate', 'pre medical'],
      ur: ['ایف ایس سی', 'انٹرمیڈیٹ', 'پری میڈیکل'],
      ps: ['ایف ایس سي', 'منځنۍ زده کړې', 'پری میډیکل']
    }
  },
  {
    id: 'fsc-engineering',
    href: '/academics/pre-engineering',
    labels: { en: 'FSc Pre-Engineering', ur: 'ایف ایس سی پری انجینئرنگ', ps: 'ایف ایس سي پری انجینري' },
    terms: {
      en: ['fsc', 'f.sc', 'intermediate', 'pre-engineering'],
      ur: ['ایف ایس سی', 'انٹرمیڈیٹ', 'پری انجینئرنگ'],
      ps: ['ایف ایس سي', 'منځنۍ زده کړې', 'پری انجینري']
    }
  },
  {
    id: 'bs',
    href: '/academics/bs-programs',
    labels: { en: 'BS programs', ur: 'بی ایس پروگرام', ps: 'د بي ایس پروګرامونه' },
    terms: { en: ['bs program', 'bs programs', 'bachelor'], ur: ['بی ایس', 'بیچلر'], ps: ['بي ایس', 'لېسانس'] }
  },
  {
    id: 'admission',
    href: '/admission',
    labels: { en: 'Admission information', ur: 'داخلہ معلومات', ps: 'د داخلې معلومات' },
    terms: {
      en: ['admission', 'eligibility', 'deadline', 'prospectus', 'scholarship'],
      ur: ['داخلہ', 'اہلیت', 'آخری تاریخ', 'پراسپیکٹس', 'اسکالرشپ'],
      ps: ['داخله', 'وړتیا', 'وروستۍ نېټه', 'پراسپکټس', 'سکالرشپ']
    }
  },
  {
    id: 'apply',
    href: '/apply',
    labels: { en: 'Online application', ur: 'آن لائن درخواست', ps: 'آنلاین غوښتنلیک' },
    terms: {
      en: ['apply', 'application form', 'online form', 'admission form'],
      ur: ['درخواست', 'آن لائن فارم', 'داخلہ فارم'],
      ps: ['غوښتنلیک', 'آنلاین فورمه', 'د داخلې فورمه']
    }
  },
  {
    id: 'payment',
    href: '/payment-gateway',
    labels: { en: 'Payment / receipt', ur: 'ادائیگی / رسید', ps: 'تادیه / رسید' },
    terms: { en: ['payment', 'fee', 'receipt', 'trx'], ur: ['ادائیگی', 'فیس', 'رسید'], ps: ['تادیه', 'فیس', 'رسید'] }
  },
  {
    id: 'merit',
    href: '/merit-list',
    labels: { en: 'Merit lists', ur: 'میرٹ لسٹ', ps: 'د وړتیاوو لېست' },
    terms: { en: ['merit', 'selection list', 'merit result'], ur: ['میرٹ', 'میرٹ لسٹ', 'فہرست'], ps: ['وړتیا', 'د وړتیاوو لېست'] }
  },
  {
    id: 'examination',
    href: '/examination',
    labels: { en: 'Examinations', ur: 'امتحانات', ps: 'ازموینې' },
    terms: {
      en: ['exam', 'examination', 'exam result', 'result portal', 'results portal', 'date sheet', 'circular', 'academic calendar', 'calendar', 'syllabus', 'timetable', 'time table'],
      ur: ['امتحان', 'امتحانی نتیجہ', 'نتائج کا پورٹل', 'ڈیٹ شیٹ', 'سرکلر', 'اکیڈمک کیلنڈر', 'نصاب', 'ٹائم ٹیبل'],
      ps: ['ازموینه', 'د ازموینې پایله', 'د پایلو پورټل', 'مهالوېش', 'سرکلر', 'اکاډمیک کلیزه', 'نصاب']
    }
  },
  {
    id: 'faculty',
    href: '/faculty',
    labels: { en: 'Faculty', ur: 'فیکلٹی', ps: 'ښوونکي' },
    terms: { en: ['faculty', 'teacher', 'lecturer'], ur: ['فیکلٹی', 'استاد', 'لیکچرر'], ps: ['ښوونکي', 'استاد'] }
  },
  {
    id: 'facilities',
    href: '/facilities',
    labels: { en: 'Campus facilities', ur: 'کالج کی سہولیات', ps: 'د کېمپس اسانتیاوې' },
    terms: {
      en: ['facility', 'facilities', 'library', 'digital library', 'e-library'],
      ur: ['سہولت', 'لائبریری', 'کتب خانہ', 'ڈیجیٹل لائبریری'],
      ps: ['اسانتیاوې', 'کتابتون', 'ډیجیټل کتابتون']
    }
  },
  {
    id: 'departments',
    href: '/departments',
    labels: { en: 'Departments', ur: 'شعبہ جات', ps: 'څانګې' },
    terms: { en: ['department', 'departments'], ur: ['شعبہ', 'شعبہ جات'], ps: ['څانګه', 'څانګې'] }
  },
  {
    id: 'academics',
    href: '/academics',
    labels: { en: 'Academic programs', ur: 'تعلیمی پروگرام', ps: 'تعلیمي پروګرامونه' },
    terms: { en: ['academic program', 'programs', 'career'], ur: ['تعلیمی پروگرام', 'پروگرام', 'کیریئر'], ps: ['تعلیمي پروګرام', 'مسلک'] }
  },
  {
    id: 'announcements',
    href: '/all-announcements',
    labels: { en: 'Public announcements', ur: 'عوامی اعلانات', ps: 'عامه خبرتیاوې' },
    terms: { en: ['public announcement', 'announcements', 'scholarship'], ur: ['عوامی اعلان', 'اسکالرشپ'], ps: ['عامه خبرتیا', 'سکالرشپ'] }
  },
  {
    id: 'vision',
    href: '/about/vision',
    labels: { en: 'Institutional overview', ur: 'ادارے کا تعارف', ps: 'د ادارې پېژندنه' },
    terms: {
      en: ['institutional information', 'institutional report', 'qec', 'quality enhancement', 'quality assurance', 'report', 'reports'],
      ur: ['ادارہ جاتی معلومات', 'ادارہ جاتی رپورٹ', 'کیو ای سی', 'معیار کی بہتری', 'رپورٹ'],
      ps: ['اداري معلومات', 'اداري راپور', 'کیو ای سي', 'د کیفیت لوړونه', 'راپور']
    }
  },
  {
    id: 'history',
    href: '/about/history',
    labels: { en: 'College history', ur: 'کالج کی تاریخ', ps: 'د کالج تاریخ' },
    terms: { en: ['college history', 'history'], ur: ['کالج کی تاریخ', 'تاریخ'], ps: ['د کالج تاریخ', 'تاریخ'] }
  },
  {
    id: 'gallery',
    href: '/gallery',
    labels: { en: 'Gallery', ur: 'گیلری', ps: 'انځورخونه' },
    terms: { en: ['gallery', 'photo', 'upload', 'video'], ur: ['گیلری', 'تصویر', 'اپ لوڈ', 'ویڈیو'], ps: ['انځورخونه', 'انځور', 'پورته کول', 'ویډیو'] }
  },
  {
    id: 'contact',
    href: '/contact',
    labels: { en: 'Contact the college', ur: 'کالج سے رابطہ', ps: 'له کالج سره اړیکه' },
    terms: {
      en: ['contact', 'phone', 'email', 'help', 'policy', 'policies'],
      ur: ['رابطہ', 'فون', 'ای میل', 'مدد', 'پالیسی', 'قواعد'],
      ps: ['اړیکه', 'ټیلیفون', 'برېښنالیک', 'مرسته', 'تګلاره']
    }
  }
];

const DOCUMENT_QUERY_TERMS = {
  en: [
    'download', 'application form', 'admission form', 'prospectus', 'policy', 'policies',
    'academic calendar', 'date sheet', 'syllabus', 'timetable', 'time table', 'circular',
    'scholarship form', 'request form'
  ],
  ur: [
    'ڈاؤن لوڈ', 'داخلہ فارم', 'درخواست فارم', 'پراسپیکٹس', 'پالیسی', 'اکیڈمک کیلنڈر',
    'ڈیٹ شیٹ', 'نصاب', 'ٹائم ٹیبل', 'سرکلر', 'اسکالرشپ فارم'
  ],
  ps: [
    'ښکته کول', 'د داخلې فورمه', 'غوښتنلیک فورمه', 'پراسپکټس', 'تګلاره', 'اکاډمیک کلیزه',
    'مهالوېش', 'نصاب', 'سرکلر', 'د سکالرشپ فورمه'
  ]
};

const UPLOAD_ACTION_TERMS = {
  en: ['upload', 'uploading', 'attach', 'attachment'],
  ur: ['اپ لوڈ', 'اپلوڈ', 'منسلک کریں', 'منسلک کرنا'],
  ps: ['اپلوډ', 'پورته کول', 'ضمیمه']
};

const SUBMIT_FILE_TERMS = {
  en: ['submit', 'send', 'sending'],
  ur: ['جمع کرائیں', 'جمع کروائیں', 'بھیجیں'],
  ps: ['وسپارئ', 'لېږئ', 'لېږل']
};

const UPLOAD_FILE_TARGET_TERMS = {
  en: ['file', 'document', 'receipt', 'photo', 'image', 'video', 'gallery', 'certificate', 'transcript', 'paper'],
  ur: ['فائل', 'دستاویز', 'رسید', 'تصویر', 'ویڈیو', 'گیلری', 'سرٹیفکیٹ', 'سند', 'پرچہ'],
  ps: ['فایل', 'سند', 'رسید', 'انځور', 'ویډیو', 'ګالري', 'سرتیفیکټ', 'ترانسکرېپټ', 'پرچه']
};

const UPLOAD_PURPOSE_TERMS = {
  receipt: {
    en: ['receipt', 'payment', 'fee slip', 'trx', 'transaction slip'],
    ur: ['رسید', 'ادائیگی', 'فیس سلپ', 'ٹرانزیکشن'],
    ps: ['رسید', 'تادیه', 'د فیس سلیپ', 'معامله']
  },
  gallery: {
    en: ['gallery', 'photo', 'image', 'video', 'campus media'],
    ur: ['گیلری', 'تصویر', 'ویڈیو', 'میڈیا'],
    ps: ['ګالري', 'انځور', 'ویډیو', 'رسنۍ']
  },
  exam: {
    en: ['exam', 'examination', 'circular', 'date sheet', 'secret paper'],
    ur: ['امتحان', 'سرکلر', 'ڈیٹ شیٹ', 'خفیہ پرچہ'],
    ps: ['ازموینه', 'سرکلر', 'مهالوېش', 'محرم پرچه']
  },
  admission: {
    en: ['admission', 'application', 'certificate', 'transcript', 'matric document', 'student document'],
    ur: ['داخلہ', 'درخواست', 'سرٹیفکیٹ', 'سند', 'مارک شیٹ', 'تعلیمی دستاویز'],
    ps: ['داخله', 'غوښتنلیک', 'سند', 'ترانسکرېپټ', 'تعلیمي سند']
  }
};

const UPLOAD_RULE_QUERY_TERMS = {
  en: ['file size', 'file type', 'file format', 'max size', 'maximum size', 'file limit', 'accepted format'],
  ur: ['فائل سائز', 'فائل فارمیٹ', 'زیادہ سے زیادہ سائز', 'فائل کی حد', 'مجاز فارمیٹ'],
  ps: ['د فایل اندازه', 'د فایل بڼه', 'اعظمي اندازه', 'د فایل حد', 'منل شوې بڼه']
};

const STATUS_QUERY_TERMS = {
  en: [
    'application status', 'payment status', 'transaction status', 'is my application',
    'did my application', 'has my application', 'application received', 'received my application',
    'status of my application', 'status of application', 'submitted my application',
    'my application submitted', 'was my application submitted', 'payment received', 'was my payment received',
    'is my payment confirmed', 'did my payment', 'have i paid', 'verify my', 'check my', 'my complaint'
  ],
  ur: [
    'میری درخواست', 'میری ادائیگی', 'میری فیس', 'درخواست جمع', 'ادائیگی جمع',
    'رقم پہنچی', 'درخواست موصول', 'تصدیق کریں', 'میری شکایت'
  ],
  ps: [
    'زما غوښتنلیک', 'زما تادیه', 'زما فیس', 'غوښتنلیک ترلاسه', 'تادیه ترلاسه',
    'تایید کړئ', 'زما شکایت'
  ]
};

const INDIVIDUAL_RESULT_QUERY_TERMS = {
  en: ['my result', 'my exam result', 'my examination result', 'my marks', 'my grade', 'my score', 'my roll number result'],
  ur: ['میرا نتیجہ', 'میرا رزلٹ', 'میرے نمبر', 'میری گریڈ'],
  ps: ['زما پایله', 'زما د ازموینې پایله', 'زما نمرې', 'زما درجه']
};

const TOPIC_GUIDES = [
  {
    categories: ['faculty'],
    terms: {
      en: ['faculty', 'faculty directory', 'teacher', 'lecturer'],
      ur: ['فیکلٹی', 'فیکلٹی ڈائریکٹری', 'استاد', 'لیکچرر'],
      ps: ['ښوونکي', 'د ښوونکو ډایرکټرۍ', 'استاد']
    },
    pageIds: ['faculty', 'departments', 'contact'],
    copyKey: 'facultyGuidance'
  },
  {
    categories: ['examinations'],
    terms: {
      en: ['examination', 'exam', 'exam result', 'result portal', 'results portal', 'results'],
      ur: ['امتحان', 'امتحانی نتیجہ', 'نتیجہ', 'نتائج کا پورٹل'],
      ps: ['ازموینه', 'د ازموینې پایله', 'پایله', 'د پایلو پورټل']
    },
    pageIds: ['examination', 'merit', 'contact'],
    copyKey: 'examinationGuidance'
  },
  {
    categories: ['library', 'facilities'],
    terms: {
      en: ['digital library', 'online library', 'e-library', 'library'],
      ur: ['ڈیجیٹل لائبریری', 'آن لائن لائبریری', 'لائبریری', 'کتب خانہ'],
      ps: ['ډیجیټل کتابتون', 'آنلاین کتابتون', 'کتابتون']
    },
    pageIds: ['facilities', 'contact'],
    copyKey: 'libraryGuidance'
  },
  {
    categories: ['scholarships', 'careers', 'admissions', 'programs'],
    terms: {
      en: ['scholarship', 'financial aid', 'career guidance', 'career service', 'career counseling'],
      ur: ['اسکالرشپ', 'وظیفہ', 'مالی معاونت', 'کیریئر رہنمائی', 'کیریئر سروس'],
      ps: ['سکالرشپ', 'مالي مرسته', 'مسلکي لارښوونه', 'مسلکي خدمت']
    },
    pageIds: ['announcements', 'admission', 'academics', 'bs', 'contact'],
    copyKey: 'scholarshipCareerGuidance'
  },
  {
    categories: ['quality_assurance', 'institution', 'policies'],
    terms: {
      en: ['qec', 'quality enhancement', 'quality assurance', 'institutional report', 'institutional reports'],
      ur: ['کیو ای سی', 'معیار کی بہتری', 'معیار کی یقین دہانی', 'ادارہ جاتی رپورٹ'],
      ps: ['کیو ای سي', 'د کیفیت لوړونه', 'د کیفیت تضمین', 'اداري راپور']
    },
    pageIds: ['vision', 'history', 'contact'],
    copyKey: 'qualityGuidance'
  },
  {
    categories: ['programs', 'admissions'],
    terms: {
      en: ['program', 'programs', 'fsc program', 'f.sc program', 'bs program', 'bs programs'],
      ur: ['پروگرام', 'ایف ایس سی پروگرام', 'بی ایس پروگرام'],
      ps: ['پروګرام', 'د ایف ایس سي پروګرام', 'د بي ایس پروګرام']
    },
    pageIds: ['fsc-medical', 'fsc-engineering', 'bs', 'admission', 'contact'],
    copyKey: 'programsGuidance'
  }
];

const normalize = (value) => String(value || '').toLocaleLowerCase().replace(/\s+/g, ' ').trim();

const includesAny = (text, terms = []) => terms.some((term) => normalize(text).includes(normalize(term)));

const includesAnyLocale = (text, termsByLanguage = {}) => (
  Object.values(termsByLanguage).some((terms) => includesAny(text, terms))
);

const isValidDate = (value) => typeof value === 'string' && Number.isFinite(Date.parse(value));

const getSourceTitle = (source, language) => source.localizedTitle?.[language] || source.title;

function isApprovedAndCurrent(entry, now) {
  if (entry?.status && entry.status !== 'approved') return false;
  if (!entry || !entry.approval?.approvedBy || !isValidDate(entry.approval.approvedAt)) return false;
  if (!Array.isArray(entry.sources) || !entry.sources.some((source) => (
    source?.title && source?.locator && isValidDate(source.checkedAt)
  ))) return false;
  if (!isValidDate(entry.validity?.checkedAt)) return false;

  const { validFrom, validUntil } = entry.validity;
  if (validFrom && (!isValidDate(validFrom) || Date.parse(validFrom) > now)) return false;
  if (validUntil && (!isValidDate(validUntil) || Date.parse(validUntil) < now)) return false;
  return true;
}

function findApprovedMatches(query, entries, now) {
  const normalizedQuery = normalize(query);
  if (!Array.isArray(entries) || !normalizedQuery) return [];

  return entries
    .filter((entry) => isApprovedAndCurrent(entry, now))
    .map((entry) => {
      const terms = [
        ...(Array.isArray(entry.keywords) ? entry.keywords : []),
        entry.title
      ].map(normalize).filter(Boolean);
      const score = terms.reduce((total, term) => (
        normalizedQuery.includes(term) || term.includes(normalizedQuery) ? total + 1 : total
      ), 0);
      return { entry, score };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ entry }) => entry);
}

function findApprovedEntry(query, language, entries, now) {
  return findApprovedMatches(query, entries, now)
    .find((entry) => typeof entry.content?.[language] === 'string' && entry.content[language].trim()) || null;
}

function findApprovedEntryById(id, entries, now) {
  if (!Array.isArray(entries)) return null;
  return entries.find((entry) => entry.id === id && isApprovedAndCurrent(entry, now)) || null;
}

function getSuggestedPages(query, language) {
  const normalizedQuery = normalize(query);
  return PAGE_LINKS
    .filter((page) => includesAnyLocale(normalizedQuery, page.terms))
    .map((page) => ({ id: page.id, href: page.href, label: page.labels[language] }));
}

function getTopicLinks(topic, language) {
  return topic.pageIds
    .map((id) => PAGE_LINKS.find((page) => page.id === id))
    .filter(Boolean)
    .map((page) => ({ id: page.id, href: page.href, label: page.labels[language] }));
}

function getTopicReply(query, language, entries, copy) {
  const topic = TOPIC_GUIDES.find((candidate) => includesAnyLocale(query, candidate.terms));
  if (!topic) return null;

  const approvedEntry = findApprovedMatches(query, entries, Date.now()).find((entry) => (
    topic.categories.includes(entry.category)
    && typeof entry.content?.[language] === 'string'
    && entry.content[language].trim()
  ));
  const links = getTopicLinks(topic, language);
  if (!approvedEntry) return { text: copy[topic.copyKey], links };

  const sources = approvedEntry.sources
    .filter((source) => source?.title && isValidDate(source.checkedAt))
    .map((source) => getSourceTitle(source, language));
  const approvedLinks = getApprovedLinks(approvedEntry, language);
  return {
    text: approvedEntry.content[language].trim(),
    links: [...approvedLinks, ...links]
      .filter((link, index, list) => list.findIndex((item) => item.href === link.href) === index),
    sources
  };
}

function getApprovedLinks(entry, language, kind) {
  if (!Array.isArray(entry?.links)) return [];
  return entry.links
    .filter((link) => (!kind || link.kind === kind) && typeof link?.href === 'string' && (
      (link.href.startsWith('/') && !link.href.startsWith('//'))
      || /^https:\/\//i.test(link.href)
    ))
    .map((link, index) => ({
      id: `knowledge-${entry.id}-${index}`,
      href: link.href,
      label: typeof link.label === 'string' ? link.label : link.label?.[language],
      kind: link.kind,
      external: /^https:\/\//i.test(link.href)
    }))
    .filter((link) => link.label);
}

function getFallbackContactLink(language) {
  const contact = PAGE_LINKS.find((page) => page.id === 'contact');
  return { id: contact.id, href: contact.href, label: contact.labels[language] };
}

function getDocumentReply(query, language, entries, copy) {
  const matchingEntries = findApprovedMatches(query, entries, Date.now());
  const approvedDocuments = matchingEntries
    .map((entry) => ({
      entry,
      links: getApprovedLinks(entry, language, 'download')
    }))
    .filter(({ links }) => links.length > 0);

  if (approvedDocuments.length > 0) {
    const links = approvedDocuments.flatMap(({ links }) => links);
    const sources = [...new Set(approvedDocuments.flatMap(({ entry }) => (
      entry.sources
        .filter((source) => source?.title && isValidDate(source.checkedAt))
        .map((source) => getSourceTitle(source, language))
    )))];
    return {
      text: copy.documentLinksAvailable,
      links: links.filter((link, index, list) => list.findIndex((item) => item.href === link.href) === index),
      sources
    };
  }

  const suggestedPages = getSuggestedPages(query, language);
  return {
    text: copy.documentUnavailable,
    links: suggestedPages.length > 0 ? suggestedPages : [getFallbackContactLink(language)]
  };
}

function getUploadPurpose(query) {
  return Object.keys(UPLOAD_PURPOSE_TERMS).find((purpose) => (
    includesAnyLocale(query, UPLOAD_PURPOSE_TERMS[purpose])
  )) || 'other';
}

function isUploadGuideRequest(query) {
  const hasUploadAction = includesAnyLocale(query, UPLOAD_ACTION_TERMS);
  const isFileSubmission = includesAnyLocale(query, SUBMIT_FILE_TERMS)
    && includesAnyLocale(query, UPLOAD_FILE_TARGET_TERMS);
  const isUploadRuleQuestion = includesAnyLocale(query, UPLOAD_RULE_QUERY_TERMS);
  return hasUploadAction || isFileSubmission || isUploadRuleQuestion;
}

function getUploadDestinationText(rule, copy) {
  if (!rule) return copy.uploadDestinationUnknown;
  if (rule.accessScope === 'admin') return copy.uploadAdminOnly;
  if (rule.accessScope === 'not_available') return copy.uploadNoPublicMethod;
  return copy.uploadUsePage;
}

function formatUploadSize(maxSizeBytes, copy) {
  if (!Number.isFinite(maxSizeBytes) || maxSizeBytes <= 0) return copy.uploadSizeUnknown;
  const sizeInMegabytes = maxSizeBytes / (1024 * 1024);
  const formattedSize = Number.isInteger(sizeInMegabytes)
    ? String(sizeInMegabytes)
    : sizeInMegabytes.toFixed(2);
  return `${formattedSize} MB`;
}

function getUploadReply(query, language, entries, copy) {
  const purpose = getUploadPurpose(query);
  const entryIds = {
    receipt: 'payment-receipt-upload-rules',
    gallery: 'public-gallery-upload-rules',
    exam: 'exam-circular-upload-rules',
    admission: 'public-admission-document-upload-availability'
  };
  const entry = entryIds[purpose]
    ? findApprovedEntryById(entryIds[purpose], entries, Date.now())
    : null;
  const rule = entry?.uploadGuidance;
  const acceptedFormats = rule?.acceptedFormats?.[language];
  const fileRule = rule && acceptedFormats
    ? copy.uploadFileRule
      .replace('{formats}', acceptedFormats)
      .replace('{size}', formatUploadSize(rule.maxSizeBytes, copy))
    : copy.uploadRuleUnknown;

  const steps = [
    { title: copy.uploadSteps[0], detail: rule?.purpose?.[language] || copy.uploadPurposeUnknown },
    { title: copy.uploadSteps[1], detail: getUploadDestinationText(rule, copy) },
    {
      title: copy.uploadSteps[2],
      detail: [fileRule, rule?.notes?.[language]].filter(Boolean).join(' ')
    },
    { title: copy.uploadSteps[3], detail: copy.uploadConsent },
    { title: copy.uploadSteps[4], detail: copy.uploadValidation },
    { title: copy.uploadSteps[5], detail: copy.uploadAccess },
    {
      title: copy.uploadSteps[6],
      detail: [copy.uploadConfirmation, purpose === 'receipt' ? rule?.notes?.[language] : ''].filter(Boolean).join(' ')
    },
    {
      title: copy.uploadSteps[7],
      detail: [
        copy.uploadNextSteps,
        purpose === 'gallery' ? rule?.notes?.[language] : ''
      ].filter(Boolean).join(' ')
    }
  ];

  const links = entry ? getApprovedLinks(entry, language, 'page') : [];
  return {
    text: copy.uploadIntro,
    steps,
    warning: copy.uploadSensitiveWarning,
    links: links.length > 0 ? links : [getFallbackContactLink(language)],
    sources: entry?.sources
      .filter((source) => source?.title && isValidDate(source.checkedAt))
      .map((source) => getSourceTitle(source, language)) || []
  };
}

export function getCollegeDostReply(query, language, approvedKnowledge = getCollegeKnowledgeStore().approvedKnowledge) {
  const selectedLanguage = COPY[language] ? language : 'en';
  const copy = COPY[selectedLanguage];
  const pageLinks = getSuggestedPages(query, selectedLanguage);
  const isStatusQuery = includesAnyLocale(query, STATUS_QUERY_TERMS);
  const isIndividualResultQuery = includesAnyLocale(query, INDIVIDUAL_RESULT_QUERY_TERMS);

  if (isStatusQuery || isIndividualResultQuery) {
    const statusPageIds = isIndividualResultQuery
      ? ['examination', 'contact']
      : ['apply', 'payment', 'merit', 'contact'];
    const statusPageLinks = PAGE_LINKS
      .filter((page) => statusPageIds.includes(page.id))
      .map((page) => ({ id: page.id, href: page.href, label: page.labels[selectedLanguage] }));
    return {
      text: isIndividualResultQuery ? copy.resultStatusUnverified : copy.statusUnverified,
      links: pageLinks.length > 0 ? pageLinks : statusPageLinks
    };
  }

  if (isUploadGuideRequest(query)) {
    return getUploadReply(query, selectedLanguage, approvedKnowledge, copy);
  }

  if (includesAnyLocale(query, DOCUMENT_QUERY_TERMS)) {
    return getDocumentReply(query, selectedLanguage, approvedKnowledge, copy);
  }

  const topicReply = getTopicReply(query, selectedLanguage, approvedKnowledge, copy);
  if (topicReply) return topicReply;

  const entry = findApprovedEntry(query, selectedLanguage, approvedKnowledge, Date.now());
  if (entry) {
    const sources = entry.sources
      .filter((source) => source?.title && isValidDate(source.checkedAt))
      .map((source) => getSourceTitle(source, selectedLanguage));
    const links = [...getApprovedLinks(entry, selectedLanguage), ...pageLinks];
    return {
      text: entry.content[selectedLanguage].trim(),
      links: links.filter((link, index, list) => list.findIndex((item) => item.href === link.href) === index),
      sources
    };
  }

  const suggestedLinks = pageLinks.length > 0
    ? pageLinks
    : [getFallbackContactLink(selectedLanguage)];

  return {
    text: copy.unverified,
    links: suggestedLinks
  };
}

export function getGuideCopy(language) {
  return COPY[language] || COPY.en;
}

export function getQuickLinks(language) {
  const selectedLanguage = COPY[language] ? language : 'en';
  return PAGE_LINKS.map((page) => ({
    id: page.id,
    href: page.href,
    label: page.labels[selectedLanguage]
  }));
}
