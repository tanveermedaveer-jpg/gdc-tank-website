import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, ArrowRight, BookOpen, Check, CheckCircle2, ClipboardCheck,
  FileText, Globe, GraduationCap, ShieldCheck, UserRound, Wallet
} from 'lucide-react';
import { getPaymentSettings, publicFileRequest, subscribePaymentSettings } from '../lib/adminApi.js';
import { isValidTrxId, normalizeTrxId } from '../lib/paymentConfig';

const BS_PROGRAMS = [
  'BS Computer Science',
  'BS Chemistry',
  'BS Physics',
  'BS English',
  'BS Political Science',
  'BS Zoology / Botany',
  'BS Mathematics'
];

const INTERMEDIATE_PROGRAMS = [
  'F.A (Arts & Humanities)',
  'F.Sc Pre-Medical',
  'F.Sc Pre-Engineering',
  'ICS (Computer Science)'
];

const createInitialFormData = () => ({
  programType: 'BS Program (4-Year)',
  program: 'BS Computer Science',
  quota: 'Open Merit',
  studyGroup: 'Computer Science',
  shift: 'Morning',
  studentName: '',
  fatherName: '',
  email: '',
  dob: '',
  gender: 'Male',
  cnic: '',
  fatherCnic: '',
  mobile: '',
  whatsapp: '',
  domicile: '',
  address: '',
  matricMarks: '',
  matricTotal: '1100',
  matricYear: '2025',
  matricBoard: 'BISE DI Khan',
  intermediateMarks: '',
  intermediateTotal: '1100',
  intermediateYear: '2026',
  intermediateBoard: 'BISE DI Khan',
  paymentMethod: 'EasyPaisa',
  trxId: ''
});

const getStudyGroupForProgram = (program, isIntermediate) => {
  const label = program.toLowerCase();
  if (label.includes('pre-medical')) return 'Pre-Medical';
  if (label.includes('pre-engineering')) return 'Pre-Engineering';
  if (label.startsWith('f.a')) return 'Humanities';
  if (label.startsWith('ics') || label.includes('computer science')) return 'Computer Science';
  if (label.includes('chemistry') || label.includes('zoology') || label.includes('botany')) return 'Natural Sciences';
  if (label.includes('physics')) return 'Physical Sciences';
  if (label.includes('mathematics')) return 'Mathematics';
  if (label.includes('english') || label.includes('political science')) return 'Humanities';
  return isIntermediate ? 'Pre-Medical' : 'Computer Science';
};

const formatAmount = (amount) => `Rs ${Number(amount || 0).toLocaleString()}`;

const translations = {
  en: {
    title: 'Online Admission Application Portal',
    session: 'Academic Session 2026-27 · Intermediate & BS Programs',
    formTitle: 'Student Registration Form',
    formSubtitle: 'Complete each step to submit your application.',
    progress: ['Program & Quota', 'Personal Info', 'Academic Record', 'Fee Details', 'Review & Submit'],
    stepCount: 'Step',
    of: 'of',
    next: 'Save & Continue',
    back: 'Back',
    submit: 'Submit Application',
    submitting: 'Submitting application...',
    level: 'Program Level',
    bsLevel: 'BS Program (4-Year)',
    intermediateLevel: 'Intermediate (F.A / F.Sc / ICS)',
    discipline: 'Discipline / Major',
    studyGroup: 'Study Group',
    shift: 'Shift',
    quota: 'Admission Quota',
    openMerit: 'Open Merit',
    reserved: 'Reserved Quota (subject to policy)',
    morning: 'Morning',
    evening: 'Evening',
    personal: 'Personal Information',
    studentName: "Student's Full Name",
    studentNamePlaceholder: 'Enter your full name',
    fatherName: "Father's Name",
    fatherNamePlaceholder: "Enter father's name",
    email: 'Email Address',
    dob: 'Date of Birth',
    gender: 'Gender',
    male: 'Male',
    female: 'Female',
    cnic: 'Student CNIC / B-Form',
    fatherCnic: 'Father CNIC',
    cnicPlaceholder: '12101-1234567-1',
    mobile: 'Active Mobile Number',
    mobilePlaceholder: '03001234567',
    whatsapp: 'WhatsApp Number',
    domicile: 'Domicile District',
    domicilePlaceholder: 'e.g. Tank',
    address: 'Postal Address',
    addressPlaceholder: 'House, street, area, city',
    academic: 'Academic Record',
    matricRecord: 'Matriculation Record',
    intermediateRecord: 'Intermediate Record (required for BS)',
    obtainedMarks: 'Obtained Marks',
    totalMarks: 'Total Marks',
    passingYear: 'Passing Year',
    board: 'Board',
    feeDetails: 'Application Fee Details',
    feeLabel: 'Application processing fee',
    sessionLabel: 'Academic session',
    method: 'Payment Method',
    easypaisa: 'EasyPaisa',
    transaction: 'Transaction ID (TRX ID)',
    transactionPlaceholder: 'Enter the 11-digit transaction ID, or leave it blank until payment submission.',
    transactionHelp: "If you've already paid, enter the transaction ID. Otherwise, leave it blank and continue to the payment portal after submitting.",
    account: 'Payment account',
    reviewIntro: 'Review your details. Use Edit to return to any step before submitting.',
    programSummary: 'Program & Quota',
    personalSummary: 'Personal Information',
    academicSummary: 'Academic Record',
    feeSummary: 'Fee Details',
    edit: 'Edit',
    noValue: 'Not provided',
    guidelines: 'Admission Guidelines',
    guideline1: 'Ensure personal and academic records match your original board documents.',
    guideline2: 'Merit is calculated from the marks entered in your academic record.',
    guideline3: 'Keep your Student ID safe for merit-list checks and status updates.',
    needHelp: 'Need help?',
    helpText: 'Contact the college helpdesk or call:',
    language: 'Language',
    english: 'English',
    urdu: 'اردو',
    groupMedical: 'Pre-Medical',
    groupEngineering: 'Pre-Engineering',
    groupComputer: 'Computer Science',
    groupHumanities: 'Humanities',
    groupNatural: 'Natural Sciences',
    groupPhysical: 'Physical Sciences',
    groupMath: 'Mathematics',
    validationMarks: 'Obtained marks cannot be greater than total marks.',
    validationTransaction: 'Enter the exact 11-digit transaction ID, or leave it blank.',
    accountConfirmation: 'I confirm I reviewed the official EasyPaisa account details above and understand payment remains pending until Admin verification.',
    accountConfirmationRequired: 'Confirm the official payment account and pending verification terms to continue.',
    required: 'Please complete the required fields in this step.'
  },
  ur: {
    title: 'آن لائن داخلہ درخواست پورٹل',
    session: 'تعلیمی سال 2026-27 · انٹرمیڈیٹ اور BS پروگرامز',
    formTitle: 'طالب علم کا رجسٹریشن فارم',
    formSubtitle: 'درخواست جمع کرانے کے لیے ہر مرحلہ مکمل کریں۔',
    progress: ['پروگرام اور کوٹہ', 'ذاتی معلومات', 'تعلیمی ریکارڈ', 'فیس کی تفصیلات', 'جائزہ اور جمع کروائیں'],
    stepCount: 'مرحلہ',
    of: 'از',
    next: 'محفوظ کریں اور جاری رکھیں',
    back: 'واپس',
    submit: 'درخواست جمع کروائیں',
    submitting: 'درخواست جمع ہو رہی ہے...',
    level: 'پروگرام کی سطح',
    bsLevel: 'BS پروگرام (4 سالہ)',
    intermediateLevel: 'انٹرمیڈیٹ (F.A / F.Sc / ICS)',
    discipline: 'ڈسپلن / میجر',
    studyGroup: 'مطالعہ گروپ',
    shift: 'شفٹ',
    quota: 'داخلہ کوٹہ',
    openMerit: 'اوپن میرٹ',
    reserved: 'مختص کوٹہ (پالیسی کے مطابق)',
    morning: 'صبح',
    evening: 'شام',
    personal: 'ذاتی معلومات',
    studentName: 'طالب علم کا پورا نام',
    studentNamePlaceholder: 'اپنا پورا نام درج کریں',
    fatherName: 'والد کا نام',
    fatherNamePlaceholder: 'والد کا نام درج کریں',
    dob: 'تاریخ پیدائش',
    gender: 'جنس',
    male: 'مرد',
    female: 'عورت',
    cnic: 'طالب علم کا شناختی کارڈ / بے فارم',
    fatherCnic: 'والد کا شناختی کارڈ',
    cnicPlaceholder: '12101-1234567-1',
    email: 'ای میل ایڈریس',
    mobile: 'فعال موبائل نمبر',
    mobilePlaceholder: '03001234567',
    whatsapp: 'واٹس ایپ نمبر',
    domicile: 'ڈومیسائل ضلع',
    domicilePlaceholder: 'مثلاً ٹانک',
    address: 'پوسٹل پتہ',
    addressPlaceholder: 'مکان، گلی، علاقہ، شہر',
    academic: 'تعلیمی ریکارڈ',
    matricRecord: 'میٹرک کا ریکارڈ',
    intermediateRecord: 'انٹرمیڈیٹ کا ریکارڈ (BS کے لیے ضروری)',
    obtainedMarks: 'حاصل کردہ نمبر',
    totalMarks: 'کل نمبر',
    passingYear: 'پاسنگ سال',
    board: 'بورڈ',
    feeDetails: 'داخلہ فیس کی تفصیلات',
    feeLabel: 'درخواست پراسیسنگ فیس',
    sessionLabel: 'تعلیمی سال',
    method: 'ادائیگی کا طریقہ',
    easypaisa: 'ایزی پیسہ',
    transaction: 'ٹرانزیکشن آئی ڈی (TRX ID)',
    transactionPlaceholder: '8 سے 11 ہندسوں کی آئی ڈی درج کریں',
    transactionHelp: 'اگر آپ فیس ادا کر چکے ہیں تو ٹرانزیکشن آئی ڈی درج کریں۔ ورنہ خالی چھوڑ کر درخواست کے بعد ادائیگی پورٹل پر جائیں۔',
    account: 'ادائیگی اکاؤنٹ',
    reviewIntro: 'تفصیلات کا جائزہ لیں۔ جمع کروانے سے پہلے کسی مرحلے میں ترمیم کریں۔',
    programSummary: 'پروگرام اور کوٹہ',
    personalSummary: 'ذاتی معلومات',
    academicSummary: 'تعلیمی ریکارڈ',
    feeSummary: 'فیس کی تفصیلات',
    edit: 'ترمیم',
    noValue: 'درج نہیں',
    guidelines: 'داخلہ کے رہنما خطوط',
    guideline1: 'یقینی بنائیں کہ ذاتی اور تعلیمی ریکارڈ اصل بورڈ دستاویزات سے مطابقت رکھتے ہوں۔',
    guideline2: 'میرٹ کا حساب تعلیمی ریکارڈ میں درج نمبروں کی بنیاد پر کیا جاتا ہے۔',
    guideline3: 'میرٹ لسٹ اور اسٹیٹس اپ ڈیٹس کے لیے اپنی اسٹوڈنٹ آئی ڈی محفوظ رکھیں۔',
    needHelp: 'مدد چاہیے؟',
    helpText: 'کالج ہیلپ ڈیسک سے رابطہ کریں یا کال کریں:',
    language: 'زبان',
    english: 'English',
    urdu: 'اردو',
    groupMedical: 'پری میڈیکل',
    groupEngineering: 'پری انجینئرنگ',
    groupComputer: 'کمپیوٹر سائنس',
    groupHumanities: 'ہیومینیٹیز',
    groupNatural: 'نیچرل سائنسز',
    groupPhysical: 'فزیکل سائنسز',
    groupMath: 'ریاضی',
    validationMarks: 'حاصل کردہ نمبر کل نمبروں سے زیادہ نہیں ہو سکتے۔',
    validationTransaction: '8 سے 11 ہندسوں کی ٹرانزیکشن آئی ڈی درج کریں یا خالی چھوڑیں۔',
    required: 'براہ کرم اس مرحلے کے تمام ضروری خانے پُر کریں۔'
  }
};

const ApplyNow = () => {
  const navigate = useNavigate();
  const formRef = useRef(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [formData, setFormData] = useState(createInitialFormData);
  const [language, setLanguage] = useState('en');
  const [accountConfirmation, setAccountConfirmation] = useState(false);
  const [paymentSettings, setPaymentSettings] = useState(getPaymentSettings);

  useEffect(() => subscribePaymentSettings(setPaymentSettings), []);

  const isUrdu = language === 'ur';
  const isIntermediate = formData.programType.includes('Intermediate');
  const labels = translations[language];
  const accountConfirmationText = labels.accountConfirmation || translations.en.accountConfirmation;
  const accountConfirmationError = labels.accountConfirmationRequired || translations.en.accountConfirmationRequired;
  const payableAmount = Number(isIntermediate ? paymentSettings.interFee : paymentSettings.bsFee);
  const programs = isIntermediate ? INTERMEDIATE_PROGRAMS : BS_PROGRAMS;
  const studyGroups = isIntermediate
    ? [
      { value: 'Pre-Medical', label: labels.groupMedical },
      { value: 'Pre-Engineering', label: labels.groupEngineering },
      { value: 'Computer Science', label: labels.groupComputer },
      { value: 'Humanities', label: labels.groupHumanities }
    ]
    : [
      { value: 'Computer Science', label: labels.groupComputer },
      { value: 'Natural Sciences', label: labels.groupNatural },
      { value: 'Physical Sciences', label: labels.groupPhysical },
      { value: 'Humanities', label: labels.groupHumanities },
      { value: 'Mathematics', label: labels.groupMath }
    ];

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((current) => {
      if (name === 'programType') {
        const nextIsIntermediate = value.includes('Intermediate');
        const program = nextIsIntermediate ? INTERMEDIATE_PROGRAMS[1] : BS_PROGRAMS[0];
        return {
          ...current,
          programType: value,
          program,
          studyGroup: getStudyGroupForProgram(program, nextIsIntermediate)
        };
      }
      if (name === 'program') {
        return {
          ...current,
          program: value,
          studyGroup: getStudyGroupForProgram(value, isIntermediate)
        };
      }
      return { ...current, [name]: value };
    });
  };

  const handleContinue = () => {
    setSubmitError('');
    if (!formRef.current?.reportValidity()) return;

    if (currentStep === 3) {
      const marksObtained = Number(isIntermediate ? formData.matricMarks : formData.intermediateMarks);
      const marksTotal = Number(isIntermediate ? formData.matricTotal : formData.intermediateTotal);
      if (marksObtained > marksTotal) {
        setSubmitError(labels.validationMarks);
        return;
      }
    }

    if (currentStep === 4 && formData.trxId.trim() && !isValidTrxId(formData.trxId)) {
      setSubmitError(labels.validationTransaction);
      return;
    }
    if (currentStep === 4 && !accountConfirmation) {
      setSubmitError(accountConfirmationError);
      return;
    }

    setCurrentStep((step) => Math.min(step + 1, 5));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBack = () => {
    setSubmitError('');
    setCurrentStep((step) => Math.max(step - 1, 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (currentStep < 5) {
      handleContinue();
      return;
    }
    if (!accountConfirmation) {
      setSubmitError(accountConfirmationError);
      setCurrentStep(4);
      return;
    }

    setLoading(true);
    setSubmitError('');

    const uuid = crypto.randomUUID();
    const studentId = `CASDCT-${new Date().getFullYear()}-${uuid.slice(0, 8).toUpperCase()}`;
    const marksObtained = Number(isIntermediate ? formData.matricMarks : formData.intermediateMarks);
    const marksTotal = Number(isIntermediate ? formData.matricTotal : formData.intermediateTotal);
    const transactionId = normalizeTrxId(formData.trxId);
    const applicant = {
      studentId,
      studentName: formData.studentName,
      program: formData.program || formData.programType,
      programType: formData.programType,
      trxId: transactionId
    };

    try {
      const applicationResult = await publicFileRequest('public.admission.submit', {
        applicationId: studentId,
        ...formData,
        session: '2026-27',
        feeAmount: transactionId ? payableAmount : '',
        paymentStatus: 'Pending Admin Verification',
        feeVerified: false,
        programLevel: isIntermediate ? 'Intermediate' : 'BS',
        marksObtained,
        marksTotal,
        quota: formData.quota
      });
      applicant.applicationDbId = applicationResult.applicationDbId;

      try {
        sessionStorage.setItem('casdct_current_applicant', JSON.stringify(applicant));
      } catch (storageError) {
        console.warn('Unable to save the current applicant to session storage:', storageError);
      }

      navigate('/payment-gateway', {
        state: {
          ...applicant,
          programLevel: isIntermediate ? 'Intermediate' : 'BS'
        }
      });
    } catch (error) {
      console.error('Unable to submit online admission application:', error);
      setSubmitError(error.message || 'Unable to submit your application. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fieldClass = 'mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 shadow-sm outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100';
  const labelClass = 'block text-xs font-bold text-slate-600 dark:text-slate-300';
  const stepTitles = labels.progress;
  const stepIcons = [GraduationCap, UserRound, BookOpen, Wallet, ClipboardCheck];
  const summaryValue = (value) => value || labels.noValue;

  const renderTextField = (name, label, options = {}) => (
    <label className={labelClass} key={name}>
      {label}
      <input
        className={fieldClass}
        name={name}
        type={options.type || 'text'}
        value={formData[name]}
        onChange={handleChange}
        placeholder={options.placeholder || ''}
        required={options.required !== false}
        inputMode={options.inputMode}
        min={options.min}
        max={options.max}
      />
    </label>
  );

  const renderAcademicFields = (prefix) => {
    const isMatric = prefix === 'matric';
    const title = isMatric ? labels.matricRecord : labels.intermediateRecord;
    const marksName = isMatric ? 'matricMarks' : 'intermediateMarks';
    const totalName = isMatric ? 'matricTotal' : 'intermediateTotal';
    const yearName = isMatric ? 'matricYear' : 'intermediateYear';
    const boardName = isMatric ? 'matricBoard' : 'intermediateBoard';

    return (
      <section key={prefix} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900/70 sm:p-5">
        <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-teal-900 dark:text-teal-200">
          <FileText className="h-4 w-4" />{title}
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {renderTextField(marksName, labels.obtainedMarks, { type: 'number', min: 0, max: formData[totalName], inputMode: 'numeric' })}
          {renderTextField(totalName, labels.totalMarks, { type: 'number', min: 1, inputMode: 'numeric' })}
          {renderTextField(yearName, labels.passingYear, { type: 'number', min: 1990, max: new Date().getFullYear() })}
          {renderTextField(boardName, labels.board)}
        </div>
      </section>
    );
  };

  const renderSummarySection = (step, title, rows) => (
    <section key={step} className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="font-bold text-slate-900 dark:text-white">{title}</h3>
        <button type="button" onClick={() => setCurrentStep(step)} className="rounded-lg px-3 py-1.5 text-xs font-bold text-teal-700 transition hover:bg-teal-50 dark:text-teal-300 dark:hover:bg-teal-950/40">
          {labels.edit}
        </button>
      </div>
      <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{label}</dt>
            <dd className="mt-1 break-words text-sm font-medium text-slate-700 dark:text-slate-200">{summaryValue(value)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );

  return (
    <div className={`min-h-screen bg-slate-50 font-sans text-slate-800 dark:bg-slate-950 dark:text-slate-100 ${isUrdu ? 'font-serif' : ''}`} dir={isUrdu ? 'rtl' : 'ltr'}>
      <header className="relative overflow-hidden bg-gradient-to-br from-[#082f3d] via-[#0a3345] to-[#0f766e] px-4 py-9 text-white shadow-lg sm:py-12">
        <div className="absolute -right-20 -top-32 h-72 w-72 rounded-full bg-teal-300/10 blur-3xl" />
        <div className="absolute -bottom-36 -left-16 h-72 w-72 rounded-full bg-amber-300/10 blur-3xl" />
        <div className="relative mx-auto max-w-7xl text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-teal-200/20 bg-white/10 text-amber-300 shadow-inner">
            <GraduationCap className="h-6 w-6" />
          </div>
          <p className="text-[10px] font-extrabold uppercase tracking-[.24em] text-teal-200">{labels.session}</p>
          <h1 className="mt-3 font-serif text-3xl font-extrabold tracking-tight sm:text-4xl">{labels.title}</h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-teal-50/80">{labels.formSubtitle}</p>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <div className="grid items-start gap-6 lg:grid-cols-12 lg:gap-8">
          <section className="min-w-0 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6 lg:col-span-8 lg:p-8">
            <div className="mb-6 flex items-start gap-3 border-b border-slate-100 pb-5 dark:border-slate-800">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300">
                <ClipboardCheck className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-serif text-lg font-extrabold text-slate-900 dark:text-white">{labels.formTitle}</h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{labels.formSubtitle}</p>
              </div>
            </div>

            <div className="relative mb-8" aria-label="Application progress">
              <div className="absolute inset-x-5 top-4 h-0.5 bg-slate-200 dark:bg-slate-700">
                <div className="h-full bg-teal-600 transition-all duration-300" style={{ width: `${((currentStep - 1) / 4) * 100}%` }} />
              </div>
              <ol className="relative flex justify-between gap-1">
                {stepTitles.map((title, index) => {
                  const step = index + 1;
                  const completed = currentStep > step;
                  const active = currentStep === step;
                  const Icon = stepIcons[index];
                  return (
                    <li key={title} aria-current={active ? 'step' : undefined} className="z-10 flex min-w-0 flex-1 flex-col items-center text-center">
                      <span className={`flex h-8 w-8 items-center justify-center rounded-full border-2 transition-colors ${completed ? 'border-teal-700 bg-teal-700 text-white' : active ? 'border-teal-700 bg-white text-teal-700 ring-4 ring-teal-100 dark:bg-slate-900 dark:ring-teal-950' : 'border-slate-300 bg-white text-slate-400 dark:border-slate-600 dark:bg-slate-900'}`}>
                        {completed ? <Check className="h-4 w-4" /> : <Icon className="h-3.5 w-3.5" />}
                      </span>
                      <span className={`mt-2 hidden max-w-24 text-[10px] font-bold leading-tight sm:block ${active ? 'text-teal-800 dark:text-teal-300' : completed ? 'text-slate-700 dark:text-slate-300' : 'text-slate-400'}`}>
                        {title}
                      </span>
                      <span className={`mt-2 text-[10px] font-bold sm:hidden ${active ? 'text-teal-800 dark:text-teal-300' : 'text-slate-400'}`}>{step}</span>
                    </li>
                  );
                })}
              </ol>
            </div>

            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-teal-700 dark:text-teal-300">{labels.stepCount} {currentStep} {labels.of} 5</p>
                <h2 className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">{stepTitles[currentStep - 1]}</h2>
              </div>
              <span className="rounded-full bg-teal-50 px-3 py-1.5 text-[10px] font-bold text-teal-800 dark:bg-teal-950/50 dark:text-teal-300">
                {currentStep}/5
              </span>
            </div>

            <form ref={formRef} onSubmit={handleSubmit} className="space-y-5">
              {currentStep === 1 && (
                <div className="rounded-2xl border border-teal-100 bg-gradient-to-br from-teal-50/80 to-white p-4 dark:border-slate-700 dark:from-slate-800 dark:to-slate-900 sm:p-6">
                  <div className="mb-5 flex items-center gap-2 text-teal-800 dark:text-teal-200">
                    <GraduationCap className="h-5 w-5" />
                    <h3 className="text-sm font-extrabold">{labels.progress[0]}</h3>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className={labelClass}>
                      {labels.level}
                      <select name="programType" value={formData.programType} onChange={handleChange} className={fieldClass} required>
                        <option value="Intermediate Program (F.Sc / F.A / ICS)">{labels.intermediateLevel}</option>
                        <option value="BS Program (4-Year)">{labels.bsLevel}</option>
                      </select>
                    </label>
                    <label className={labelClass}>
                      {labels.discipline}
                      <select name="program" value={formData.program} onChange={handleChange} className={fieldClass} required>
                        {programs.map((program) => <option key={program} value={program}>{program}</option>)}
                      </select>
                    </label>
                    <label className={labelClass}>
                      {labels.studyGroup}
                      <select name="studyGroup" value={formData.studyGroup} onChange={handleChange} className={fieldClass} required>
                        {studyGroups.map((group) => <option key={group.value} value={group.value}>{group.label}</option>)}
                      </select>
                    </label>
                    <label className={labelClass}>
                      {labels.shift}
                      <select name="shift" value={formData.shift} onChange={handleChange} className={fieldClass} required>
                        <option value="Morning">{labels.morning}</option>
                        <option value="Evening">{labels.evening}</option>
                      </select>
                    </label>
                    <label className={labelClass}>
                      {labels.quota}
                      <select name="quota" value={formData.quota} onChange={handleChange} className={fieldClass} required>
                        <option value="Open Merit">{labels.openMerit}</option>
                        <option value="Reserved Quota">{labels.reserved}</option>
                      </select>
                    </label>
                  </div>
                </div>
              )}

              {currentStep === 2 && (
                <section className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/50 sm:p-6">
                  <div className="mb-5 flex items-center gap-2 text-teal-800 dark:text-teal-200">
                    <UserRound className="h-5 w-5" />
                    <h3 className="text-sm font-extrabold">{labels.personal}</h3>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {renderTextField('studentName', labels.studentName, { placeholder: labels.studentNamePlaceholder })}
                    {renderTextField('fatherName', labels.fatherName, { placeholder: labels.fatherNamePlaceholder })}
                    {renderTextField('email', labels.email, { type: 'email', placeholder: 'name@example.com' })}
                    {renderTextField('dob', labels.dob, { type: 'date' })}
                    <label className={labelClass}>
                      {labels.gender}
                      <select name="gender" value={formData.gender} onChange={handleChange} className={fieldClass} required>
                        <option value="Male">{labels.male}</option>
                        <option value="Female">{labels.female}</option>
                      </select>
                    </label>
                    {renderTextField('cnic', labels.cnic, { placeholder: labels.cnicPlaceholder, inputMode: 'numeric' })}
                    {renderTextField('fatherCnic', labels.fatherCnic, { placeholder: labels.cnicPlaceholder, inputMode: 'numeric' })}
                    {renderTextField('mobile', labels.mobile, { placeholder: labels.mobilePlaceholder, type: 'tel', inputMode: 'tel' })}
                    {renderTextField('whatsapp', labels.whatsapp, { placeholder: labels.mobilePlaceholder, type: 'tel', inputMode: 'tel', required: false })}
                    {renderTextField('domicile', labels.domicile, { placeholder: labels.domicilePlaceholder })}
                    {renderTextField('address', labels.address, { placeholder: labels.addressPlaceholder })}
                  </div>
                </section>
              )}

              {currentStep === 3 && (
                <section className="space-y-4">
                  {renderAcademicFields('matric')}
                  {!isIntermediate && renderAcademicFields('intermediate')}
                  <p className="rounded-xl border border-sky-100 bg-sky-50 px-4 py-3 text-xs leading-5 text-sky-800 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-200">
                    {isIntermediate ? labels.matricRecord : labels.intermediateRecord}
                  </p>
                </section>
              )}

              {currentStep === 4 && (
                <section className="space-y-5">
                  <div className="rounded-2xl bg-gradient-to-br from-emerald-950 to-teal-800 p-5 text-white sm:p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-teal-200">{labels.sessionLabel} 2026-27</p>
                        <h3 className="mt-2 text-base font-bold">{labels.feeLabel}</h3>
                        <p className="mt-1 text-xs text-teal-100">{formData.program}</p>
                      </div>
                      <Wallet className="h-6 w-6 shrink-0 text-amber-300" />
                    </div>
                    <p className="mt-5 text-3xl font-extrabold">{formatAmount(payableAmount)}</p>
                    <p className="mt-1 text-[10px] text-teal-100">{isIntermediate ? labels.intermediateLevel : labels.bsLevel}</p>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className={labelClass}>
                      {labels.method}
                      <select name="paymentMethod" value={formData.paymentMethod} onChange={handleChange} className={fieldClass} required>
                        <option value="EasyPaisa">{labels.easypaisa}</option>
                      </select>
                    </label>
                    <label className={labelClass}>
                      {labels.transaction}
                      <input
                        className={fieldClass}
                        name="trxId"
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]{11}"
                        maxLength={11}
                        value={formData.trxId}
                        onChange={(event) => setFormData((current) => ({ ...current, trxId: normalizeTrxId(event.target.value) }))}
                        placeholder={labels.transactionPlaceholder}
                        aria-describedby="transaction-help"
                      />
                    </label>
                  </div>
                  <p id="transaction-help" className="rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                    {labels.transactionHelp}
                  </p>
                  <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{labels.account}</p>
                    <p className="mt-1 text-sm font-bold text-slate-800 dark:text-white">{paymentSettings.easypaisaTitle}</p>
                    <p className="mt-1 text-sm font-semibold text-teal-700 dark:text-teal-300">{paymentSettings.easypaisaNumber}</p>
                    {paymentSettings.instructions && <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400">{paymentSettings.instructions}</p>}
                  </div>
                  <label className="flex items-start gap-3 rounded-xl border border-teal-200 bg-teal-50/70 p-4 text-xs leading-5 text-teal-950 dark:border-teal-900 dark:bg-teal-950/30 dark:text-teal-100">
                    <input className="mt-0.5 h-4 w-4 shrink-0 accent-teal-700" type="checkbox" checked={accountConfirmation} onChange={(event) => setAccountConfirmation(event.target.checked)} required />
                    <span>{accountConfirmationText}</span>
                  </label>
                </section>
              )}

              {currentStep === 5 && (
                <div className="space-y-4">
                  <p className="rounded-xl border border-teal-100 bg-teal-50 px-4 py-3 text-xs leading-5 text-teal-900 dark:border-teal-900 dark:bg-teal-950/30 dark:text-teal-200">
                    {labels.reviewIntro}
                  </p>
                  {renderSummarySection(1, labels.programSummary, [
                    [labels.level, isIntermediate ? labels.intermediateLevel : labels.bsLevel],
                    [labels.discipline, formData.program],
                    [labels.studyGroup, studyGroups.find((group) => group.value === formData.studyGroup)?.label || formData.studyGroup],
                    [labels.shift, formData.shift === 'Morning' ? labels.morning : labels.evening],
                    [labels.quota, formData.quota === 'Open Merit' ? labels.openMerit : labels.reserved]
                  ])}
                  {renderSummarySection(2, labels.personalSummary, [
                    [labels.studentName, formData.studentName],
                    [labels.fatherName, formData.fatherName],
                    [labels.dob, formData.dob],
                    [labels.gender, formData.gender === 'Male' ? labels.male : labels.female],
                    [labels.cnic, formData.cnic],
                    [labels.fatherCnic, formData.fatherCnic],
                    [labels.mobile, formData.mobile],
                    [labels.whatsapp, formData.whatsapp],
                    [labels.domicile, formData.domicile],
                    [labels.address, formData.address]
                  ])}
                  {renderSummarySection(3, labels.academicSummary, [
                    [labels.matricRecord, `${formData.matricMarks}/${formData.matricTotal} · ${formData.matricYear} · ${formData.matricBoard}`],
                    ...(!isIntermediate ? [[labels.intermediateRecord, `${formData.intermediateMarks}/${formData.intermediateTotal} · ${formData.intermediateYear} · ${formData.intermediateBoard}`]] : [])
                  ])}
                  {renderSummarySection(4, labels.feeSummary, [
                    [labels.feeLabel, formatAmount(payableAmount)],
                    [labels.method, labels.easypaisa],
                    [labels.transaction, formData.trxId || labels.noValue],
                    [labels.sessionLabel, '2026-27']
                  ])}
                </div>
              )}

              {submitError && (
                <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm font-semibold text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
                  {submitError}
                </p>
              )}

              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
                {currentStep > 1 ? (
                  <button type="button" onClick={handleBack} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
                    <ArrowLeft className="h-4 w-4" />{labels.back}
                  </button>
                ) : <span />}
                {currentStep < 5 ? (
                  <button type="button" onClick={(event) => { event.preventDefault(); handleContinue(); }} className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-6 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-teal-800 focus:outline-none focus:ring-4 focus:ring-teal-500/20">
                    {labels.next}<ArrowRight className="h-4 w-4" />
                  </button>
                ) : (
                  <button type="submit" disabled={loading} className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-6 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-teal-800 disabled:cursor-wait disabled:opacity-60 focus:outline-none focus:ring-4 focus:ring-teal-500/20">
                    <CheckCircle2 className="h-4 w-4" />{loading ? labels.submitting : labels.submit}
                  </button>
                )}
              </div>
            </form>
          </section>

          <aside className="space-y-5 lg:col-span-4">
            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                  <Globe className="h-4 w-4 text-teal-700 dark:text-teal-300" />{labels.language}
                </h2>
                <div className="flex rounded-full bg-slate-100 p-1 dark:bg-slate-800" role="group" aria-label={labels.language}>
                  <button type="button" onClick={() => setLanguage('en')} aria-pressed={!isUrdu} className={`rounded-full px-3 py-1.5 text-[11px] font-bold transition ${!isUrdu ? 'bg-teal-700 text-white shadow' : 'text-slate-600 dark:text-slate-300'}`}>{labels.english}</button>
                  <button type="button" onClick={() => setLanguage('ur')} aria-pressed={isUrdu} className={`rounded-full px-3 py-1.5 text-[11px] font-bold transition ${isUrdu ? 'bg-teal-700 text-white shadow' : 'text-slate-600 dark:text-slate-300'}`}>{labels.urdu}</button>
                </div>
              </div>
              <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
                {isUrdu ? 'فارم کو انگریزی یا اردو زبان میں مکمل کریں۔' : 'Complete the application in English or Urdu.'}
              </p>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:sticky lg:top-6">
              <div className="mb-4 flex items-center gap-2 text-teal-800 dark:text-teal-200">
                <ShieldCheck className="h-5 w-5" />
                <h2 className="text-sm font-extrabold">{labels.guidelines}</h2>
              </div>
              <ol className="space-y-4 text-xs leading-5 text-slate-600 dark:text-slate-300">
                {[labels.guideline1, labels.guideline2, labels.guideline3].map((guideline, index) => (
                  <li key={guideline} className="flex items-start gap-3">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-50 text-[10px] font-extrabold text-teal-700 dark:bg-teal-950/50 dark:text-teal-300">{index + 1}</span>
                    <span>{guideline}</span>
                  </li>
                ))}
              </ol>
              <div className="mt-6 rounded-xl border border-teal-100 bg-teal-50/70 p-4 dark:border-teal-900 dark:bg-teal-950/30">
                <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">{labels.needHelp}</h3>
                <p className="mt-1 text-[11px] leading-5 text-slate-600 dark:text-slate-300">{labels.helpText}</p>
                <a href="tel:+923065927447" className="mt-2 inline-flex font-bold text-teal-800 hover:underline dark:text-teal-300">+92 306 5927447</a>
              </div>
            </section>
          </aside>
        </div>
      </main>
    </div>
  );
};

export default ApplyNow;
