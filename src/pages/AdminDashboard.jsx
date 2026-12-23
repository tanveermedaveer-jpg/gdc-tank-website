import { useState, useEffect, useMemo, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Bell, Search, Users, Clock, Wallet, Check, X, Download, Play, Eye,
  Menu, Settings, HelpCircle, LogOut, LayoutGrid, FileText, CreditCard, ImageIcon,
  GraduationCap, CheckCircle, XCircle, Plus, Trash2, AlertTriangle, ClipboardList, FileUp,
  Moon, Sun, UserCheck, RefreshCw, Edit3,
  Upload, Megaphone, ExternalLink, TrendingUp, TrendingDown, Minus, CalendarDays,
  BarChart3, CircleDollarSign, ShieldCheck, Bot
} from 'lucide-react';

import principalImg from '../assets/principal.jpg';
import collegeDostEmblem from '../assets/college-dost-agent-mark.svg';
import NoticeBoardAdmin from '../components/NoticeBoardAdmin';
import CollegeDostGovernancePanel from '../components/CollegeDostGovernancePanel';
import {
  MAX_CIRCULAR_SIZE_BYTES,
  adminFileRequest,
  adminRequest,
  getAdmissionFeeAmount,
  getLocalFileUrl,
  signOutAdmin,
  subscribeLocalChanges,
  subscribeHomeContent
} from '../lib/adminApi';
import {
  deletePublishedMeritList,
  savePublishedMeritList,
  subscribeAdminAdmissions,
  subscribePublishedMeritLists
} from '../lib/meritLists';
import { COLLEGE_ADDRESS, COLLEGE_PHONE } from '../lib/contactDetails';
import { DEFAULT_HOME_CONTENT } from '../lib/siteContentDefaults';
import { supabase } from '../lib/supabase';
import { auditAdminAction } from '../lib/supabaseData';
import { DEFAULT_PAYMENT_GATEWAY_SETTINGS, isValidTrxId, normalizeTrxId } from '../lib/paymentConfig';

const isVideoMediaFile = (file) => {
  if (!file) return false;
  const name = typeof file === 'string' ? file : file.name || '';
  const type = (file && typeof file === 'object' && file.type) ? file.type : '';
  return type.startsWith('video/') || /\.(mp4|mov|webm|m4v|ogv|avi)$/i.test(name);
};

const isSupportedMediaFile = (file) =>
  [
    'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif',
    'video/mp4', 'video/quicktime', 'video/webm', 'video/x-m4v',
    'video/ogg', 'video/x-msvideo'
  ].includes(file.type);

const getTodayDateValue = () => {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
};

const formatRecordedFeeAmount = (admission) => {
  const amount = getAdmissionFeeAmount(admission);
  return amount === '' ? 'No amount recorded' : `Rs ${Number(amount).toLocaleString()}`;
};

const hasFeeRecord = (admission) => Boolean(
  admission.trxId ||
  admission.feeSlipUrl ||
  admission.feeSlipPath ||
  admission.feeSlipName ||
  getAdmissionFeeAmount(admission) !== ''
);

const getSessionLabel = (admission) =>
  admission.session || admission.academicSession || admission.academic_session || 'Session not specified';

const getDashboardProgramGroup = (program) => {
  const label = String(program || '').trim();
  const normalized = label.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  if ((normalized.startsWith('bs ') || normalized.startsWith('bscs')) && normalized.includes('computer science')) {
    return 'BS Computer Science';
  }
  if (normalized === 'bscs') return 'BS Computer Science';
  if (normalized.includes('pre medical') || normalized.includes('premedical')) return 'F.Sc Pre-Medical';
  if (normalized.includes('pre engineering') || normalized.includes('preengineering')) return 'F.Sc Pre-Engineering';
  if (normalized.startsWith('bs ')) return 'BS Program 4-Year';
  return label || 'Program not specified';
};

const parseDashboardDate = (value) => {
  if (!value) return null;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(value))
    ? new Date(`${value}T00:00:00`)
    : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const getAdmissionDate = (admission) => parseDashboardDate(
  admission.appliedAt || admission.submittedAt || admission.applied_at || admission.submitted_at
);

const getCircularDate = (circular) => parseDashboardDate(
  circular.publish_date || circular.published_at || circular.publishedAt || circular.created_at
);

const formatDashboardDate = (date) => date
  ? date.toLocaleDateString('en-PK', { year: 'numeric', month: 'short', day: 'numeric' })
  : 'Date not recorded';

const formatDashboardAmount = (amount) => `Rs ${Number(amount || 0).toLocaleString()}`;

const getShortProgramLabel = (program) => ({
  'BS Computer Science': 'BS Comp. Sci.',
  'F.Sc Pre-Medical': 'FSc Pre-Med',
  'F.Sc Pre-Engineering': 'FSc Pre-Eng',
  'BS Program 4-Year': 'BS 4-Year'
}[program] || (program.length > 16 ? `${program.slice(0, 13)}...` : program));

const AdmissionsProgramLineChart = ({ data }) => {
  if (!data.length) {
    return <p className="py-12 text-center text-sm text-slate-500">No admission applications are recorded yet.</p>;
  }

  const chartTop = 18;
  const chartBottom = 164;
  const chartLeft = 42;
  const chartRight = 504;
  const maxValue = Math.max(...data.map((item) => item.count), 1);
  const points = data.map((item, index) => ({
    ...item,
    x: data.length === 1 ? (chartLeft + chartRight) / 2 : chartLeft + index * ((chartRight - chartLeft) / (data.length - 1)),
    y: chartBottom - (item.count / maxValue) * (chartBottom - chartTop)
  }));
  const line = points.map((point) => `${point.x},${point.y}`).join(' ');

  return (
    <svg role="img" aria-label="Admission applications by program" viewBox="0 0 520 220" className="w-full">
      {Array.from({ length: 4 }, (_, index) => {
        const ratio = index / 3;
        const y = chartBottom - ratio * (chartBottom - chartTop);
        return (
          <g key={index}>
            <line x1={chartLeft} x2={chartRight} y1={y} y2={y} stroke="currentColor" className="text-slate-200 dark:text-slate-700" strokeDasharray="3 5" />
            <text x={chartLeft - 10} y={y + 4} textAnchor="end" className="fill-slate-400" fontSize="10">
              {Math.round(maxValue * ratio)}
            </text>
          </g>
        );
      })}
      <polyline points={line} fill="none" stroke="#0f766e" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      {points.map((point) => (
        <g key={point.program}>
          <circle cx={point.x} cy={point.y} r="5" fill="#0f766e" stroke="white" strokeWidth="2">
            <title>{point.program}: {point.count} applications</title>
          </circle>
          <text x={point.x} y="190" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400" fontSize="10">
            {getShortProgramLabel(point.program)}
          </text>
        </g>
      ))}
    </svg>
  );
};

const ProgramEnrollmentDonut = ({ data, total }) => {
  if (!data.length) {
    return <p className="py-12 text-center text-sm text-slate-500">Program enrollment will appear when applications are submitted.</p>;
  }

  const circumference = 2 * Math.PI * 42;
  const colors = ['#0f766e', '#f59e0b', '#0284c7', '#8b5cf6', '#e11d48', '#64748b'];
  let offset = 0;

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-center">
      <div className="relative h-40 w-40 shrink-0">
        <svg role="img" aria-label="Applications grouped by program" viewBox="0 0 120 120" className="h-full w-full -rotate-90">
          <circle cx="60" cy="60" r="42" fill="none" stroke="currentColor" className="text-slate-100 dark:text-slate-800" strokeWidth="15" />
          {data.map((item, index) => {
            const length = (item.count / total) * circumference;
            const circle = (
              <circle
                key={item.program}
                cx="60"
                cy="60"
                r="42"
                fill="none"
                stroke={colors[index % colors.length]}
                strokeWidth="15"
                strokeDasharray={`${length} ${circumference - length}`}
                strokeDashoffset={-offset}
              >
                <title>{item.program}: {item.count} applications</title>
              </circle>
            );
            offset += length;
            return circle;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-extrabold text-slate-900 dark:text-white">{total.toLocaleString()}</span>
          <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Applications</span>
        </div>
      </div>
      <ul className="w-full space-y-2 sm:max-w-xs">
        {data.map((item, index) => (
          <li key={item.program} className="flex items-center justify-between gap-3 text-xs">
            <span className="flex min-w-0 items-center gap-2 text-slate-600 dark:text-slate-300">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: colors[index % colors.length] }} />
              <span className="truncate">{item.program}</span>
            </span>
            <span className="font-bold text-slate-900 dark:text-white">{item.count.toLocaleString()}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

const getSafeReceiptUrl = (value) => {
  if (typeof value !== 'string') return '';
  if (
    /^https?:\/\//i.test(value) ||
    /^\/(?!\/)/.test(value) ||
    /^data:(?:application\/pdf|image\/(?:jpeg|png|gif|webp));base64,/i.test(value)
  ) return value;
  try {
    const url = new URL(value);
    return url.protocol === 'blob:' && url.origin === window.location.origin ? value : '';
  } catch {
    return '';
  }
};

const ADMIN_PAGE_META = {
  dashboard: {
    eyebrow: 'Overview',
    title: 'Dashboard Overview',
    subtitle: 'Monitor admission activity, payment verification, and key college portal metrics.',
    icon: LayoutGrid
  },
  admissions: {
    eyebrow: 'Admissions',
    title: 'Admissions & Merit List',
    subtitle: 'Review applications, manage merit decisions, and publish verified rankings.',
    icon: FileText
  },
  faculty: {
    eyebrow: 'People',
    title: 'Faculty Management',
    subtitle: 'Maintain faculty profiles, roles, departments, and public contact details.',
    icon: UserCheck
  },
  fee_records: {
    eyebrow: 'Finance',
    title: 'Fee Records & Receipts',
    subtitle: 'Review fee submissions, receipt status, transaction details, and verification.',
    icon: CreditCard
  },
  media_gallery: {
    eyebrow: 'Media',
    title: 'Media Gallery Moderation',
    subtitle: 'Review, organize, and publish college photos and media uploads.',
    icon: ImageIcon
  },
  examination_circulars: {
    eyebrow: 'Examinations',
    title: 'Examination / Circulars',
    subtitle: 'Publish and maintain examination notices, date sheets, and result PDFs.',
    icon: ClipboardList
  },
  notice_board: {
    eyebrow: 'Public portal',
    title: 'Entry Notice Board & Ticker',
    subtitle: 'Update the entry-screen notice, applicant instructions, and announcements.',
    icon: Megaphone
  },
  ai_governance: {
    eyebrow: 'AI Governance',
    title: 'College Dost AI Governance (Agent 1)',
    subtitle: 'Audit portal knowledge, review multilingual drafts, enforce RBAC, and inspect sanitized audit logs.',
    icon: Bot
  },
  settings: {
    eyebrow: 'Configuration',
    title: 'System & Portal Settings',
    subtitle: 'Manage college contact details, fee settings, and portal behavior.',
    icon: Settings
  },
  help: {
    eyebrow: 'Support',
    title: 'Help & Admin Support',
    subtitle: 'Find guidance for common admission, moderation, and export tasks.',
    icon: HelpCircle
  }
};

const escapeCsvValue = (value) => {
  const text = String(value ?? '');
  const safeText = /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safeText.replaceAll('"', '""')}"`;
};

const downloadCsv = (filename, headers, rows) => {
  const csvContent = `\uFEFF${[headers, ...rows]
    .map(row => row.map(escapeCsvValue).join(','))
    .join('\r\n')}`;
  const csvBlob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const downloadUrl = URL.createObjectURL(csvBlob);
  const link = document.createElement('a');
  link.href = downloadUrl;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
};

export default function AdminDashboard({ darkMode: propDarkMode, setDarkMode: propSetDarkMode, initialTab }) {
  const navigate = useNavigate();

  // Dark Mode State
  const [localDarkMode, setLocalDarkMode] = useState(() => {
    return localStorage.getItem('casdct_dark_mode') === 'true';
  });

  const isDark = propDarkMode !== undefined ? propDarkMode : localDarkMode;
  const toggleDark = () => {
    if (propSetDarkMode) {
      propSetDarkMode(!propDarkMode);
    } else {
      const nextDark = !localDarkMode;
      setLocalDarkMode(nextDark);
      if (nextDark) {
        document.documentElement.classList.add('dark');
        localStorage.setItem('casdct_dark_mode', 'true');
      } else {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('casdct_dark_mode', 'false');
      }
    }
  };
  

  // Active Sidebar Tab: 'admissions' | 'dashboard' | 'fee_records' | 'media_gallery' | 'examination_circulars' | 'notice_board' | 'settings' | 'help'
  const [activeTab, setActiveTab] = useState(() => {
    if (initialTab) return initialTab;
    if (typeof window !== 'undefined' && window.location.pathname.includes('/settings')) return 'settings';
    return 'dashboard';
  });
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Interactive Sidebar Badge State (Click-to-clear)
  const [clearedBadges, setClearedBadges] = useState({
    admissions: false,
    media_gallery: false
  });

  // Search & Filter State for Table
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProgram, setSelectedProgram] = useState('All');
  const [sortBy, setSortBy] = useState('merit'); // 'merit' | 'name' | 'id' | 'marks'

  // Toast Notification State
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToastMessage({ text: msg, type });
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Handle Tab Click with Badge Reset
  const handleTabSelect = (tabKey) => {
    setActiveTab(tabKey);
    setIsSidebarOpen(false);
    if (tabKey === 'admissions' || tabKey === 'dashboard') {
      setClearedBadges(prev => ({ ...prev, admissions: true }));
    }
    if (tabKey === 'media_gallery') {
      setClearedBadges(prev => ({ ...prev, media_gallery: true }));
    }
  };

  // Handle Search Input Change (Works from both top navbar and dashboard table search bars)
  const handleSearchChange = (value) => {
    setSearchQuery(value);
    if (value.trim() && activeTab !== 'admissions' && activeTab !== 'dashboard') {
      setActiveTab('admissions');
      setIsSidebarOpen(false);
    }
  };

  const [admissions, setAdmissions] = useState([]);
  const [publishedMeritLists, setPublishedMeritLists] = useState([]);
  const [meritStatusFilter, setMeritStatusFilter] = useState('All');
  const [meritPublishProgram, setMeritPublishProgram] = useState('');
  const [meritPublishQuota, setMeritPublishQuota] = useState('Open Merit');
  const [meritPublishRound, setMeritPublishRound] = useState('1');
  const [meritPublishDate, setMeritPublishDate] = useState(getTodayDateValue);
  const [meritPublishStatus, setMeritPublishStatus] = useState('All');
  const [isPublishingMerit, setIsPublishingMerit] = useState(false);
  const [facultyMembers, setFacultyMembers] = useState([]);
  const [isLoadingAdminData, setIsLoadingAdminData] = useState(true);
  const [adminDataError, setAdminDataError] = useState('');
  const [feeEditDrafts, setFeeEditDrafts] = useState({});
  const [isFacultyModalOpen, setIsFacultyModalOpen] = useState(false);
  const [facultyDraft, setFacultyDraft] = useState({});
  const [facultyPhotoFile, setFacultyPhotoFile] = useState(null);
  const [facultyPhotoPreview, setFacultyPhotoPreview] = useState('');
  const [facultyPhotoName, setFacultyPhotoName] = useState('');
  const [deletingFacultyId, setDeletingFacultyId] = useState(null);

  const [facultyFormError, setFacultyFormError] = useState('');
  const [isSavingFaculty, setIsSavingFaculty] = useState(false);

  // 2. Media Moderation List State (starts completely empty â€” no demo data)
  const [mediaUploads, setMediaUploads] = useState([]);
  const [previewMedia, setPreviewMedia] = useState(null);

  // Admin Upload Modal State
  const [isAdminUploadOpen, setIsAdminUploadOpen] = useState(false);
  const [adminUploadTitle, setAdminUploadTitle] = useState('');
  const [adminUploadCategory, setAdminUploadCategory] = useState('facilities');
  const [adminUploadFile, setAdminUploadFile] = useState(null);

  const [adminUploadError, setAdminUploadError] = useState('');
  const [isDraggingAdminUpload, setIsDraggingAdminUpload] = useState(false);
  const [isUploadingAdminMedia, setIsUploadingAdminMedia] = useState(false);
  const [adminUploadDesc, setAdminUploadDesc] = useState('');
  const [adminUploadSuccess, setAdminUploadSuccess] = useState(false);
  const adminUploadCloseTimer = useRef(null);

  // Settings state
  const [circulars, setCirculars] = useState([]);
  const [circularTitle, setCircularTitle] = useState('');
  const [circularPublishDate, setCircularPublishDate] = useState(getTodayDateValue);
  const [circularCategory, setCircularCategory] = useState('Circular');
  const [circularFile, setCircularFile] = useState(null);
  const [circularsLoading, setCircularsLoading] = useState(false);
  const [circularsError, setCircularsError] = useState('');
  const [circularRefreshKey, setCircularRefreshKey] = useState(0);
  const [isUploadingCircular, setIsUploadingCircular] = useState(false);
  const [deletingCircularId, setDeletingCircularId] = useState(null);
  const [circularFileUrls, setCircularFileUrls] = useState({});
  const [principalName, setPrincipalName] = useState('');
  const [principalMessage, setPrincipalMessage] = useState('');
  const [principalImage, setPrincipalImage] = useState('');

  const [collegePhone, setCollegePhone] = useState('');
  const [collegeAddress, setCollegeAddress] = useState('');
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [homeContentDraft, setHomeContentDraft] = useState(DEFAULT_HOME_CONTENT);
  const [homeContentError, setHomeContentError] = useState('');
  const [isSavingHomeContent, setIsSavingHomeContent] = useState(false);
  const [accountName, setAccountName] = useState('');
  const [accountEmail, setAccountEmail] = useState('');
  const [accountPassword, setAccountPassword] = useState('');
  const [accountNotice, setAccountNotice] = useState('');
  const [accountSaving, setAccountSaving] = useState(false);

  // Payment Gateway & Fee Settings State
  const [easypaisaTitle, setEasypaisaTitle] = useState(DEFAULT_PAYMENT_GATEWAY_SETTINGS.easypaisaTitle);
  const [easypaisaNumber, setEasypaisaNumber] = useState(DEFAULT_PAYMENT_GATEWAY_SETTINGS.easypaisaNumber);
  const [interFee, setInterFee] = useState(DEFAULT_PAYMENT_GATEWAY_SETTINGS.interFee);
  const [bsFee, setBsFee] = useState(DEFAULT_PAYMENT_GATEWAY_SETTINGS.bsFee);
  const [paymentNotice, setPaymentNotice] = useState(DEFAULT_PAYMENT_GATEWAY_SETTINGS.instructions);
  const [isSavingPaymentSettings, setIsSavingPaymentSettings] = useState(false);
  const [paymentSettingsSaved, setPaymentSettingsSaved] = useState(false);
  const settingsFormRef = useRef(null);

  useEffect(() => () => {
    if (adminUploadCloseTimer.current) window.clearTimeout(adminUploadCloseTimer.current);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data: profile } = await supabase.from('profiles').select('full_name').eq('id', user.id).maybeSingle();
      if (active) { setAccountName(profile?.full_name || ''); setAccountEmail(user.email || ''); }
    })();
    return () => { active = false; };
  }, []);

  const handleAccountSave = async (event) => {
    event.preventDefault(); setAccountSaving(true); setAccountNotice('');
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Your admin session has expired. Sign in again.');
      const { error: profileError } = await supabase.from('profiles').update({ full_name: accountName.trim() }).eq('id', user.id);
      if (profileError) throw profileError;
      const updates = {};
      if (accountEmail.trim() && accountEmail.trim() !== user.email) updates.email = accountEmail.trim();
      if (accountPassword) updates.password = accountPassword;
      if (Object.keys(updates).length) {
        const { error } = await supabase.auth.updateUser(updates);
        if (error) throw error;
      }
      await auditAdminAction('account.settings.updated', { emailChanged: Boolean(updates.email), passwordChanged: Boolean(updates.password) });
      setAccountPassword(''); setAccountNotice(updates.email ? 'Profile saved. Check the new email inbox and confirm the email-change link.' : 'Account profile updated.');
    } catch (error) { setAccountNotice(error.message || 'Account settings could not be saved.'); }
    finally { setAccountSaving(false); }
  };

  useEffect(() => {
    if (!facultyPhotoFile) return undefined;
    const previewUrl = URL.createObjectURL(facultyPhotoFile);
    setFacultyPhotoPreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [facultyPhotoFile]);

  useEffect(() => subscribeHomeContent((content) => {
    const stats = Array.isArray(content.stats) && content.stats.length === 4
      ? content.stats
      : DEFAULT_HOME_CONTENT.stats;
    const notices = Array.isArray(content.notices) ? content.notices : [];
    setHomeContentDraft({
      ...DEFAULT_HOME_CONTENT,
      ...content,
      stats,
      notices
    });
  }, (error) => {
    console.error('Unable to subscribe to shared admin homepage content:', error);
    setHomeContentError(error.message || 'Homepage content could not be loaded.');
  }), []);

  // Helper: Sort list by merit percentage descending (highest score first)
  const sortMeritDescending = (list) => {
    return [...list].sort((a, b) => Number(b.meritPct || 0) - Number(a.meritPct || 0));
  };

  // Load shared dashboard data and refresh it periodically for new applications.
  useEffect(() => {
    let isMounted = true;
    const loadSharedData = async (showFailure = false) => {
      try {
        const data = await adminRequest('admin.bootstrap');
        if (!isMounted) return;
        setAdmissions(sortMeritDescending(data.admissions || []));
        setPublishedMeritLists(data.publishedMeritLists || []);
        setMeritPublishProgram((current) => current || data.admissions?.[0]?.program || '');
        setMediaUploads(data.gallery || []);
        setFacultyMembers(data.faculty || []);
        setCirculars(data.circulars || []);
        setPrincipalName(data.settings.principal_name || '');
        setPrincipalMessage(data.settings.principal_message || '');
        setPrincipalImage(data.settings.principal_image_url || principalImg);
        setCollegePhone(data.settings.phone || COLLEGE_PHONE);
        setCollegeAddress(data.settings.address || COLLEGE_ADDRESS);
        if (data.settings.easypaisa_title) setEasypaisaTitle(data.settings.easypaisa_title);
        if (data.settings.easypaisa_number) setEasypaisaNumber(data.settings.easypaisa_number);
        if (data.settings.fee_inter !== undefined) setInterFee(Number(data.settings.fee_inter));
        if (data.settings.fee_bs !== undefined) setBsFee(Number(data.settings.fee_bs));
        if (data.settings.payment_instructions) setPaymentNotice(data.settings.payment_instructions);
        setAdminDataError('');
      } catch (error) {
        if (!isMounted) return;
        console.error('Unable to load shared admin records:', error);
        setAdminDataError(error.message || 'Local admin data is unavailable.');
        if (showFailure) showToast('Local dashboard data could not be loaded.', 'error');
      } finally {
        if (isMounted) setIsLoadingAdminData(false);
      }
    };
    loadSharedData(true);
    const unsubscribeLocal = subscribeLocalChanges(
      ['gallery', 'faculty', 'settings', 'circulars'],
      () => loadSharedData(false)
    );
    const unsubscribeAdmissions = subscribeAdminAdmissions(() => loadSharedData(false));
    const unsubscribeMeritLists = subscribePublishedMeritLists(() => loadSharedData(false), (error) => {
      console.error('Unable to receive local merit-list updates:', error);
      setAdminDataError(error.message || 'Published merit lists could not be refreshed.');
    });
    return () => {
      isMounted = false;
      unsubscribeLocal();
      unsubscribeAdmissions();
      unsubscribeMeritLists();
    };
  }, []);

  useEffect(() => {
    if (activeTab !== 'examination_circulars') return undefined;

    let isMounted = true;
    setCircularsLoading(true);
    setCircularsError('');
    adminRequest('admin.bootstrap')
      .then((data) => {
        if (isMounted) setCirculars(data.circulars || []);
      })
      .catch((error) => {
        if (!isMounted) return;
        console.error('Unable to load shared examination circulars:', error);
        setCircularsError(error.message || 'Unable to load examination circulars.');
      })
      .finally(() => {
        if (isMounted) setCircularsLoading(false);
      });

    return () => { isMounted = false; };
  }, [activeTab, circularRefreshKey]);

  useEffect(() => {
    let isMounted = true;
    const resolveCircularFiles = async () => {
      const entries = await Promise.all(circulars.map(async (circular) => {
        try {
          const fileUrl = await getLocalFileUrl(
            circular.public_url || circular.file_url || circular.url || circular.storage_path || circular
          );
          return [circular.id, fileUrl];
        } catch (error) {
          console.error(`Unable to load examination file for ${circular.title}:`, error);
          return [circular.id, ''];
        }
      }));
      if (isMounted) setCircularFileUrls(Object.fromEntries(entries));
    };
    resolveCircularFiles();
    return () => { isMounted = false; };
  }, [circulars]);

  const updateAdmission = async (regId, changes) => {
    try {
      const updatedRecord = await adminRequest('admin.admission.update', { regId, ...changes });
      setAdmissions(current => sortMeritDescending(current.map(admission =>
        admission.regId === regId ? { ...admission, ...updatedRecord } : admission
      )));
      setFeeEditDrafts(current => {
        const next = { ...current };
        delete next[regId];
        return next;
      });
      return updatedRecord;
    } catch (error) {
      console.error('Unable to update shared admission record:', error);
      showToast(error.message || 'Unable to save admission changes.', 'error');
      return null;
    }
  };

  const handleMeritStatusChange = async (admission, meritStatus) => {
    const updated = await updateAdmission(admission.regId, { meritStatus });
    if (updated) showToast(`Updated merit status for ${admission.fullName}.`, 'success');
  };

  const handlePublishMeritList = async (event) => {
    event.preventDefault();
    const selectedAdmissions = admissions.filter((admission) =>
      admission.program === meritPublishProgram &&
      (admission.quota || 'Open Merit') === meritPublishQuota &&
      (meritPublishStatus === 'All' || admission.meritStatus === meritPublishStatus)
    );
    if (!selectedAdmissions.length) {
      showToast('No applicants match this program, quota, and merit-status selection.', 'error');
      return;
    }

    setIsPublishingMerit(true);
    try {
      const firstAdmission = selectedAdmissions[0];
      const publishedList = await savePublishedMeritList({
        program: meritPublishProgram,
        programLevel: firstAdmission.programType || (meritPublishProgram.startsWith('BS') ? 'BS' : 'Intermediate'),
        quota: meritPublishQuota,
        round: Number(meritPublishRound),
        publishedDate: meritPublishDate,
        admissions: selectedAdmissions
      });
      setPublishedMeritLists((current) => [
        publishedList,
        ...current.filter((item) => item.id !== publishedList.id)
      ].sort((a, b) => String(b.published_date).localeCompare(String(a.published_date))));
      showToast(`${publishedList.title} generated and published successfully.`, 'success');
    } catch (error) {
      console.error('Unable to generate and publish merit list:', error);
      showToast(error.message || 'Merit list could not be published.', 'error');
    } finally {
      setIsPublishingMerit(false);
    }
  };

  const handleDeletePublishedMeritList = async (list) => {
    if (!window.confirm(`Remove the published ${list.program} Round ${list.round_number} merit list?`)) return;
    try {
      await deletePublishedMeritList(list.id);
      setPublishedMeritLists((current) => current.filter((item) => item.id !== list.id));
      showToast(`${list.program} Round ${list.round_number} merit list removed.`, 'success');
    } catch (error) {
      console.error('Unable to remove the published merit list:', error);
      showToast(error.message || 'Unable to remove the published merit list.', 'error');
    }
  };

  // Sync shared gallery items to the current dashboard and open public pages.
  const updateMediaState = (updatedList) => {
    setMediaUploads(updatedList);
    window.dispatchEvent(new Event('casdct_media_updated'));
  };

  const openFacultyForm = (profile = null) => {
    setFacultyDraft(profile ? { ...profile } : {
      name: '',
      designation: '',
      department: '',
      qualification: '',
      contact: '',
      photo_url: '',
      is_hod: false
    });
    setFacultyPhotoFile(null);
    setFacultyPhotoName('');
    setFacultyPhotoPreview(profile?.photo_url || profile?.photoUrl || '');
    setFacultyFormError('');
    setIsFacultyModalOpen(true);
  };

  const closeFacultyForm = () => {
    setIsFacultyModalOpen(false);
    setFacultyPhotoFile(null);
    setFacultyPhotoName('');
    setFacultyPhotoPreview(facultyDraft.photo_url || facultyDraft.photoUrl || '');
    setFacultyFormError('');
  };

  const handleSaveFaculty = async (event) => {
    if (event) event.preventDefault();
    setIsSavingFaculty(true);
    setFacultyFormError('');
    try {
      if (facultyDraft.contact && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(facultyDraft.contact.trim())) {
        throw new Error('Enter a valid faculty email address.');
      }
      const payload = { faculty: facultyDraft };
      const savedProfile = facultyPhotoFile
        ? await adminFileRequest('admin.faculty.save', payload, facultyPhotoFile, 'photo_file')
        : await adminRequest('admin.faculty.save', payload);
      setFacultyMembers(current => {
        const updated = current.filter(member => member.id !== savedProfile.id);
        return [...updated, savedProfile].sort((a, b) =>
          a.sort_order - b.sort_order || a.name.localeCompare(b.name)
        );
      });
      setFacultyPhotoPreview(savedProfile.photo_url || '');
      setFacultyPhotoFile(null);
      setFacultyPhotoName('');
      setIsFacultyModalOpen(false);
      window.dispatchEvent(new Event('casdct_faculty_updated'));
      showToast(`Saved faculty profile for ${savedProfile.name}.`, 'success');
    } catch (error) {
      console.error('Unable to save faculty profile:', error);
      setFacultyFormError(error.message || 'Unable to save this faculty profile.');
    } finally {
      setIsSavingFaculty(false);
    }
  };

  const handleDeleteFaculty = async (profile) => {
    if (!window.confirm(`Delete ${profile.name}'s faculty profile?`)) return;
    setDeletingFacultyId(profile.id);
    try {
      await adminRequest('admin.faculty.delete', { id: profile.id });
      setFacultyMembers(current => current.filter(member => member.id !== profile.id));
      window.dispatchEvent(new Event('casdct_faculty_updated'));
      showToast(`Deleted faculty profile for ${profile.name}.`, 'success');
    } catch (error) {
      console.error('Unable to delete faculty profile:', error);
      showToast(error.message || 'Unable to delete this faculty profile.', 'error');
    } finally {
      setDeletingFacultyId(null);
    }
  };

  const updateFeeDraft = (regId, field, value) => {
    const currentAdmission = admissions.find(admission => admission.regId === regId);
    setFeeEditDrafts(current => ({
      ...current,
      [regId]: {
        trxId: current[regId]?.trxId ?? currentAdmission?.trxId ?? '',
        paymentMethod: current[regId]?.paymentMethod ?? currentAdmission?.paymentMethod ?? '',
        feeAmount: current[regId]?.feeAmount ?? getAdmissionFeeAmount(currentAdmission || {}),
        [field]: value
      }
    }));
  };

  const handleSaveFeeDetails = async (admission) => {
    const draft = feeEditDrafts[admission.regId];
    if (!draft) return showToast('There are no unsaved payment details.', 'error');
    if (!admission.paymentId) return showToast('No submitted payment row is available to update.', 'error');
    const feeAmount = String(draft.feeAmount ?? '').trim();
    if (feeAmount && (!Number.isFinite(Number(feeAmount)) || Number(feeAmount) <= 0)) return showToast('Fee amount must be greater than zero.', 'error');
    const trxId = normalizeTrxId(draft.trxId);
    if (!isValidTrxId(trxId)) return showToast('Enter a valid 11-digit TRX ID.', 'error');
    try {
      await adminRequest('admin.payment.update', { paymentId: admission.paymentId, trxId, amount: feeAmount ? Number(feeAmount) : admission.feeAmount });
      setAdmissions(current => current.map(item => item.paymentId === admission.paymentId ? { ...item, trxId, feeAmount: feeAmount ? Number(feeAmount) : item.feeAmount, trxDuplicate: false } : item));
      setFeeEditDrafts(current => { const next = { ...current }; delete next[admission.regId]; return next; });
      showToast(`Saved payment details for ${admission.fullName}.`, 'success');
    } catch (error) {
      showToast(error.message || 'Unable to save payment details.', 'error');
    }
  };

  const handleReviewFeePayment = async (admission, status) => {
    if (!admission.paymentId) return showToast('No submitted payment is available to review.', 'error');
    try {
      await adminRequest('admin.payment.review', { paymentId: admission.paymentId, status });
      setAdmissions(current => current.map(item => item.paymentId === admission.paymentId ? { ...item, paymentStatus: status, feeVerified: status === 'verified' } : item));
      showToast(status === 'verified' ? 'Payment approved and verified.' : 'Payment rejected.', 'success');
    } catch (error) {
      showToast(error.message || 'Unable to update payment review status.', 'error');
    }
  };

  const handleDeleteFeePayment = async (admission) => {
    if (!admission.paymentId || !window.confirm(`Delete the submitted fee record for ${admission.fullName}?`)) return;
    try {
      await adminRequest('admin.payment.delete', { paymentId: admission.paymentId });
      setAdmissions(current => current.map(item => item.paymentId === admission.paymentId ? { ...item, paymentId: null, paymentStatus: null, feeVerified: false, trxId: '', feeAmount: '', feeSlipPath: '', feeSlipUrl: '' } : item));
      showToast('Fee record and receipt deleted.', 'success');
    } catch (error) {
      showToast(error.message || 'Unable to delete fee record.', 'error');
    }
  };
  // Action: Approve Admission
  const handleApproveAdmission = async (regId) => {
    const updated = await updateAdmission(regId, { status: 'approved' });
    if (!updated) return;
    const item = admissions.find(a => a.regId === regId);
    showToast(`Approved admission for ${item ? item.fullName : regId}`, 'success');
  };

  // Action: Reject Admission
  const handleRejectAdmission = async (regId) => {
    const updated = await updateAdmission(regId, { status: 'rejected' });
    if (!updated) return;
    const item = admissions.find(a => a.regId === regId);
    showToast(`Rejected admission for ${item ? item.fullName : regId}`, 'error');
  };

  // Action: Delete a single admission record permanently
  const handleDeleteAdmission = async (regId) => {
    const item = admissions.find(a => a.regId === regId);
    if (!window.confirm(`Permanently delete the admission record for ${item ? item.fullName : regId}? This cannot be undone.`)) return;
    try {
      await adminRequest('admin.admission.delete', { regId });
      setAdmissions(current => sortMeritDescending(current.filter(a => a.regId !== regId)));
      showToast(`Deleted admission record for ${item ? item.fullName : regId}.`, 'success');
    } catch (error) {
      console.error('Unable to delete admission record:', error);
      showToast(error.message || 'Unable to delete this admission record.', 'error');
    }
  };

  // State for clear-all confirmation modal
  const [showClearAllConfirm, setShowClearAllConfirm] = useState(false);

  // Action: Clear all admission records
  const handleClearAllAdmissions = async () => {
    try {
      await adminRequest('admin.admissions.clear');
      setAdmissions([]);
      setShowClearAllConfirm(false);
      showToast('All admission records have been cleared.', 'success');
    } catch (error) {
      console.error('Unable to clear all admission records:', error);
      showToast(error.message || 'Unable to clear all admission records.', 'error');
      setShowClearAllConfirm(false);
    }
  };


  const handleApproveMedia = async (mediaId, assignedCategory) => {
    const item = mediaUploads.find(media => media.id === mediaId);
    if (!item) return;
    try {
      const updatedMedia = await adminRequest('admin.gallery.moderate', {
        id: mediaId,
        status: 'approved',
        category: assignedCategory || item.category || 'facilities'
      });
      updateMediaState(mediaUploads.map(media => media.id === mediaId ? updatedMedia : media));
      showToast(`Approved media item "${item.title}"`, 'success');
    } catch (error) {
      console.error('Unable to approve shared gallery media:', error);
      showToast(error.message || 'Unable to approve this gallery item.', 'error');
    }
  };

  // Action: Change Media Category
  const handleMediaCategoryChange = async (mediaId, newCategory) => {
    const item = mediaUploads.find(media => media.id === mediaId);
    if (!item) return;
    try {
      const updatedMedia = await adminRequest('admin.gallery.moderate', {
        id: mediaId,
        status: item.status,
        category: newCategory
      });
      updateMediaState(mediaUploads.map(media => media.id === mediaId ? updatedMedia : media));
      showToast(`Category updated to "${newCategory === 'sports' ? 'Sports' : 'Facilities'}"`, 'success');
    } catch (error) {
      console.error('Unable to update gallery category:', error);
      showToast(error.message || 'Unable to update the gallery category.', 'error');
    }
  };

  // Action: Reject / Delete Media â€” permanently removes the item from the list
  const handleRejectMedia = async (mediaId) => {
    const item = mediaUploads.find(m => m.id === mediaId);
    try {
      await adminRequest('admin.gallery.delete', { id: mediaId });
      updateMediaState(mediaUploads.filter(media => media.id !== mediaId));
    } catch (error) {
      console.error('Unable to delete media item:', error);
      showToast('Unable to delete this media item. Please try again.', 'error');
      return;
    }
    showToast(`Deleted media item "${item ? item.title : mediaId}"`, 'error');
  };

  // Action: Admin Direct Upload (auto-approved, instantly public)
  const handleAdminUploadFileChange = (file) => {
    if (!file) return;
    if (!isSupportedMediaFile(file)) {
      setAdminUploadError('Choose an image or video file.');
      setAdminUploadFile(null);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setAdminUploadError('Image and video files must be 5 MB or smaller.');
      setAdminUploadFile(null);
      return;
    }
    setAdminUploadError('');
    setAdminUploadFile(file);
  };

  const resetAdminUpload = () => {
    if (adminUploadCloseTimer.current) {
      window.clearTimeout(adminUploadCloseTimer.current);
      adminUploadCloseTimer.current = null;
    }
    setIsAdminUploadOpen(false);
    setAdminUploadTitle('');
    setAdminUploadFile(null);
    setAdminUploadError('');
    setAdminUploadDesc('');
    setIsDraggingAdminUpload(false);
    setAdminUploadSuccess(false);
  };

  const handleAdminUploadMedia = async (e) => {
    e.preventDefault();
    if (!adminUploadTitle.trim() || !adminUploadFile) {
      setAdminUploadError('Enter a title and choose an image or video file.');
      return;
    }

    setIsUploadingAdminMedia(true);
    setAdminUploadError('');
    try {
      const newMedia = await adminFileRequest('admin.gallery.upload', {
        title: adminUploadTitle.trim(),
        category: adminUploadCategory,
        description: adminUploadDesc.trim()
      }, adminUploadFile, 'media_file');
      updateMediaState([newMedia, ...mediaUploads]);
      setAdminUploadSuccess(true);
      showToast(`Media "${newMedia.title}" uploaded and published!`, 'success');
      adminUploadCloseTimer.current = window.setTimeout(() => {
        adminUploadCloseTimer.current = null;
        setAdminUploadSuccess(false);
        resetAdminUpload();
      }, 2000);
    } catch (error) {
      console.error('Unable to upload admin media:', error);
      setAdminUploadError(error.message || 'Unable to upload media. Please try again.');
    } finally {
      setIsUploadingAdminMedia(false);
    }
  };

  // Counts for badges
  const pendingAdmissionsCount = useMemo(() => {
    return admissions.filter((admission) =>
      admission.meritStatus ? admission.meritStatus === 'Pending' : admission.status === 'pending'
    ).length;
  }, [admissions]);

  const verifiedPaymentsCount = useMemo(() => {
    return admissions.filter(admission => admission.feeVerified === true).length;
  }, [admissions]);

  const pendingPaymentsCount = admissions.filter(admission =>
    admission.feeVerified !== true && hasFeeRecord(admission)
  ).length;

  const feeCollectedTotal = useMemo(() => admissions.reduce((total, admission) => {
    const rawAmount = getAdmissionFeeAmount(admission);
    const amount = Number(rawAmount);
    return admission.feeVerified === true && Number.isFinite(amount) && amount > 0
      ? total + amount
      : total;
  }, 0), [admissions]);

  const feeAmountRecordsCount = useMemo(() => admissions.filter((admission) => {
    const amount = Number(getAdmissionFeeAmount(admission));
    return admission.feeVerified === true && Number.isFinite(amount) && amount > 0;
  }).length, [admissions]);

  const feeRecordAdmissions = useMemo(
    () => admissions.filter(hasFeeRecord),
    [admissions]
  );
  const feeRecordsCount = feeRecordAdmissions.length;

  const admissionApplicationsByProgram = useMemo(() => {
    const counts = admissions.reduce((result, admission) => {
      const program = getDashboardProgramGroup(admission.program);
      result[program] = (result[program] || 0) + 1;
      return result;
    }, {});
    return Object.entries(counts)
      .map(([program, count]) => ({ program, count }))
      .sort((a, b) => a.program.localeCompare(b.program));
  }, [admissions]);

  const feeStatusByProgram = useMemo(() => {
    const totals = admissions.reduce((result, admission) => {
      if (!hasFeeRecord(admission)) return result;
      const amount = Number(getAdmissionFeeAmount(admission));
      if (!Number.isFinite(amount) || amount <= 0) return result;
      const program = getDashboardProgramGroup(admission.program);
      const current = result[program] || { program, collected: 0, pending: 0 };
      if (admission.feeVerified === true) current.collected += amount;
      else current.pending += amount;
      result[program] = current;
      return result;
    }, {});
    return Object.values(totals).sort((a, b) => a.program.localeCompare(b.program));
  }, [admissions]);

  const recentAdmissions = useMemo(() => [...admissions]
    .sort((a, b) => (getAdmissionDate(b)?.getTime() || 0) - (getAdmissionDate(a)?.getTime() || 0))
    .slice(0, 5), [admissions]);

  const recentCirculars = useMemo(() => [...circulars]
    .sort((a, b) => (getCircularDate(b)?.getTime() || 0) - (getCircularDate(a)?.getTime() || 0))
    .slice(0, 5), [circulars]);

  const applicationTrend = useMemo(() => {
    const datedAdmissions = admissions
      .map((admission) => getAdmissionDate(admission)?.getTime())
      .filter((timestamp) => Number.isFinite(timestamp));
    if (datedAdmissions.length === 0) return null;

    const now = Date.now();
    const thirtyDays = 30 * 24 * 60 * 60 * 1000;
    const currentPeriod = datedAdmissions.filter((timestamp) => timestamp > now - thirtyDays && timestamp <= now).length;
    const previousPeriod = datedAdmissions.filter((timestamp) => timestamp > now - (2 * thirtyDays) && timestamp <= now - thirtyDays).length;
    return { change: currentPeriod - previousPeriod, currentPeriod };
  }, [admissions]);

  const pendingMediaCount = useMemo(() => {
    return mediaUploads.filter(m => m.status === 'pending').length;
  }, [mediaUploads]);

  // Filtering & Sorting admissions for the table
  const filteredAdmissions = useMemo(() => {
    return admissions
      .filter(st => {
        const query = searchQuery.toLowerCase().trim();
        const matchesQuery = 
          String(st.fullName || '').toLowerCase().includes(query) ||
          String(st.regId || '').toLowerCase().includes(query) ||
          String(st.rollNumber || '').toLowerCase().includes(query) ||
          String(st.program || '').toLowerCase().includes(query);

        if (!matchesQuery) return false;

        const programMatches = selectedProgram === 'All' ||
          (selectedProgram === 'BS' && st.program.startsWith('BS')) ||
          (selectedProgram === 'FSc' && (st.program.startsWith('FSC') || st.program.startsWith('F.Sc'))) ||
          (selectedProgram === 'Matric' && st.program.toLowerCase().includes('matric')) ||
          st.program === selectedProgram;
        return programMatches && (meritStatusFilter === 'All' || st.meritStatus === meritStatusFilter);
      })
      .sort((a, b) => {
        if (sortBy === 'merit') return b.meritPct - a.meritPct;
        if (sortBy === 'name') return a.fullName.localeCompare(b.fullName);
        if (sortBy === 'id') return a.regId.localeCompare(b.regId);
        if (sortBy === 'marks') return Number(b.marksObtained) - Number(a.marksObtained);
        return 0;
      });
  }, [admissions, searchQuery, selectedProgram, meritStatusFilter, sortBy]);

  const meritProgramOptions = useMemo(
    () => [...new Set(admissions.map((admission) => admission.program).filter(Boolean))].sort(),
    [admissions]
  );
  const meritQuotaOptions = useMemo(
    () => [...new Set(['Open Merit', 'Reserved Quota', ...admissions.map((admission) => admission.quota).filter(Boolean)])].sort(),
    [admissions]
  );
  const meritPublishCandidates = useMemo(
    () => admissions.filter((admission) =>
      admission.program === meritPublishProgram &&
      (admission.quota || 'Open Merit') === meritPublishQuota &&
      (meritPublishStatus === 'All' || admission.meritStatus === meritPublishStatus)
    ),
    [admissions, meritPublishProgram, meritPublishQuota, meritPublishStatus]
  );

  // Export to CSV
  const handleExportCSV = () => {
    const headers = [
      'Student ID', 'Student Name', "Father's Name", 'Date of Birth', 'Gender', 'CNIC',
      'Domicile', 'Phone', 'Email', 'Address', 'Program', 'Matric Board',
      'Matric Roll Number', 'Matric Passing Year', 'Matric Obtained Marks',
      'Matric Total Marks', 'Intermediate Board', 'Intermediate Roll Number',
      'Intermediate Passing Year', 'Intermediate Obtained Marks', 'Intermediate Total Marks',
      'Marks', 'Merit Percentage', 'Payment Method', 'Transaction ID', 'Payment Status',
      'Fee Slip Filename', 'Admin Status', 'Applied At'
    ];
    const rows = admissions.map(st => [
      st.regId, st.fullName, st.fatherName, st.dob, st.gender, st.cnic, st.domicile,
      st.phone || st.mobile, st.email, st.address, st.program, st.matricBoard,
      st.matricRollNo, st.matricPassingYear, st.matricMarks, st.matricTotal,
      st.interBoard, st.interRollNo, st.interPassingYear, st.interObtainedMarks,
      st.interTotalMarks, st.marksText || `${st.matricMarks ?? ''}/${st.matricTotal ?? ''}`,
      st.meritPct == null ? '' : `${st.meritPct}%`, st.paymentMethod, st.trxId,
      st.paymentStatus, st.feeSlipName, st.status, st.appliedAt
    ]);
    downloadCsv(`Admissions_Merit_List_${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
    showToast(`Exported ${admissions.length} admissions to CSV.`, "success");
  };

  const handleExportFeeCSV = () => {
    const feeAdmissions = admissions.filter(hasFeeRecord);
    const headers = [
      'Student Name',
      'Program',
      'Session',
      'Amount',
      'Payment Method',
      'TRX ID',
      'Receipt Status',
      'Verification Status'
    ];
    const rows = feeAdmissions.map((admission) => [
      admission.fullName,
      admission.program,
      getSessionLabel(admission),
      getAdmissionFeeAmount(admission),
      admission.paymentMethod,
      admission.trxId,
      admission.feeSlipUrl || admission.feeSlipPath || admission.feeSlipName ? 'Receipt uploaded' : 'No receipt',
      admission.feeVerified === true ? 'Verified' : 'Pending'
    ]);
    downloadCsv(`Fee_Records_${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
    showToast(`Exported ${feeAdmissions.length} fee records to CSV.`, 'success');
  };

  // Handle Logout
  const handleLogout = async () => {
    try {
      await signOutAdmin();
      navigate('/login', { replace: true });
    } catch (error) {
      console.error('Unable to end the admin session:', error);
      showToast(error.message || 'Unable to end the admin session.', 'error');
    }
  };

  // Handle Save Settings
  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSettingsSaved(false);
    try {
      await adminRequest('admin.settings.save', {
        settings: {
          principal_name: principalName,
          principal_message: principalMessage,
          principal_image_url: principalImage === principalImg ? '' : principalImage,
          phone: collegePhone,
          address: collegeAddress,
          easypaisa_title: easypaisaTitle.trim(),
          easypaisa_number: easypaisaNumber.trim(),
          fee_inter: Number(interFee) || 300,
          fee_bs: Number(bsFee) || 500,
          payment_instructions: paymentNotice.trim()
        }
      });

      setSettingsSaved(true);
      window.dispatchEvent(new Event('casdct_public_settings_updated'));
      showToast('Admin and institutional settings saved successfully!', 'success');
      setTimeout(() => setSettingsSaved(false), 3000);
    } catch (error) {
      console.error('Unable to save admin settings:', error);
      setSettingsSaved(false);
      showToast(error.message || 'Settings could not be saved.', 'error');
    }
  };

  // Dedicated Payment Gateway & Fee Settings Handler
  const handleSavePaymentSettings = async (e) => {
    if (e) e.preventDefault();
    setIsSavingPaymentSettings(true);
    setPaymentSettingsSaved(false);
    try {
      await adminRequest('admin.settings.save', {
        settings: {
          easypaisa_title: easypaisaTitle.trim(),
          easypaisa_number: easypaisaNumber.trim(),
          fee_inter: Number(interFee) || 300,
          fee_bs: Number(bsFee) || 500,
          payment_instructions: paymentNotice.trim()
        }
      });
      setPaymentSettingsSaved(true);
      showToast('Payment Gateway & Fee Management settings saved successfully!', 'success');
      setTimeout(() => setPaymentSettingsSaved(false), 3500);
    } catch (err) {
      console.error('Unable to save payment settings:', err);
      showToast(err.message || 'Unable to save payment settings.', 'error');
    } finally {
      setIsSavingPaymentSettings(false);
    }
  };

  const handleSaveHomeContent = async (event) => {
    if (event) event.preventDefault();
    setHomeContentError('');
    const content = { ...homeContentDraft };

    setIsSavingHomeContent(true);
    try {
      await adminRequest('admin.homeContent.save', { homeContent: content });
      window.dispatchEvent(new Event('casdct_local_storage_updated'));
      setHomeContentDraft(content);
      showToast('Homepage headline and statistics saved.', 'success');
    } catch (error) {
      console.error('Unable to save shared homepage content:', error);
      setHomeContentError(error.message || 'Homepage content could not be saved.');
    } finally {
      setIsSavingHomeContent(false);
    }
  };

  const handleUploadCircular = async (event) => {
    if (event) event.preventDefault();
    const form = event.currentTarget;
    if (!circularTitle.trim() || !circularPublishDate || !circularFile) {
      showToast('Enter a title and publish date, and select a PDF file.', 'error');
      return;
    }
    if ((circularFile.type && circularFile.type !== 'application/pdf') || !circularFile.name.toLowerCase().endsWith('.pdf')) {
      showToast('Only PDF files can be uploaded as examination circulars.', 'error');
      return;
    }
    if (circularFile.size > MAX_CIRCULAR_SIZE_BYTES) {
      showToast('PDF files must be 10 MB or smaller.', 'error');
      return;
    }

    setIsUploadingCircular(true);
    try {
      const data = await adminFileRequest('admin.circular.save', {
        title: circularTitle.trim(),
        publishDate: circularPublishDate,
        category: circularCategory
      }, circularFile, 'circular_file');
      setCirculars((current) => [data, ...current.filter((item) => item.id !== data.id)].sort((a, b) =>
        (b.publish_date || '').localeCompare(a.publish_date || '') ||
        (b.created_at || '').localeCompare(a.created_at || '')
      ));
      setCircularTitle('');
      setCircularPublishDate(getTodayDateValue());
      setCircularCategory('Circular');
      setCircularFile(null);
      form.reset();
      showToast('Examination circular published successfully.', 'success');
    } catch (error) {
      console.error('Unable to publish examination circular:', error);
      showToast(error.message || 'Unable to publish the examination circular.', 'error');
    } finally {
      setIsUploadingCircular(false);
    }
  };

  const handleDeleteCircular = async (circular) => {
    if (!window.confirm(`Remove "${circular.title}" from the public examination page?`)) return;

    setDeletingCircularId(circular.id);
    try {
      await adminRequest('admin.circular.delete', { id: circular.id });
      setCirculars((current) => current.filter((item) => item.id !== circular.id));
      showToast('Examination circular removed.', 'success');
    } catch (error) {
      console.error('Unable to remove examination circular:', error);
      showToast(error.message || 'Unable to remove the examination circular.', 'error');
    } finally {
      setDeletingCircularId(null);
    }
  };

  const pageMeta = ADMIN_PAGE_META[activeTab] || ADMIN_PAGE_META.dashboard;
  const PageIcon = pageMeta.icon;
  const headerActions = {
    dashboard: { label: 'Review Admissions', icon: Users, onClick: () => handleTabSelect('admissions') },
    admissions: { label: 'Export CSV', icon: Download, onClick: handleExportCSV },
    faculty: { label: 'Add Faculty Profile', icon: Plus, onClick: () => openFacultyForm() },
    fee_records: { label: 'Export Fee Records', icon: Download, onClick: handleExportFeeCSV },
    media_gallery: { label: 'Upload Media', icon: Upload, onClick: () => setIsAdminUploadOpen(true) },
    examination_circulars: {
      label: 'Upload PDF',
      icon: FileUp,
      onClick: () => document.getElementById('circular-upload')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    },
    notice_board: {
      label: 'Publish Notice',
      icon: Megaphone,
      onClick: () => document.getElementById('notice-board-publish-form')?.requestSubmit()
    },
    ai_governance: {
      label: 'Review Content',
      icon: ShieldCheck,
      onClick: () => window.dispatchEvent(new Event('casdct_governance_review_request'))
    },
    settings: { label: 'Save Settings', icon: Check, onClick: () => settingsFormRef.current?.requestSubmit() },
    help: { label: 'Dashboard', icon: LayoutGrid, onClick: () => handleTabSelect('dashboard') }
  };
  const headerAction = headerActions[activeTab] || headerActions.dashboard;
  const HeaderActionIcon = headerAction.icon;

  return (
    <div className="min-h-screen bg-[#f4f7f9] dark:bg-slate-950 flex flex-col md:flex-row text-slate-800 dark:text-slate-100 font-sans">
      
      {/* Toast Popup Notification */}
      {toastMessage && (
        <div className={`fixed top-5 right-5 z-50 px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 text-sm font-semibold text-white transition-all transform animate-bounce ${toastMessage.type === 'error' ? 'bg-rose-600' : 'bg-emerald-600'}`}>
          {toastMessage.type === 'error' ? <XCircle className="w-5 h-5" /> : <CheckCircle className="w-5 h-5" />}
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* Clear All Admissions Confirmation Modal */}
      {showClearAllConfirm && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-rose-200 dark:border-rose-900">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Clear All Admission Records?</h3>
                <p className="text-xs text-slate-500 mt-0.5">This action is permanent and cannot be undone.</p>
              </div>
            </div>
            <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl p-4 mb-5 text-sm text-rose-800 dark:text-rose-300 font-semibold">
              âš ï¸ All <strong>{admissions.length}</strong> admission record{admissions.length !== 1 ? 's' : ''} will be permanently deleted from the system. This will also reset the merit list and fee statistics.
            </div>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowClearAllConfirm(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleClearAllAdmissions}
                className="bg-rose-600 hover:bg-rose-700 text-white font-bold px-5 py-2.5 rounded-xl text-sm flex items-center gap-2 shadow-sm transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                Yes, Delete All Records
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Media Preview Modal */}

      {previewMedia && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full p-6 relative shadow-2xl">
            <button 
              onClick={() => setPreviewMedia(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-white p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
            <h3 className="text-xl font-bold mb-1 text-slate-900 dark:text-white">{previewMedia.title}</h3>
            <p className="text-xs text-slate-500 mb-4">{previewMedia.uploadedBy} â€¢ {previewMedia.size} â€¢ {previewMedia.uploadedTime}</p>
            
            <div className="rounded-xl overflow-hidden bg-black flex items-center justify-center max-h-96 mb-6">
              {previewMedia.type === 'video' ? (
                <video src={previewMedia.publicUrl} controls autoPlay className="max-h-96 w-full object-contain" />
              ) : (
                <img src={previewMedia.publicUrl} alt={previewMedia.title} className="max-h-96 w-full object-contain" />
              )}
            </div>

            <div className="flex items-center justify-end gap-3">
              {previewMedia.status === 'pending' && (
                <button 
                  onClick={() => {
                    handleApproveMedia(previewMedia.id);
                    setPreviewMedia(null);
                  }}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl font-semibold text-sm flex items-center gap-2 transition-colors"
                >
                  <Check className="w-4 h-4" /> Approve Media
                </button>
              )}
              <button 
                onClick={() => setPreviewMedia(null)}
                className="bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700 px-5 py-2.5 rounded-xl font-semibold text-sm transition-colors"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- SIDEBAR NAVIGATION ---------------- */}
      {isSidebarOpen && (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-slate-950/60 backdrop-blur-sm md:hidden"
          onClick={() => setIsSidebarOpen(false)}
          aria-label="Close navigation menu"
        />
      )}

      <aside
        id="admin-sidebar"
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col justify-between border-r border-[#0d3b4e] bg-[#052836] text-slate-200 transition-transform duration-300 md:relative md:z-auto md:min-h-screen md:w-64 md:flex-shrink-0 md:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div>
          {/* Logo & Header Title */}
          <div className="px-6 py-6 border-b border-[#0d3e52] flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center text-teal-300 shadow-inner">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div className="flex flex-col">
                <span className="text-white font-bold tracking-tight text-lg font-sans">College Admin</span>
                <span className="text-[10px] text-teal-300/80 font-medium tracking-wider uppercase">GDC COLLEGE TANK</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsSidebarOpen(false)}
              className="rounded-lg p-2 text-slate-300 hover:bg-[#0a3345] hover:text-white md:hidden"
              aria-label="Close navigation menu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Navigation Items */}
          <nav className="px-3 py-6 space-y-1.5 font-medium text-sm">
            <button
              onClick={() => handleTabSelect('dashboard')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-left ${activeTab === 'dashboard' ? 'bg-[#13485b] text-white font-semibold shadow-md' : 'text-slate-300 hover:bg-[#0a3345] hover:text-white'}`}
            >
              <LayoutGrid className="w-5 h-5 text-teal-400" />
              <span>Dashboard</span>
            </button>

            <button
              onClick={() => handleTabSelect('admissions')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-200 text-left ${activeTab === 'admissions' ? 'bg-[#13485b] text-white font-semibold shadow-md' : 'text-slate-300 hover:bg-[#0a3345] hover:text-white'}`}
            >
              <div className="flex items-center gap-3">
                <FileText className="w-5 h-5 text-cyan-400" />
                <span>Admissions & Merit List</span>
              </div>
              {!clearedBadges.admissions && pendingAdmissionsCount > 0 && (
                <span className="bg-cyan-500/30 text-cyan-200 text-xs font-bold px-2 py-0.5 rounded-full border border-cyan-400/40">
                  {pendingAdmissionsCount}
                </span>
              )}
            </button>

            <button
              onClick={() => handleTabSelect('faculty')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-left ${activeTab === 'faculty' ? 'bg-[#13485b] text-white font-semibold shadow-md' : 'text-slate-300 hover:bg-[#0a3345] hover:text-white'}`}
            >
              <UserCheck className="w-5 h-5 text-indigo-400" />
              <span>Faculty Management</span>
            </button>

            <button
              onClick={() => handleTabSelect('fee_records')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-left ${activeTab === 'fee_records' ? 'bg-[#13485b] text-white font-semibold shadow-md' : 'text-slate-300 hover:bg-[#0a3345] hover:text-white'}`}
            >
              <CreditCard className="w-5 h-5 text-emerald-400" />
              <span>Fee Records</span>
            </button>

            <button
              onClick={() => handleTabSelect('media_gallery')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-200 text-left ${activeTab === 'media_gallery' ? 'bg-[#13485b] text-white font-semibold shadow-md' : 'text-slate-300 hover:bg-[#0a3345] hover:text-white'}`}
            >
              <div className="flex items-center gap-3">
                <ImageIcon className="w-5 h-5 text-amber-400" />
                <span>Media Gallery Moderation</span>
              </div>
              {!clearedBadges.media_gallery && pendingMediaCount > 0 && (
                <span className="bg-amber-500 text-slate-950 text-xs font-bold px-2 py-0.5 rounded-full shadow-sm">
                  {pendingMediaCount}
                </span>
              )}
            </button>

            <button
              onClick={() => handleTabSelect('examination_circulars')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-left ${activeTab === 'examination_circulars' ? 'bg-[#13485b] text-white font-semibold shadow-md' : 'text-slate-300 hover:bg-[#0a3345] hover:text-white'}`}
            >
              <ClipboardList className="w-5 h-5 text-violet-400" />
              <span>Examination / Circulars</span>
            </button>

            <button
              onClick={() => handleTabSelect('notice_board')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-left ${activeTab === 'notice_board' ? 'bg-[#13485b] text-white font-semibold shadow-md' : 'text-slate-300 hover:bg-[#0a3345] hover:text-white'}`}
            >
              <Megaphone className="w-5 h-5 text-amber-400" />
              <span>Entry Notice Board &amp; Ticker</span>
            </button>

            <button
              onClick={() => handleTabSelect('ai_governance')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-left ${activeTab === 'ai_governance' ? 'bg-[#13485b] text-white font-semibold shadow-md' : 'text-slate-300 hover:bg-[#0a3345] hover:text-white'}`}
            >
              <ShieldCheck className="w-5 h-5 text-cyan-300" />
              <span>AI Governance</span>
            </button>

            <button
              onClick={() => handleTabSelect('settings')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-left ${activeTab === 'settings' ? 'bg-[#13485b] text-white font-semibold shadow-md' : 'text-slate-300 hover:bg-[#0a3345] hover:text-white'}`}
            >
              <Settings className="w-5 h-5 text-slate-400" />
              <span>Settings</span>
            </button>
          </nav>
        </div>

        {/* Sidebar Footer / Support & Logout */}
        <div className="p-4 border-t border-[#0d3e52] space-y-1.5 text-sm font-medium">
          <button
            onClick={() => handleTabSelect('help')}
            className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-200 text-left ${activeTab === 'help' ? 'bg-[#13485b] text-white font-semibold' : 'text-slate-300 hover:bg-[#0a3345] hover:text-white'}`}
          >
            <HelpCircle className="w-5 h-5 text-sky-400" />
            <span>Help & Support</span>
          </button>

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-rose-300 hover:bg-rose-950/40 hover:text-rose-200 transition-all duration-200 text-left font-semibold"
          >
            <LogOut className="w-5 h-5 text-rose-400" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* ---------------- MAIN CONTENT AREA ---------------- */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        
        <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 px-4 py-4 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 sm:px-6">
          <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-gradient-to-r from-white via-white to-teal-50/70 p-4 shadow-sm dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-teal-950/30 sm:p-5 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setIsSidebarOpen(true)}
              className="rounded-xl border border-slate-200 p-2 text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800 md:hidden"
              aria-label="Open navigation menu"
              aria-expanded={isSidebarOpen}
              aria-controls="admin-sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className={`flex h-12 w-12 shrink-0 items-center justify-center text-teal-700 shadow-sm ${activeTab === 'ai_governance' ? 'rounded-full border border-amber-300 bg-white p-0.5' : 'rounded-2xl border border-teal-200 bg-teal-50 dark:border-teal-900 dark:bg-teal-950/60 dark:text-teal-300'}`}>
              {activeTab === 'ai_governance' ? (
                <img alt="College Dost AI emblem" className="h-full w-full rounded-full border border-amber-300 bg-white p-1 object-contain" src={collegeDostEmblem} />
              ) : <PageIcon className="h-6 w-6" />}
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-[.18em] text-teal-700 dark:text-teal-400">{pageMeta.eyebrow}</span>
              <h1 className="truncate text-xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-2xl">{pageMeta.title}</h1>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-500 dark:text-slate-400">{pageMeta.subtitle}</p>
            </div>
          </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
              {activeTab !== 'ai_governance' && <button
                type="button"
                onClick={headerAction.onClick}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2"
              >
                <HeaderActionIcon className="h-4 w-4" />
                {headerAction.label}
              </button>}
              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 pt-3 dark:border-slate-800 sm:border-l sm:border-t-0 sm:pl-3 sm:pt-0">
                {activeTab === 'admissions' && (
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(event) => handleSearchChange(event.target.value)}
                      placeholder="Search name or ID"
                      aria-label="Search admissions by name or student ID"
                      className="w-44 rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-800 transition focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 sm:w-52"
                    />
                  </div>
                )}
                <button
                  type="button"
                  onClick={toggleDark}
                  className="rounded-xl border border-slate-200 p-2.5 text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
                  title="Toggle Theme"
                  aria-label="Toggle dark mode"
                >
                  {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => showToast(`${pendingAdmissionsCount} pending admissions and ${pendingMediaCount} pending media uploads.`, 'info')}
                  aria-label={`Notifications: ${pendingAdmissionsCount} pending admissions and ${pendingMediaCount} pending media uploads`}
                  className="relative rounded-xl border border-slate-200 p-2.5 text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <Bell className="h-4 w-4" />
                  {(pendingAdmissionsCount > 0 || pendingMediaCount > 0) && <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 animate-pulse rounded-full bg-rose-500 ring-2 ring-white dark:ring-slate-900" />}
                </button>
                <div className="flex items-center gap-2 border-l border-slate-200 pl-2 dark:border-slate-800">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-900 text-sm font-bold text-white shadow-sm">A</div>
                  <div className="hidden min-w-0 flex-col text-left lg:flex">
                    <span className="max-w-32 truncate text-xs font-bold leading-tight text-slate-900 dark:text-white">College Admin</span>
                    <span className="text-[10px] font-medium text-slate-400">Administrator</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Content Body based on activeTab */}
        <div key={activeTab} className="admin-content-enter w-full min-w-0 space-y-6 p-4 sm:p-6">
          {adminDataError && (
            <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
              Local dashboard data is unavailable: {adminDataError}
            </div>
          )}
          {isLoadingAdminData && (
            <p role="status" className="text-sm text-slate-500">Loading local dashboard recordsâ€¦</p>
          )}
          {/* Dashboard overview and admissions management */}
          {(activeTab === 'admissions' || activeTab === 'dashboard') && (
            <>
              {/* ---------------- TOP METRICS CARDS ---------------- */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4">
                <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300"><Users className="h-5 w-5" /></span>
                      <div>
                        <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Total Applications</h2>
                        <p className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">{admissions.length.toLocaleString()}</p>
                      </div>
                    </div>
                    {applicationTrend ? (
                      <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold ${applicationTrend.change < 0 ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300' : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'}`}>
                        {applicationTrend.change > 0 ? <TrendingUp className="h-3 w-3" /> : applicationTrend.change < 0 ? <TrendingDown className="h-3 w-3" /> : <Minus className="h-3 w-3" />}
                        {applicationTrend.change > 0 ? '+' : ''}{applicationTrend.change} vs prior 30 days
                      </span>
                    ) : (
                      <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">No dates recorded</span>
                    )}
                  </div>
                  <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                    {applicationTrend ? `${applicationTrend.currentPeriod} submitted in the last 30 days` : 'Live count from admission records'}
                  </p>
                </article>

                <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300"><Clock className="h-5 w-5" /></span>
                      <div>
                        <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Pending Verifications</h2>
                        <p className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">{pendingAdmissionsCount.toLocaleString()}</p>
                      </div>
                    </div>
                    <span className="rounded-full bg-amber-50 px-2 py-1 text-[10px] font-bold text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                      {pendingAdmissionsCount ? 'Needs review' : 'Up to date'}
                    </span>
                  </div>
                  <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">Applications awaiting an admission decision</p>
                </article>

                <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"><Wallet className="h-5 w-5" /></span>
                      <div>
                        <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Fee Collected &amp; Verified</h2>
                        <p className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">{formatDashboardAmount(feeCollectedTotal)}</p>
                      </div>
                    </div>
                    <span className="rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                      {verifiedPaymentsCount.toLocaleString()} verified
                    </span>
                  </div>
                  <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">Verified receipts from Fee Records</p>
                </article>

                <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300"><UserCheck className="h-5 w-5" /></span>
                      <div>
                        <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Faculty Members</h2>
                        <p className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">{facultyMembers.length.toLocaleString()}</p>
                      </div>
                    </div>
                    <span className="rounded-full bg-sky-50 px-2 py-1 text-[10px] font-bold text-sky-800 dark:bg-sky-950/50 dark:text-sky-300">Current profiles</span>
                  </div>
                  <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">Profiles managed in Faculty Management</p>
                </article>
              </div>

              {activeTab === 'dashboard' && (
                <div className="space-y-6">
                  <section className="grid gap-6 xl:grid-cols-2">
                    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
                      <div className="mb-4 flex items-start justify-between gap-3">
                        <div>
                          <h2 className="font-bold text-slate-900 dark:text-white">Admission Applications Trend</h2>
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Live application counts grouped by program</p>
                        </div>
                        <span className="rounded-xl bg-teal-50 p-2 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300"><BarChart3 className="h-5 w-5" /></span>
                      </div>
                      <AdmissionsProgramLineChart data={admissionApplicationsByProgram} />
                    </article>

                    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
                      <div className="mb-4 flex items-start justify-between gap-3">
                        <div>
                          <h2 className="font-bold text-slate-900 dark:text-white">Fee Status by Program</h2>
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Recorded amounts split by verification status</p>
                        </div>
                        <span className="rounded-xl bg-emerald-50 p-2 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"><CircleDollarSign className="h-5 w-5" /></span>
                      </div>
                      {feeStatusByProgram.length === 0 ? (
                        <p className="py-12 text-center text-sm text-slate-500">No fee records with amounts are available yet.</p>
                      ) : (
                        <>
                          <div className="mb-4 flex flex-wrap gap-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                            <span className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />Collected</span>
                            <span className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-amber-400" />Pending</span>
                          </div>
                          <div className="space-y-4">
                            {feeStatusByProgram.map((item) => {
                              const maxAmount = Math.max(...feeStatusByProgram.map((entry) => entry.collected + entry.pending), 1);
                              return (
                                <div key={item.program}>
                                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                                    <span className="font-semibold text-slate-700 dark:text-slate-200">{item.program}</span>
                                    <span className="text-slate-500 dark:text-slate-400">Collected {formatDashboardAmount(item.collected)} Â· Pending {formatDashboardAmount(item.pending)}</span>
                                  </div>
                                  <div className="flex h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800" role="img" aria-label={`${item.program}: ${formatDashboardAmount(item.collected)} collected, ${formatDashboardAmount(item.pending)} pending`}>
                                    <span className="h-full bg-emerald-600" style={{ width: `${(item.collected / maxAmount) * 100}%` }} />
                                    <span className="h-full bg-amber-400" style={{ width: `${(item.pending / maxAmount) * 100}%` }} />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </>
                      )}
                    </article>
                  </section>

                  <section className="grid gap-6 xl:grid-cols-2">
                    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 xl:col-span-2">
                      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800 sm:px-6">
                        <div>
                          <h2 className="font-bold text-slate-900 dark:text-white">Recent Applications</h2>
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Latest records from the admission register</p>
                        </div>
                        <button type="button" onClick={() => handleTabSelect('admissions')} className="text-xs font-bold text-teal-700 hover:underline dark:text-teal-300">Open admissions</button>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[640px] text-left text-xs">
                          <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                            <tr>
                              <th className="px-5 py-3">Applicant</th>
                              <th className="px-5 py-3">Program</th>
                              <th className="px-5 py-3">Applied</th>
                              <th className="px-5 py-3">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {recentAdmissions.length === 0 ? (
                              <tr><td colSpan={4} className="px-5 py-10 text-center text-sm text-slate-500">No admission applications have been submitted.</td></tr>
                            ) : recentAdmissions.map((admission) => (
                              <tr key={admission.regId} className="text-slate-700 dark:text-slate-200">
                                <td className="px-5 py-3">
                                  <p className="font-bold text-slate-900 dark:text-white">{admission.fullName || 'Name not recorded'}</p>
                                  <p className="mt-0.5 text-[10px] text-slate-500">{admission.regId}</p>
                                </td>
                                <td className="px-5 py-3">{admission.program || 'Program not specified'}</td>
                                <td className="px-5 py-3">{formatDashboardDate(getAdmissionDate(admission))}</td>
                                <td className="px-5 py-3">
                                  <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${admission.feeVerified === true ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'}`}>
                                    {admission.feeVerified === true ? 'Verified' : 'Pending'}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </article>

                    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
                      <div className="mb-5">
                        <h2 className="font-bold text-slate-900 dark:text-white">Program Enrollment Breakdown</h2>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Applications grouped from submitted program choices</p>
                      </div>
                      <ProgramEnrollmentDonut data={admissionApplicationsByProgram} total={admissions.length} />
                    </article>

                    <article className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
                        <div>
                          <h2 className="font-bold text-slate-900 dark:text-white">Recent Notices &amp; Circulars</h2>
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Published examination documents</p>
                        </div>
                        <button type="button" onClick={() => handleTabSelect('examination_circulars')} className="text-xs font-bold text-teal-700 hover:underline dark:text-teal-300">Manage</button>
                      </div>
                      {recentCirculars.length === 0 ? (
                        <p className="px-5 py-10 text-center text-sm text-slate-500">No examination circulars have been published.</p>
                      ) : (
                        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                          {recentCirculars.map((circular) => (
                            <li key={circular.id} className="flex items-start gap-3 px-5 py-4">
                              <span className="mt-0.5 rounded-lg bg-sky-50 p-2 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300"><FileText className="h-4 w-4" /></span>
                              <div className="min-w-0 flex-1">
                                <p className="break-words text-sm font-semibold text-slate-800 dark:text-slate-100">{circular.title || circular.filename || 'Untitled circular'}</p>
                                <div className="mt-2 flex flex-wrap items-center gap-2">
                                  <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-teal-800 dark:bg-teal-950/50 dark:text-teal-300">
                                    {circular.category || 'Circular'}
                                  </span>
                                  <p className="flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400"><CalendarDays className="h-3 w-3" />Published {formatDashboardDate(getCircularDate(circular))}</p>
                                </div>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </article>
                  </section>
                </div>
              )}

              {activeTab === 'admissions' && (
              <>
              <section className="mb-5 rounded-2xl border border-teal-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
                <div className="mb-5 flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
                    <FileUp className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="font-bold text-slate-900 dark:text-white">Generate &amp; Publish Merit List PDF</h2>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500">
                      Build the official Session 2026-27 PDF from captured applications and publish it to the public Merit List page.
                    </p>
                  </div>
                </div>
                <form onSubmit={handlePublishMeritList} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 xl:col-span-2">
                    Program
                    <select required value={meritPublishProgram} onChange={(event) => setMeritPublishProgram(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" disabled={!meritProgramOptions.length}>
                      {meritProgramOptions.length
                        ? meritProgramOptions.map((program) => <option key={program}>{program}</option>)
                        : <option value="">No applications submitted</option>}
                    </select>
                  </label>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    Quota
                    <select value={meritPublishQuota} onChange={(event) => setMeritPublishQuota(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800">
                      {meritQuotaOptions.map((quota) => <option key={quota}>{quota}</option>)}
                    </select>
                  </label>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    Merit List Round
                    <select value={meritPublishRound} onChange={(event) => setMeritPublishRound(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800">
                      <option value="1">1st Merit List</option>
                      <option value="2">2nd Merit List</option>
                      <option value="3">3rd Merit List</option>
                    </select>
                  </label>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    Merit Status
                    <select value={meritPublishStatus} onChange={(event) => setMeritPublishStatus(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800">
                      <option value="All">All statuses</option>
                      <option>Pending</option>
                      <option>Eligible</option>
                      <option>Selected</option>
                      <option>Not Selected</option>
                    </select>
                  </label>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    Published Date
                    <input type="date" required value={meritPublishDate} onChange={(event) => setMeritPublishDate(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
                  </label>
                  <div className="flex flex-wrap items-end justify-between gap-3 sm:col-span-2 xl:col-span-6">
                    <p className="text-xs text-slate-500" aria-live="polite">
                      {meritPublishCandidates.length} applicant{meritPublishCandidates.length === 1 ? '' : 's'} will be ranked by merit.
                    </p>
                    <button type="submit" disabled={isPublishingMerit || !meritPublishProgram || !meritPublishCandidates.length} className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-xs font-bold text-white shadow-sm hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50">
                      <FileUp className="h-4 w-4" />
                      {isPublishingMerit ? 'Generating PDF & publishingâ€¦' : 'Generate & Publish PDF'}
                    </button>
                  </div>
                </form>
                <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200">Published lists</h3>
                    <Link to="/merit-list" target="_blank" className="text-xs font-semibold text-teal-700 hover:underline dark:text-teal-300">Open public Merit List page</Link>
                  </div>
                  {publishedMeritLists.length === 0 ? (
                    <p className="text-xs text-slate-500">No merit lists have been published yet.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {publishedMeritLists.slice(0, 6).map((list) => (
                        <div key={list.id} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700">
                          <a href={list.pdf_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-3 py-2 text-[11px] font-semibold text-slate-700 hover:text-teal-800 dark:text-slate-300 dark:hover:text-teal-300">
                            <FileText className="h-3.5 w-3.5" />
                            {list.program} Â· Round {list.round_number}
                          </a>
                          <button
                            type="button"
                            onClick={() => handleDeletePublishedMeritList(list)}
                            aria-label={`Remove ${list.program} Round ${list.round_number} merit list`}
                            className="mr-1 rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/40"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>
              {/* ---------------- FILTER & CONTROLS BAR ---------------- */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
                
                {/* Left Side Filters */}
                <div className="flex items-center gap-3 w-full sm:w-auto flex-wrap">
                  {/* Table Search Input */}
                  <div className="relative w-full sm:w-64">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input 
                      type="text" 
                      value={searchQuery}
                      onChange={(e) => handleSearchChange(e.target.value)}
                      placeholder="Search name, application ID, or roll number..."
                      className="w-full bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs sm:text-sm pl-9 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>

                  {/* Program Selector */}
                  <select
                    value={selectedProgram}
                    onChange={(e) => setSelectedProgram(e.target.value)}
                    className="bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs sm:text-sm px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500 font-medium cursor-pointer"
                  >
                    <option value="All">All programs</option>
                    <option value="BS">BS Programs</option>
                    <option value="FSc">FSc / Intermediate</option>
                    <option value="Matric">Matric / SSC</option>
                    {meritProgramOptions.map((program) => <option key={program} value={program}>{program}</option>)}
                  </select>
                  <select
                    aria-label="Filter admissions by merit status"
                    value={meritStatusFilter}
                    onChange={(e) => setMeritStatusFilter(e.target.value)}
                    className="bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs sm:text-sm px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500 font-medium cursor-pointer"
                  >
                    <option value="All">All merit statuses</option>
                    <option>Pending</option>
                    <option>Eligible</option>
                    <option>Selected</option>
                    <option>Not Selected</option>
                  </select>

                  {/* Sort Selector */}
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs sm:text-sm px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500 font-medium cursor-pointer"
                  >
                    <option value="merit">Sort by: Merit %</option>
                    <option value="name">Sort by: Name</option>
                    <option value="id">Sort by: Student ID</option>
                    <option value="marks">Sort by: Marks</option>
                  </select>
                </div>

              </div>

              {/* ---------------- ADMISSIONS & MERIT LIST TABLE ---------------- */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
                
                {/* Table Section Header */}
                <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white font-sans">
                      Recent Admissions &amp; Merit List
                    </h2>
                    <p className="text-xs text-slate-500">Applications are private until an admin publishes a merit-list snapshot.</p>
                  </div>
                  <div className="flex items-center gap-3 flex-wrap">
                    <div className="flex items-center gap-2 bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800 text-xs font-bold px-3 py-1 rounded-full">
                      <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
                      <span>{pendingAdmissionsCount} pending moderation</span>
                    </div>
                    {admissions.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowClearAllConfirm(true)}
                        className="inline-flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs px-3 py-1.5 rounded-xl shadow-sm transition-all"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Clear All Records
                      </button>
                    )}
                  </div>
                </div>

                {/* Table Content */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-slate-50/80 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase font-bold text-[11px] tracking-wider border-b border-slate-100 dark:border-slate-800">
                        <th className="py-3.5 px-6">Student ID</th>
                        <th className="py-3.5 px-6">Student Name</th>
                        <th className="py-3.5 px-6">Roll Number</th>
                        <th className="py-3.5 px-6">Program</th>
                        <th className="py-3.5 px-6">Quota</th>
                        <th className="py-3.5 px-6">Marks</th>
                        <th className="py-3.5 px-6">Merit %</th>
                        <th className="py-3.5 px-6">Merit Status</th>
                        <th className="py-3.5 px-6">Payment Status</th>
                        <th className="py-3.5 px-6 text-center">Admin Action</th>
                        <th className="py-3.5 px-4 text-center">Delete</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium text-slate-700 dark:text-slate-200">
                      {filteredAdmissions.length === 0 ? (
                        <tr>
                          <td colSpan={11} className="py-8 text-center text-slate-400 font-semibold">
                            No student admission records found matching "{searchQuery}".
                          </td>
                        </tr>
                      ) : (
                        filteredAdmissions.map((st) => (
                          <tr key={st.regId} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                            
                            {/* Student ID */}
                            <td className="py-4 px-6 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                              {st.regId}
                            </td>

                            {/* Student Name */}
                            <td className="py-4 px-6 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                              {st.fullName}
                            </td>

                            <td className="py-4 px-6 whitespace-nowrap">
                              <input
                                aria-label={`Roll number for ${st.fullName}`}
                                value={st.rollNumber || ''}
                                onChange={(event) => {
                                  const rollNumber = event.target.value;
                                  setAdmissions((current) => current.map((item) =>
                                    item.regId === st.regId ? { ...item, rollNumber } : item
                                  ));
                                }}
                                onBlur={(event) => updateAdmission(st.regId, { rollNumber: event.target.value.trim() })}
                                className="w-28 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                                placeholder="Optional"
                              />
                            </td>

                            {/* Program */}
                            <td className="py-4 px-6 whitespace-nowrap text-slate-600 dark:text-slate-300">
                              {st.program}
                            </td>

                            <td className="py-4 px-6 whitespace-nowrap">
                              <select
                                aria-label={`Quota for ${st.fullName}`}
                                value={st.quota || 'Open Merit'}
                                onChange={(event) => updateAdmission(st.regId, { quota: event.target.value })}
                                className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                              >
                                {meritQuotaOptions.map((quota) => <option key={quota}>{quota}</option>)}
                              </select>
                            </td>

                            {/* Marks */}
                            <td className="py-4 px-6 whitespace-nowrap">
                              {st.marksText || `${st.matricMarks}/${st.matricTotal}`}
                            </td>

                            {/* Merit % */}
                            <td className="py-4 px-6 whitespace-nowrap">
                              <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${st.meritPct >= 70 ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'}`}>
                                {st.meritPct}%
                              </span>
                            </td>

                            <td className="py-4 px-6 whitespace-nowrap">
                              <select
                                aria-label={`Merit status for ${st.fullName}`}
                                value={st.meritStatus || 'Pending'}
                                onChange={(event) => handleMeritStatusChange(st, event.target.value)}
                                className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                              >
                                <option>Pending</option>
                                <option>Eligible</option>
                                <option>Selected</option>
                                <option>Not Selected</option>
                              </select>
                            </td>

                            {/* Payment Status */}
                            <td className="py-4 px-6 whitespace-nowrap">
                              {st.feeVerified === true ? (
                                <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                                  <div className="w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px]">âœ“</div>
                                  <span>Payment verified{st.paymentMethod ? ` Â· ${st.paymentMethod}` : ''}</span>
                                </div>
                              ) : st.trxId || st.feeSlipPath || st.feeSlipName ? (
                                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
                                  <div className="w-4 h-4 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center text-[10px]">â±</div>
                                  <span>Payment submitted Â· pending verification</span>
                                </div>
                              ) : (
                                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
                                  <div className="w-4 h-4 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center text-[10px]">â±</div>
                                  <span>Pending</span>
                                </div>
                              )}
                            </td>

                            {/* Admin Action Buttons */}
                            <td className="py-4 px-6 whitespace-nowrap text-center">
                              {st.status === 'approved' ? (
                                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold text-xs">
                                  <CheckCircle className="w-3.5 h-3.5" /> Approved
                                </span>
                              ) : st.status === 'rejected' ? (
                                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 font-bold text-xs">
                                  <XCircle className="w-3.5 h-3.5" /> Rejected
                                </span>
                              ) : (
                                <div className="flex items-center justify-center gap-2">
                                  <button
                                    onClick={() => handleApproveAdmission(st.regId)}
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-3.5 py-1.5 rounded-lg flex items-center gap-1 shadow-sm transition-all"
                                  >
                                    <Check className="w-3.5 h-3.5" /> Approve
                                  </button>
                                  <button
                                    onClick={() => handleRejectAdmission(st.regId)}
                                    className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs px-3.5 py-1.5 rounded-lg flex items-center gap-1 shadow-sm transition-all"
                                  >
                                    <X className="w-3.5 h-3.5" /> Reject
                                  </button>
                                </div>
                              )}
                            </td>

                            {/* Individual Delete Button */}
                            <td className="py-4 px-4 whitespace-nowrap text-center">
                              <button
                                onClick={() => handleDeleteAdmission(st.regId)}
                                title="Delete this admission record"
                                className="text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 p-1.5 rounded-lg transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
          </table>
        </div>
      </div>
      </>
    )}
              </>
            )}


{/* ------------ FACULTY MANAGEMENT TAB ------------- */}
{activeTab === 'faculty' && (
  <div className="space-y-6">
              {facultyMembers.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  No faculty profiles are available. Add a profile to show it on the public Faculty page in this browser profile.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                  {facultyMembers.map((member) => (
                    <article key={member.id} className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:flex-row">
                      <div className="h-20 w-20 flex-shrink-0 overflow-hidden rounded-full bg-teal-50 dark:bg-slate-800">
                        {member.photo_url ? (
                          <img src={member.photo_url} alt={member.name} className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-teal-600 dark:text-teal-300">
                            <Users className="h-9 w-9" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <h2 className="font-bold text-slate-900 dark:text-white">{member.name}</h2>
                            <p className="mt-1 text-xs font-semibold text-teal-700 dark:text-teal-300">{member.designation}</p>
                          </div>
                          {member.is_hod && <span className="rounded-full bg-teal-50 px-2.5 py-1 text-[10px] font-bold uppercase text-teal-700 dark:bg-teal-950/50 dark:text-teal-300">HOD</span>}
                        </div>
                        <p className="mt-3 text-xs text-slate-600 dark:text-slate-300">{member.department}</p>
                        <p className="mt-1 text-xs text-slate-500">{member.qualification}</p>
                        {member.contact && <p className="mt-1 break-all text-xs text-slate-500">{member.contact}</p>}
                        <div className="mt-4 flex gap-2">
                          <button type="button" onClick={() => openFacultyForm(member)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
                            <Edit3 className="mr-1 inline h-3.5 w-3.5" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteFaculty(member)}
                            disabled={deletingFacultyId === member.id}
                            className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50 disabled:cursor-wait disabled:opacity-60 dark:border-rose-900 dark:text-rose-300 dark:hover:bg-rose-950/40"
                          >
                            {deletingFacultyId === member.id ? <RefreshCw className="mr-1 inline h-3.5 w-3.5 animate-spin" /> : <Trash2 className="mr-1 inline h-3.5 w-3.5" />}
                            {deletingFacultyId === member.id ? 'Deletingâ€¦' : 'Delete'}
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}

              {isFacultyModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4">
                  <form onSubmit={handleSaveFaculty} className="relative my-auto max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
                    <button type="button" onClick={closeFacultyForm} className="absolute right-4 top-4 rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Close faculty form">
                      <X className="h-5 w-5" />
                    </button>
                    <div>
                      <h2 className="pr-10 text-lg font-bold text-slate-900 dark:text-white">{facultyDraft.id ? 'Edit Faculty Profile' : 'Add Faculty Profile'}</h2>
                      <p className="mt-1 text-xs text-slate-500">Profiles are saved in this browser profile and appear on its public Faculty page.</p>
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {[
                        ['name', 'Name', true],
                        ['designation', 'Designation', true],
                        ['department', 'Department', true],
                        ['qualification', 'Qualification', true],
                        ['contact', 'Email / Contact', false]
                      ].map(([field, label, required]) => (
                        <label key={field} className={`block text-xs font-bold text-slate-600 dark:text-slate-300 ${field === 'qualification' || field === 'contact' ? 'sm:col-span-2' : ''}`}>
                          <span className="mb-1 block uppercase">{label}</span>
                          <input
                            type={field === 'contact' ? 'email' : 'text'}
                            required={required}
                            maxLength={500}
                            value={facultyDraft[field] || ''}
                            onChange={(event) => setFacultyDraft(current => ({ ...current, [field]: event.target.value }))}
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          />
                        </label>
                      ))}
                    </div>
                    <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                      <input
                        type="checkbox"
                        checked={facultyDraft.is_hod === true}
                        onChange={(event) => setFacultyDraft(current => ({ ...current, is_hod: event.target.checked }))}
                        className="h-4 w-4 accent-teal-700"
                      />
                      Mark as Head of Department (HOD)
                    </label>
                    <div>
                      <label htmlFor="faculty-photo" className="mb-1 block text-xs font-bold uppercase text-slate-500">Profile Photo (JPEG, PNG, WebP or GIF; max 5 MB)</label>
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-teal-50 dark:border-slate-700 dark:bg-slate-800">
                          {facultyPhotoPreview
                            ? <img src={facultyPhotoPreview} alt="Faculty profile preview" className="h-full w-full object-cover" />
                            : <Users className="h-7 w-7 text-teal-600 dark:text-teal-300" />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <input
                            id="faculty-photo"
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/gif"
                            onChange={(event) => {
                              const file = event.currentTarget.files?.[0];
                              if (!file) return;
                              if (file.size > 5 * 1024 * 1024 || !/^image\/(jpeg|png|webp|gif)$/.test(file.type)) {
                                setFacultyFormError('Choose a JPEG, PNG, WebP, or GIF image no larger than 5 MB.');
                                event.currentTarget.value = '';
                                return;
                              }
                              setFacultyPhotoFile(file);
                              setFacultyPhotoName(file.name);
                              setFacultyFormError('');
                            }}
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                          />
                          <p className="mt-1 text-xs text-slate-500">{facultyPhotoName || (facultyDraft.photo_url ? 'Current profile photo will be kept unless replaced.' : 'No photo selected.')}</p>
                        </div>
                      </div>
                    </div>
                    {facultyFormError && <p role="alert" className="text-sm font-semibold text-rose-600">{facultyFormError}</p>}
                    <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                      <button type="button" onClick={closeFacultyForm} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300">Cancel</button>
                      <button type="submit" disabled={isSavingFaculty} className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-60">
                        {isSavingFaculty ? 'Savingâ€¦' : 'Save Profile'}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          )}

          {/* ---------------- FEE RECORDS TAB ---------------- */}
          {activeTab === 'fee_records' && (
            <div className="space-y-6">
              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">Fee Collection Summary</h2>
                    <p className="text-xs text-slate-500">Review submitted payment details, verification status and any recorded amounts.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
                  <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-4 rounded-xl">
                    <span className="text-xs text-emerald-700 dark:text-emerald-400 font-bold uppercase">Verified Payments</span>
                    <div className="text-2xl font-extrabold text-emerald-900 dark:text-emerald-200 mt-1">{verifiedPaymentsCount.toLocaleString()}</div>
                  </div>
                  <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-4 rounded-xl">
                    <span className="text-xs text-amber-700 dark:text-amber-400 font-bold uppercase">Pending Fee Records</span>
                    <div className="text-2xl font-extrabold text-amber-900 dark:text-amber-200 mt-1">{pendingPaymentsCount.toLocaleString()}</div>
                  </div>
                  <div className="bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 p-4 rounded-xl">
                    <span className="text-xs text-sky-700 dark:text-sky-400 font-bold uppercase">Total Fee Records</span>
                    <div className="text-2xl font-extrabold text-sky-900 dark:text-sky-200 mt-1">{feeRecordsCount.toLocaleString()}</div>
                  </div>
                  <div className="bg-violet-50 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-800 p-4 rounded-xl">
                    <span className="text-xs text-violet-700 dark:text-violet-400 font-bold uppercase">Verified Fee Amount</span>
                    <div className="text-2xl font-extrabold text-violet-900 dark:text-violet-200 mt-1">{feeAmountRecordsCount > 0 ? `Rs ${feeCollectedTotal.toLocaleString()}` : 'No amount recorded'}</div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-800 text-slate-500 uppercase font-bold text-[11px]">
                        <th className="p-3">Student Name</th>
                        <th className="p-3">Program / Session</th>
                        <th className="p-3">Amount</th>
                        <th className="p-3">Payment Method</th>
                        <th className="p-3">TRX ID</th>
                        <th className="p-3">Receipt Status</th>
                        <th className="p-3">Verification</th>
                        <th className="p-3">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {feeRecordAdmissions.map(st => {
                        const draft = feeEditDrafts[st.regId] || {};
                        const rawReceiptUrl = st.feeSlipUrl || st.feeSlipPath || '';
                        const receiptUrl = getSafeReceiptUrl(rawReceiptUrl);
                        const hasReceipt = Boolean(rawReceiptUrl || st.feeSlipName);
                        return (
                        <tr key={st.regId} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                          <td className="p-3 font-semibold text-slate-900 dark:text-white">{st.fullName}</td>
                          <td className="p-3">
                            <span className="block font-medium text-slate-800 dark:text-slate-200">{st.program || 'Program not specified'}</span>
                            <span className="mt-1 block text-[10px] text-slate-500">{getSessionLabel(st)}</span>
                          </td>
                          <td className="p-3">
                            <input
                              aria-label={`Fee amount for ${st.fullName}`}
                              type="number"
                              min="0"
                              step="0.01"
                              value={draft.feeAmount ?? getAdmissionFeeAmount(st)}
                              onChange={(event) => updateFeeDraft(st.regId, 'feeAmount', event.target.value)}
                              placeholder="Enter amount"
                              className="w-28 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                            />
                            <div className="mt-1 text-[10px] text-slate-500">{formatRecordedFeeAmount(st)}</div>
                          </td>
                          <td className="p-3">
                            <input
                              aria-label={`Payment method for ${st.fullName}`}
                              value={draft.paymentMethod ?? st.paymentMethod ?? ''}
                              onChange={(event) => updateFeeDraft(st.regId, 'paymentMethod', event.target.value)}
                              className="w-28 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                            />
                          </td>
                          <td className="p-3 min-w-40">
                            <input
                              aria-label={`Transaction ID for ${st.fullName}`}
                              value={draft.trxId ?? st.trxId ?? ''}
                              maxLength={11}
                              inputMode="numeric"
                              onChange={(event) => updateFeeDraft(st.regId, 'trxId', normalizeTrxId(event.target.value))}
                              className="w-36 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                            />
                            {st.trxDuplicate && <span className="mt-1 inline-block rounded bg-red-100 px-2 py-1 text-[10px] font-extrabold uppercase text-red-700 dark:bg-red-950/50 dark:text-red-300">Duplicate TRX ID</span>}
                          </td>
                          <td className="p-3">
                            <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${hasReceipt ? 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>
                              {hasReceipt ? 'Uploaded' : 'Missing'}
                            </span>
                          </td>
                          <td className="p-3">
                            <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${st.feeVerified === true ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'}`}>
                              {st.feeVerified === true ? 'Verified' : st.paymentStatus === 'rejected' ? 'Rejected' : 'Pending Admin Verification'}
                            </span>
                          </td>
                          <td className="p-3">
                            <div className="flex min-w-40 flex-col items-start gap-2">
                              {receiptUrl ? (
                                <a href={receiptUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-teal-700 underline dark:text-teal-300">
                                  View {st.feeSlipName || 'receipt'}
                                </a>
                              ) : (
                                <span className="text-xs text-slate-500">{hasReceipt ? 'Receipt URL unavailable' : 'No receipt file'}</span>
                              )}
                              <button
                                type="button"
                                onClick={() => handleSaveFeeDetails(st)}
                                disabled={!feeEditDrafts[st.regId] || !st.paymentId}
                                className="rounded-lg bg-slate-700 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                Save details
                              </button>
                              <div className="flex flex-wrap gap-2">
                                <button type="button" disabled={!st.paymentId} onClick={() => handleReviewFeePayment(st, 'verified')} className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white disabled:opacity-50">Approve</button>
                                <button type="button" disabled={!st.paymentId} onClick={() => handleReviewFeePayment(st, 'rejected')} className="rounded-lg bg-amber-600 px-2.5 py-1.5 text-xs font-bold text-white disabled:opacity-50">Reject</button>
                                <button type="button" disabled={!st.paymentId} onClick={() => handleDeleteFeePayment(st)} className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-bold text-white disabled:opacity-50">Delete</button>
                              </div>
                            </div>
                          </td>
                        </tr>
                      );})}
                      {admissions.length === 0 && (
                        <tr>
                          <td colSpan={8} className="p-6 text-center text-slate-500">No admission fee records have been submitted.</td>
                        </tr>
                      )}
                      {admissions.length > 0 && feeRecordAdmissions.length === 0 && (
                        <tr>
                          <td colSpan={8} className="p-6 text-center text-slate-500">Admissions are recorded, but no fee submissions or payment details are available.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ---------------- ADMIN UPLOAD MEDIA MODAL ---------------- */}
          {isAdminUploadOpen && (
            <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full p-6 sm:p-8 relative shadow-2xl border border-slate-200 dark:border-slate-800">
                <button
                  onClick={resetAdminUpload}
                  className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 dark:hover:text-white p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>

                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center">
                    <Upload className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white font-sans">Upload New Media</h3>
                    <p className="text-xs text-slate-500">Media uploaded by admin is auto-approved and instantly visible in the public gallery.</p>
                  </div>
                </div>

                {adminUploadSuccess ? (
                  <div className="bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 p-6 rounded-2xl text-center space-y-2">
                    <CheckCircle className="w-10 h-10 text-emerald-500 mx-auto" />
                    <h4 className="font-bold text-base">Published Successfully!</h4>
                    <p className="text-xs">Your media has been uploaded and is now live in the public gallery.</p>
                  </div>
                ) : (
                  <form onSubmit={handleAdminUploadMedia} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Title</label>
                      <input
                        type="text"
                        required
                        value={adminUploadTitle}
                        onChange={(e) => setAdminUploadTitle(e.target.value)}
                        placeholder="Enter media title..."
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Category</label>
                      <select
                        value={adminUploadCategory}
                        onChange={(e) => setAdminUploadCategory(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500 cursor-pointer"
                      >
                        <option value="facilities">Facilities</option>
                        <option value="sports">Sports</option>
                      </select>
                    </div>

                    <div>
                      <span className="block text-xs font-bold text-slate-500 uppercase mb-1">Photo / Video File</span>
                      <label
                        htmlFor="admin-media-file"
                        onDragOver={(event) => {
                          if (event) event.preventDefault();
                          setIsDraggingAdminUpload(true);
                        }}
                        onDragLeave={() => setIsDraggingAdminUpload(false)}
                        onDrop={(event) => {
                          if (event) event.preventDefault();
                          setIsDraggingAdminUpload(false);
                          handleAdminUploadFileChange(event.dataTransfer.files[0]);
                        }}
                        className={`flex min-h-28 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-5 text-center transition-colors ${
                          isDraggingAdminUpload
                            ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/30'
                            : 'border-slate-300 bg-slate-50 hover:border-teal-400 dark:border-slate-700 dark:bg-slate-800'
                        }`}
                      >
                        <input
                          id="admin-media-file"
                          type="file"
                          accept="image/*,video/*"
                          className="sr-only"
                          onChange={(event) => {
                            handleAdminUploadFileChange(event.currentTarget.files[0]);
                            event.currentTarget.value = '';
                          }}
                        />
                        {adminUploadFile ? (
                          <>
                            {isVideoMediaFile(adminUploadFile)
                              ? <Play className="mb-2 h-7 w-7 text-teal-600 dark:text-teal-400" />
                              : <ImageIcon className="mb-2 h-7 w-7 text-teal-600 dark:text-teal-400" />}
                            <span className="max-w-full truncate text-sm font-bold text-teal-700 dark:text-teal-300">{adminUploadFile.name}</span>
                            <span className="mt-1 text-xs text-slate-500">
                              {adminUploadFile.size > 1024 * 1024
                                ? `${(adminUploadFile.size / (1024 * 1024)).toFixed(1)} MB`
                                : `${Math.max(1, Math.round(adminUploadFile.size / 1024))} KB`}
                              {' Â· '}Click to replace
                            </span>
                          </>
                        ) : (
                          <>
                            <Upload className="mb-2 h-7 w-7 text-slate-400" />
                            <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                              <span className="text-teal-600 dark:text-teal-400">Choose a file</span> or drag it here
                            </span>
                            <span className="mt-1 text-xs text-slate-500">Supported images and videos, maximum 5 MB</span>
                          </>
                        )}
                      </label>
                      {adminUploadError && (
                        <p role="alert" className="mt-2 text-xs font-semibold text-rose-600 dark:text-rose-400">{adminUploadError}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Description (Optional)</label>
                      <textarea
                        rows={2}
                        value={adminUploadDesc}
                        onChange={(e) => setAdminUploadDesc(e.target.value)}
                        placeholder="Provide a brief caption or context..."
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                    </div>

                    <div className="pt-2 flex justify-end gap-3">
                      <button
                        type="button"
                        onClick={resetAdminUpload}
                        className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isUploadingAdminMedia}
                        className="bg-teal-600 hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60 text-white font-extrabold px-6 py-2.5 rounded-xl text-xs shadow-md transition-all cursor-pointer flex items-center gap-2"
                      >
                        <Upload className="w-4 h-4" /> {isUploadingAdminMedia ? 'Uploading...' : 'Upload & Publish'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          )}

          {/* ---------------- MEDIA GALLERY MODERATION TAB ---------------- */}
          {activeTab === 'media_gallery' && (
            <div className="space-y-6">
              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">Media Gallery Moderation Center</h2>
                    <p className="text-xs text-slate-500">Approve or review photo uploads from campus tours, sports galas, and lab practicals.</p>
                  </div>
                  <button
                    onClick={() => setIsAdminUploadOpen(true)}
                    className="inline-flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white font-bold px-4 py-2.5 rounded-xl text-xs shadow-md transition-all cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" /> Upload New Media
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {mediaUploads.length === 0 ? (
                    <div className="col-span-full text-center py-12 text-slate-400">
                      No media uploads pending moderation.
                    </div>
                  ) : (
                    mediaUploads.map((media) => (
                      <div key={media.id} className="border border-slate-200 dark:border-slate-800 rounded-2xl p-4 bg-slate-50 dark:bg-slate-800/50 flex flex-col justify-between">
                        <div>
                          <div className="relative h-44 rounded-xl overflow-hidden bg-black mb-3">
                            {media.type === 'video' ? (
                              <video
                                src={media.publicUrl}
                                muted
                                playsInline
                                preload="metadata"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <img
                                src={media.publicUrl}
                                alt={media.title}
                                className="h-full w-full object-cover"
                              />
                            )}
                            {media.type === 'video' && (
                              <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                                <Play className="w-8 h-8 text-white fill-white" />
                              </div>
                            )}
                          </div>
                          <h4 className="font-bold text-slate-900 dark:text-white text-sm">{media.title}</h4>
                          <p className="text-xs text-slate-500 mt-1">{media.uploadedBy} â€¢ {media.size || 'Media'} â€¢ {media.uploadedTime || 'Recent'}</p>
                          {media.desc && <p className="text-xs text-slate-400 italic mt-1 line-clamp-2">"{media.desc}"</p>}
                          
                          {/* Admin Category Selection Dropdown */}
                          <div className="mt-3 pt-2 border-t border-slate-200/60 dark:border-slate-700/60">
                            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Assigned Category</label>
                            <select
                              value={media.category && (media.category === 'sports' || media.category === 'facilities') ? media.category : 'facilities'}
                              onChange={(e) => handleMediaCategoryChange(media.id, e.target.value)}
                              className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold rounded-lg px-2.5 py-1.5 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-teal-500 cursor-pointer"
                            >
                              <option value="facilities">Facilities</option>
                              <option value="sports">Sports</option>
                            </select>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 mt-4 pt-3 border-t border-slate-200 dark:border-slate-700">
                          {media.status === 'approved' || media.isApproved ? (
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1 rounded-full flex items-center gap-1">
                                <CheckCircle className="w-3.5 h-3.5" /> Approved & Live
                              </span>
                              <button onClick={() => handleRejectMedia(media.id)} className="text-xs font-bold text-rose-500 hover:text-rose-700 underline cursor-pointer">
                                Unpublish
                              </button>
                            </div>
                          ) : media.status === 'rejected' ? (
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-rose-600 bg-rose-50 dark:bg-rose-950/60 px-3 py-1 rounded-full flex items-center gap-1">
                                <XCircle className="w-3.5 h-3.5" /> Rejected
                              </span>
                              <button onClick={() => handleApproveMedia(media.id, media.category)} className="text-xs font-bold text-emerald-600 hover:text-emerald-700 underline cursor-pointer">
                                Approve
                              </button>
                            </div>
                          ) : (
                            <>
                              <button onClick={() => handleApproveMedia(media.id, media.category)} className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl flex items-center gap-1 cursor-pointer transition-colors">
                                <Check className="w-3.5 h-3.5" /> Approve
                              </button>
                              <button onClick={() => handleRejectMedia(media.id)} className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl flex items-center gap-1 cursor-pointer transition-colors">
                                <X className="w-3.5 h-3.5" /> Reject
                              </button>
                            </>
                          )}
                          <button onClick={() => setPreviewMedia(media)} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs px-3 py-2 rounded-xl flex items-center gap-1 ml-auto cursor-pointer">
                            <Eye className="w-3.5 h-3.5" /> Preview
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ---------------- EXAMINATION CIRCULARS TAB ---------------- */}
          {activeTab === 'examination_circulars' && (
            <div className="space-y-6">
              <section className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
                <div className="mb-5">
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">Publish an Examination PDF</h2>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Publish circulars, date sheets, or results to the Examination page in this browser profile. PDFs can be up to 10 MB.
                  </p>
                </div>

                <form id="circular-upload" onSubmit={handleUploadCircular} className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="md:col-span-2">
                    <label htmlFor="circular-title" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Document Title</label>
                    <input
                      id="circular-title"
                      type="text"
                      required
                      maxLength={180}
                      value={circularTitle}
                      onChange={(event) => setCircularTitle(event.target.value)}
                      placeholder="For example: Intermediate Annual-I Date Sheet"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-900 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="circular-publish-date" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Publish Date</label>
                    <input
                      id="circular-publish-date"
                      type="date"
                      required
                      value={circularPublishDate}
                      onChange={(event) => setCircularPublishDate(event.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-900 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="circular-category" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Category</label>
                    <select
                      id="circular-category"
                      value={circularCategory}
                      onChange={(event) => setCircularCategory(event.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-900 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    >
                      <option value="Date Sheet">Date Sheet</option>
                      <option value="Result">Result</option>
                      <option value="Circular">Circular</option>
                      <option value="Notice">Notice</option>
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label htmlFor="circular-file" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">PDF File</label>
                    <input
                      id="circular-file"
                      type="file"
                      required
                      accept=".pdf,application/pdf"
                      onChange={(event) => setCircularFile(event.target.files?.[0] || null)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 outline-none transition file:mr-3 file:rounded-lg file:border-0 file:bg-teal-50 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-teal-800 hover:file:bg-teal-100 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:file:bg-teal-950/50 dark:file:text-teal-300"
                    />
                  </div>
                  <div className="flex flex-col items-start justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800 sm:flex-row sm:items-center md:col-span-2">
                    <span className="min-w-0 text-xs text-slate-500 dark:text-slate-400">
                      {circularFile ? `${circularFile.name} (${(circularFile.size / (1024 * 1024)).toFixed(2)} MB)` : 'Select a PDF file (maximum 10 MB).'}
                    </span>
                    <button
                      type="submit"
                      disabled={isUploadingCircular}
                      className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <FileUp className="h-4 w-4" />
                      {isUploadingCircular ? 'Publishingâ€¦' : 'Publish Circular'}
                    </button>
                  </div>
                </form>
              </section>

              <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4 dark:border-slate-800">
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white">Published Examination Circulars</h3>
                    <p className="mt-1 text-xs text-slate-500">Files appear on this browser profileâ€™s public Examination page.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCircularRefreshKey((key) => key + 1)}
                    disabled={circularsLoading}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${circularsLoading ? 'animate-spin' : ''}`} />
                    Refresh
                  </button>
                </div>

                {circularsLoading ? (
                  <p role="status" className="p-6 text-sm text-slate-500">Loading circularsâ€¦</p>
                ) : circularsError ? (
                  <div role="alert" className="p-6 text-sm text-rose-700">
                    <p>Unable to load examination circulars: {circularsError}</p>
                  </div>
                ) : circulars.length === 0 ? (
                  <p className="p-6 text-sm text-slate-500">No examination circulars have been published.</p>
                ) : (
                  <ul className="space-y-3 p-4 sm:p-5">
                    {circulars.map((circular) => (
                      <li key={circular.id} className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 shadow-sm transition hover:border-teal-200 hover:shadow-md dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-teal-800 sm:flex-row sm:items-center">
                        <div className="min-w-0">
                          <div className="mb-2 flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-teal-50 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-teal-800 dark:bg-teal-950/50 dark:text-teal-300">
                              {circular.category || 'Circular'}
                            </span>
                            <span className="inline-flex items-center gap-1.5 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                              <CalendarDays className="h-3 w-3" />
                              Published {circular.publish_date ? new Date(`${circular.publish_date}T00:00:00`).toLocaleDateString() : 'Date not set'}
                            </span>
                          </div>
                          <p className="break-words text-sm font-bold text-slate-900 dark:text-white">{circular.title}</p>
                          <p className="mt-1 break-all text-[11px] text-slate-500 dark:text-slate-400">{circular.filename || circular.file_name || 'PDF file'}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          {circularFileUrls[circular.id] ? (
                            <a
                              href={circularFileUrls[circular.id]}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 rounded-xl border border-teal-200 bg-white px-3.5 py-2.5 text-xs font-bold text-teal-800 transition hover:bg-teal-50 dark:border-teal-900 dark:bg-slate-900 dark:text-teal-300 dark:hover:bg-teal-950/40"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              View PDF
                            </a>
                          ) : (
                            <span className="text-xs text-slate-500">PDF unavailable</span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteCircular(circular)}
                            disabled={deletingCircularId === circular.id}
                            aria-label={`Delete ${circular.title}`}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-2.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 disabled:cursor-wait disabled:opacity-50 dark:border-rose-900 dark:bg-slate-900 dark:text-rose-300 dark:hover:bg-rose-950/60"
                          >
                            {deletingCircularId === circular.id
                              ? <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                              : <Trash2 className="h-3.5 w-3.5" />}
                            Delete
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          )}

          {activeTab === 'notice_board' && <NoticeBoardAdmin showToast={showToast} />}

          {/* ---------------- SETTINGS TAB ---------------- */}
          {activeTab === 'settings' && (
            <div className="w-full min-w-0 space-y-8">

              <form onSubmit={handleAccountSave} className="rounded-2xl border border-teal-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-8">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Admin Account Settings</h2>
                <p className="mt-1 text-xs text-slate-500">Update your Supabase profile and sign-in credentials.</p>
                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-300">Display Name<input className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" value={accountName} onChange={(event) => setAccountName(event.target.value)} required /></label>
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-300">Email<input type="email" className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" value={accountEmail} onChange={(event) => setAccountEmail(event.target.value)} required /></label>
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-300 sm:col-span-2">New Password (optional)<input type="password" autoComplete="new-password" minLength={8} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" value={accountPassword} onChange={(event) => setAccountPassword(event.target.value)} placeholder="Leave blank to keep the current password" /></label>
                </div>
                {accountNotice && <p className="mt-4 text-sm text-teal-700 dark:text-teal-300" role="status">{accountNotice}</p>}
                <button disabled={accountSaving} className="mt-5 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60">{accountSaving ? 'Savingâ€¦' : 'Save Account Settings'}</button>
              </form>
              
              {/* Institutional & Admin Credentials Form Card */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-sm space-y-8">
                {/* Section Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <Settings className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                      Institutional & Account Details
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      Manage the principal message and official campus contact information.
                    </p>
                  </div>
                </div>

                {settingsSaved && (
                  <div className="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 p-4 rounded-xl text-xs sm:text-sm font-bold border border-emerald-200 dark:border-emerald-800 flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>Institutional settings saved successfully!</span>
                  </div>
                )}

                <form ref={settingsFormRef} onSubmit={handleSaveSettings} className="space-y-6">
                  {/* ðŸ« Principal & Campus Contact Settings Card */}
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 p-5 sm:p-6 space-y-5">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      ðŸ« Principal & Campus Contact Settings
                    </h3>

                    {/* Principal Name */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">Principal Name</label>
                      <input
                        type="text"
                        value={principalName}
                        onChange={(e) => setPrincipalName(e.target.value)}
                        className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-900 dark:text-white focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 outline-none transition-all"
                      />
                    </div>

                    {/* Principal Message */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">Principal's Welcome Message</label>
                      <textarea
                        rows={5}
                        value={principalMessage}
                        onChange={(e) => setPrincipalMessage(e.target.value)}
                        className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-800 dark:text-white focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 outline-none transition-all leading-relaxed"
                      />
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">Displayed in the Principal's Desk section on the homepage.</span>
                    </div>

                    {/* Phone & Address */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">College Phone Helpline</label>
                        <input
                          type="text"
                          value={collegePhone}
                          onChange={(e) => setCollegePhone(e.target.value)}
                          className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-900 dark:text-white focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 outline-none transition-all"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">Campus Address</label>
                        <textarea
                          rows={2}
                          value={collegeAddress}
                          onChange={(e) => setCollegeAddress(e.target.value)}
                          className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-800 dark:text-white focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 outline-none transition-all"
                        />
                      </div>
                    </div>
                  </div>

                  <button type="submit" className="bg-teal-700 hover:bg-teal-800 text-white font-bold px-6 py-3 rounded-xl text-sm uppercase tracking-wider shadow-md flex items-center gap-2 cursor-pointer transition-all">
                    <CheckCircle className="w-4 h-4" />
                    Save All Institutional Settings
                  </button>
                </form>
              </div>

              {/* ðŸ’³ Payment Gateway & Fee Management Card */}
              <div className="rounded-2xl border-2 border-emerald-500/30 bg-gradient-to-br from-emerald-50/50 via-teal-50/30 to-white dark:from-emerald-950/20 dark:via-teal-950/10 dark:to-slate-900 p-6 sm:p-8 shadow-sm space-y-6">
                
                {/* Card Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-emerald-100 dark:border-emerald-900/50">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-[#00ba50] flex items-center justify-center text-white shadow-md shadow-emerald-500/20 shrink-0">
                      <CreditCard className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                          ðŸ’³ Payment Gateway & Fee Management
                        </h3>
                        <span className="bg-[#00ba50]/15 text-[#00ba50] text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full border border-[#00ba50]/30">
                          EasyPaisa Live
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Configure official EasyPaisa mobile account credentials, program fees, and payment guidelines for <code className="text-teal-600 dark:text-teal-400 font-mono font-bold">/payment-gateway</code>.
                      </p>
                    </div>
                  </div>

                  <a
                    href="/payment-gateway"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 text-xs font-bold hover:bg-teal-50 dark:hover:bg-slate-700 transition-colors shadow-xs shrink-0 cursor-pointer"
                  >
                    <span>View Live Payment Page</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                {paymentSettingsSaved && (
                  <div className="bg-emerald-100 dark:bg-emerald-950/80 text-emerald-900 dark:text-emerald-200 p-3.5 rounded-xl text-xs font-bold border border-emerald-300 dark:border-emerald-800 flex items-center gap-2 animate-fadeIn">
                    <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>Payment Gateway and Fee parameters updated successfully! Changes are live on the student payment portal.</span>
                  </div>
                )}

                <div className="space-y-5">
                  {/* EasyPaisa Gateway Settings */}
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-[#00ba50]"></span>
                      EasyPaisa Account Settings
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                          EasyPaisa Account Title
                        </label>
                        <input
                          type="text"
                          required
                          value={easypaisaTitle}
                          onChange={(e) => setEasypaisaTitle(e.target.value)}
                          placeholder={DEFAULT_PAYMENT_GATEWAY_SETTINGS.easypaisaTitle}
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500/20"
                        />
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">Account holder name displayed to students.</span>
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                          EasyPaisa Mobile Number
                        </label>
                        <input
                          type="text"
                          required
                          value={easypaisaNumber}
                          onChange={(e) => setEasypaisaNumber(e.target.value)}
                          placeholder={DEFAULT_PAYMENT_GATEWAY_SETTINGS.easypaisaNumber}
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-900 dark:text-white font-mono outline-none focus:ring-2 focus:ring-emerald-500/20"
                        />
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">Official mobile wallet number students transfer to.</span>
                      </div>
                    </div>
                  </div>

                  {/* Dynamic Fee Structure */}
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-teal-500"></span>
                      Dynamic Fee Structure (PKR)
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="p-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                          Intermediate (FA / FSc) Fee (PKR)
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">Rs.</span>
                          <input
                            type="number"
                            min={0}
                            max={100000}
                            required
                            value={interFee}
                            onChange={(e) => setInterFee(Number(e.target.value))}
                            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-10 pr-4 py-2 text-sm font-mono font-bold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500/20"
                          />
                        </div>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">Default: Rs. 300 for FSc, ICS, FA programs.</span>
                      </div>
                      <div className="p-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                          BS Program (4-Year) Fee (PKR)
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">Rs.</span>
                          <input
                            type="number"
                            min={0}
                            max={100000}
                            required
                            value={bsFee}
                            onChange={(e) => setBsFee(Number(e.target.value))}
                            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-10 pr-4 py-2 text-sm font-mono font-bold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500/20"
                          />
                        </div>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">Default: Rs. 500 for BS degree programs.</span>
                      </div>
                    </div>
                  </div>

                  {/* Notice / Instructions Text */}
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      Custom Notice & Payment Instructions
                    </label>
                    <textarea
                      rows={3}
                      value={paymentNotice}
                      onChange={(e) => setPaymentNotice(e.target.value)}
                      placeholder="Instructions displayed to students on how to send the fee..."
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-3 text-xs leading-relaxed font-medium text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 block">Shown prominently inside the EasyPaisa transfer card on the student payment gateway.</span>
                  </div>

                  {/* Save Button for Payment Settings */}
                  <div className="pt-2 flex items-center justify-between flex-wrap gap-3">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      Syncs immediately with user payment portal
                    </span>
                    <button
                      type="button"
                      onClick={handleSavePaymentSettings}
                      disabled={isSavingPaymentSettings}
                      className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold uppercase tracking-wider shadow-md transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      <CheckCircle className="w-4 h-4" />
                      <span>{isSavingPaymentSettings ? 'Saving...' : 'Save Payment & Fee Settings'}</span>
                    </button>
                  </div>

                </div>
              </div>

              {/* ðŸ“Š Homepage Headline & Statistics Form Card */}
              <form onSubmit={handleSaveHomeContent} className="rounded-2xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900 shadow-sm overflow-hidden space-y-6">
                <div className="bg-gradient-to-r from-slate-50 to-white dark:from-slate-800/60 dark:to-slate-900 px-6 py-5 border-b border-slate-100 dark:border-slate-800">
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    ðŸ“Š Homepage Headline & Statistics
                  </h2>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Manage hero section headline, subtitle, and counter statistics displayed on the homepage.</p>
                </div>
                {homeContentError && (
                  <div className="mx-6">
                    <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">{homeContentError}</p>
                  </div>
                )}
                <div className="px-6 pb-6 space-y-5">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">Homepage Headline</label>
                    <input
                      type="text"
                      maxLength={180}
                      required
                      value={homeContentDraft.heroTitle}
                      onChange={(event) => setHomeContentDraft((current) => ({ ...current, heroTitle: event.target.value }))}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-800 dark:text-white focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">Homepage Subtitle / Description</label>
                    <textarea
                      rows={3}
                      maxLength={1000}
                      value={homeContentDraft.heroDesc}
                      onChange={(event) => setHomeContentDraft((current) => ({ ...current, heroDesc: event.target.value }))}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-2.5 text-sm text-slate-800 dark:text-white focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-3">Statistics Counters (4 Items)</label>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {homeContentDraft.stats.map((stat, index) => (
                        <div key={`home-stat-${index}`} className="grid grid-cols-2 gap-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3">
                          <div>
                            <label className="block text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">Stat {index + 1} Value</label>
                            <input
                              type="text"
                              maxLength={40}
                              required
                              value={stat.value}
                              onChange={(event) => setHomeContentDraft((current) => ({
                                ...current,
                                stats: current.stats.map((item, itemIndex) =>
                                  itemIndex === index ? { ...item, value: event.target.value } : item
                                )
                              }))}
                              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-semibold text-slate-800 dark:text-white focus:border-teal-500 outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">Stat {index + 1} Label</label>
                            <input
                              type="text"
                              maxLength={100}
                              required
                              value={stat.label}
                              onChange={(event) => setHomeContentDraft((current) => ({
                                ...current,
                                stats: current.stats.map((item, itemIndex) =>
                                  itemIndex === index ? { ...item, label: event.target.value } : item
                                )
                              }))}
                              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-semibold text-slate-800 dark:text-white focus:border-teal-500 outline-none"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={isSavingHomeContent}
                    className="rounded-xl bg-teal-700 hover:bg-teal-800 px-6 py-2.5 text-sm font-bold uppercase tracking-wider text-white shadow-md disabled:cursor-wait disabled:opacity-60 flex items-center gap-2 cursor-pointer transition-all"
                  >
                    <CheckCircle className="w-4 h-4" />
                    {isSavingHomeContent ? 'Saving...' : 'Save Homepage Headline & Statistics'}
                  </button>
                </div>
              </form>

            </div>
          )}

          {/* ---------------- AI GOVERNANCE TAB ---------------- */}
          {activeTab === 'ai_governance' && (
            <CollegeDostGovernancePanel
              adminUsername="Prof. Shabir Ahmad"
              circulars={circulars}
              settings={{ phone: collegePhone, address: collegeAddress }}
            />
          )}

          {/* ---------------- HELP & SUPPORT TAB ---------------- */}
          {activeTab === 'help' && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 shadow-sm max-w-3xl space-y-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Admin Portal Help & Technical Support</h2>
                <p className="text-xs text-slate-500">Need assistance moderating admissions or exporting merit lists? Contact technical support.</p>
              </div>

              <div className="space-y-4">
                <div className="border border-slate-200 dark:border-slate-800 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40">
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white">How to approve or reject student admissions?</h4>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                    Click the green "Approve" button or red "Reject" button in the Admissions table. Approved applications will immediately update the verification counter.
                  </p>
                </div>
                <div className="border border-slate-200 dark:border-slate-800 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40">
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white">How to export student records to Excel / CSV?</h4>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                    Click the "Export CSV" button right above the Recent Admissions table. The Excel-friendly CSV includes applicant details, marks, payment information, and admission status for all admissions.
                  </p>
                </div>
              </div>
            </div>
          )}

        </div>
      </main>

    </div>
  );
}
