// Client-side Storage API implementation for Captain Ashfaq Shaheed Degree College, Tank
import campusImg from '../assets/campus.png';
import principalImg from '../assets/principal.jpg';
import {
  DEFAULT_NOTICE_BOARD_CONTENT,
  normalizeNoticeBoardContent
} from './siteContentDefaults';

export const MAX_CIRCULAR_SIZE_BYTES = 10 * 1024 * 1024;

// Storage keys
const STORAGE_KEYS = {
  ADMISSIONS: 'casdct_admissions',
  GALLERY: 'casdct_gallery',
  FACULTY: 'casdct_faculty',
  NOTICES: 'casdct_notices',
  SETTINGS: 'casdct_settings',
  POPUP_NOTICE: 'casdct_popup_notice',
  HOMEPAGE_NOTICES: 'casdct_homepage_notices'
};

const DEFAULT_CIRCULAR_ITEMS = [];
const LOCAL_FILES_DB_NAME = 'casdct-local-files';
const LOCAL_FILES_STORE_NAME = 'files';
const localFileUrlCache = new Map();

// Check if a file is a video
export const isVideoMediaFile = (file) => {
  if (!file) return false;
  const name = typeof file === 'string' ? file : file.name || '';
  const type = (file && typeof file === 'object' && file.type) ? file.type : '';
  return type.startsWith('video/') || /\.(mp4|mov|webm|m4v|ogv|avi)$/i.test(name);
};

// Compress image on canvas to avoid LocalStorage Quota Exceeded & black screens
export const compressImageFile = (file, maxWidth = 1280, maxHeight = 1280, quality = 0.82) => {
  return new Promise((resolve) => {
    if (!file) {
      resolve('');
      return;
    }
    // For non-images (videos, PDFs), read as direct Data URL
    if (typeof file === 'object' && file.type && !file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result || '');
      reader.onerror = () => resolve('');
      reader.readAsDataURL(file);
      return;
    }
    if (typeof file === 'string') {
      resolve(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;
        if (width > maxWidth || height > maxHeight) {
          if (width > height) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width || 600;
        canvas.height = height || 400;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL(file.type || 'image/jpeg', quality));
        } else {
          resolve(e.target?.result || '');
        }
      };
      img.onerror = () => resolve(e.target?.result || '');
      img.src = e.target?.result || '';
    };
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });
};

// Default high-quality Faculty members
const DEFAULT_FACULTY_MEMBERS = [
  {
    id: 'fac-1',
    name: 'Prof. Shabir Ahmad',
    designation: 'Principal / Head of Institution',
    department: 'Administration / English',
    qualification: 'M.Phil English Literature (Quaid-e-Azam University)',
    contact: 'principal@casdct.edu.pk',
    is_hod: true,
    photo_url: principalImg,
    image_url: principalImg,
    sort_order: 1
  },
  {
    id: 'fac-2',
    name: 'Dr. Shakeel Ahmad',
    designation: 'HOD / Assistant Professor',
    department: 'Computer Science',
    qualification: 'Ph.D Computer Science (Peshawar University)',
    contact: 'cs.hod@casdct.edu.pk',
    is_hod: true,
    photo_url: '',
    image_url: '',
    sort_order: 2
  },
  {
    id: 'fac-3',
    name: 'Mr. Muhammad Imran',
    designation: 'HOD / Assistant Professor',
    department: 'Chemistry',
    qualification: 'Ph.D Organic Chemistry (Gomal University)',
    contact: 'chem.hod@casdct.edu.pk',
    is_hod: true,
    photo_url: '',
    image_url: '',
    sort_order: 3
  },
  {
    id: 'fac-4',
    name: 'Mr. Habib-ur-Rehman',
    designation: 'Assistant Professor',
    department: 'Physics',
    qualification: 'M.Sc Physics (Gomal University)',
    contact: 'physics@casdct.edu.pk',
    is_hod: false,
    photo_url: '',
    image_url: '',
    sort_order: 4
  },
  {
    id: 'fac-5',
    name: 'Mr. Tariq Rafiq',
    designation: 'Lecturer',
    department: 'Mathematics',
    qualification: 'M.Sc Applied Mathematics (Peshawar University)',
    contact: 'math@casdct.edu.pk',
    is_hod: false,
    photo_url: '',
    image_url: '',
    sort_order: 5
  },
  {
    id: 'fac-6',
    name: 'Mr. Shaukat Khan',
    designation: 'HOD / Lecturer',
    department: 'Biological Sciences (Zoology)',
    qualification: 'M.Phil Zoology (Gomal University)',
    contact: 'bio.hod@casdct.edu.pk',
    is_hod: true,
    photo_url: '',
    image_url: '',
    sort_order: 6
  }
];

// Default Gallery media items
const DEFAULT_GALLERY_ITEMS = [
  {
    id: 'gal-1',
    title: 'Main Academic Campus & Grounds',
    category: 'facilities',
    type: 'image',
    mediaType: 'image',
    publicUrl: campusImg,
    image_url: campusImg,
    image: campusImg,
    mediaUrl: campusImg,
    status: 'approved',
    isApproved: true,
    uploadedBy: 'Administration',
    description: 'Spacious academic building, lush green lawns, and modern infrastructure of GDC Tank.',
    desc: 'Spacious academic building, lush green lawns, and modern infrastructure of GDC Tank.',
    date: '2026-09-15',
    uploadedTime: 'Recent'
  },
  {
    id: 'gal-2',
    title: 'Annual Sports Gala & Athletics Day',
    category: 'sports',
    type: 'image',
    mediaType: 'image',
    publicUrl: campusImg,
    image_url: campusImg,
    image: campusImg,
    mediaUrl: campusImg,
    status: 'approved',
    isApproved: true,
    uploadedBy: 'Sports Committee',
    description: 'Inter-collegiate athletics, cricket, and badminton championship matches held on college sports ground.',
    desc: 'Inter-collegiate athletics, cricket, and badminton championship matches held on college sports ground.',
    date: '2026-09-20',
    uploadedTime: 'Recent'
  },
  {
    id: 'gal-3',
    title: 'Science & Computer Laboratories',
    category: 'facilities',
    type: 'image',
    mediaType: 'image',
    publicUrl: campusImg,
    image_url: campusImg,
    image: campusImg,
    mediaUrl: campusImg,
    status: 'approved',
    isApproved: true,
    uploadedBy: 'Faculty of Sciences',
    description: 'Equipped science laboratories and modern IT computing lab for practical research and learning.',
    desc: 'Equipped science laboratories and modern IT computing lab for practical research and learning.',
    date: '2026-09-25',
    uploadedTime: 'Recent'
  }
];

// Default College Settings
const DEFAULT_SETTINGS = {
  principal_name: 'Prof. Shabir Ahmad',
  principal_message: 'It is a matter of great pride and privilege to welcome you to Captain Ashfaq Shaheed Degree College, Tank. This college stands as a beacon of learning in South KP, committed to delivering high-quality intermediate and undergraduate education to our youth.\n\nOur primary goal is to nurture academic curiosity, foster critical thinking, and build a strong sense of responsibility. Naming our college in honor of the martyred military officer, Captain Ashfaq Shaheed, reminds us daily of the virtues of discipline, sacrifice, and duty to our homeland.',
  principal_image_url: principalImg,
  phone: '+92 (0963) 510111',
  email: 'info@casdct.edu.pk',
  address: 'Captain Ashfaq Shaheed Degree College, Tank, Khyber Pakhtunkhwa, Pakistan',
  merit_list_live: true,
  easypaisa_title: 'GDC Tank Admission Fund',
  easypaisa_number: '0345-9876543',
  fee_inter: 300,
  fee_bs: 500,
  payment_instructions: 'Please transfer the exact application processing fee via EasyPaisa App or *786# to the official college account above. After payment, enter your 11-digit TRX ID and upload a clear screenshot of the payment receipt slip for instant administrative verification.',
  tickerAnnouncements: DEFAULT_NOTICE_BOARD_CONTENT.tickerAnnouncements,
  noticeBoard: DEFAULT_NOTICE_BOARD_CONTENT
};

// Default Payment Gateway & Fee Settings
export const DEFAULT_PAYMENT_GATEWAY_SETTINGS = {
  easypaisaTitle: 'GDC Tank Admission Fund',
  easypaisaNumber: '0345-9876543',
  interFee: 300,
  bsFee: 500,
  instructions: 'Please transfer the exact application processing fee via EasyPaisa App or *786# to the official college account above. After payment, enter your 11-digit TRX ID and upload a clear screenshot of the payment receipt slip for instant administrative verification.'
};

// Default Dynamic Popup Notice Data
export const DEFAULT_POPUP_NOTICE = {
  active: true,
  title: 'Admissions Open - Academic Session 2026-27',
  subtitle: 'Important Procedure for Online Application',
  content: `Applications are invited for admission to BS 4-Year Degree Programs (Computer Science, English, Physics, Chemistry, Zoology, Mathematics) and Intermediate (Pre-Medical, Pre-Engineering, Computer Science, Arts) for Academic Session 2026.\n\nKey Guidelines:\n1. Online portal registration is mandatory before the announced deadline.\n2. Verified merit lists will be published on the official college website.\n3. Bring original academic credentials, CNIC/B-Form, and paid bank vouchers at the time of interview.\n\nFor urgent queries or technical assistance regarding application submission, reach out to our admission helpdesk below.`,
  buttonText: 'Apply Online Now',
  buttonLink: '/admission',
  phone: '+92 (0963) 510111',
  email: 'admissions@casdct.edu.pk'
};

// Default Sample Admissions
const DEFAULT_ADMISSIONS = [
  {
    regId: 'CASDCT-10255',
    fullName: 'Muhammad Usman Khan',
    fatherName: 'Ahmad Khan',
    program: 'BS Computer Science',
    matricMarks: '945',
    matricTotal: '1100',
    meritPct: '85.9',
    status: 'approved',
    isPaid: true,
    feeVerified: true,
    paymentStatus: 'Payment verified · EasyPaisa (TRX: 8941205)',
    paymentMethod: 'EasyPaisa',
    trxId: '8941205',
    submittedAt: '2026-09-10'
  },
  {
    regId: 'CASDCT-10256',
    fullName: 'Hamza Tariq',
    fatherName: 'Tariq Mehmood',
    program: 'FSc Pre-Medical',
    matricMarks: '980',
    matricTotal: '1100',
    meritPct: '89.1',
    status: 'pending',
    isPaid: true,
    feeVerified: false,
    paymentStatus: 'Payment submitted · pending verification',
    paymentMethod: 'Bank Deposit',
    trxId: '7721094',
    submittedAt: '2026-09-12'
  },
  {
    regId: 'CASDCT-10257',
    fullName: 'Bilal Ahmad',
    fatherName: 'Saeed Ahmad',
    program: 'FSc Pre-Engineering',
    matricMarks: '915',
    matricTotal: '1100',
    meritPct: '83.2',
    status: 'pending',
    isPaid: false,
    feeVerified: false,
    paymentStatus: 'Pending',
    submittedAt: '2026-09-14'
  }
];

// Normalization Helpers
export const normalizeMediaItem = (item) => {
  if (!item) return null;
  const url = item.publicUrl || item.image_url || item.image || item.mediaUrl || item.url || item.file_url || '';
  const isVideo = item.type === 'video' || item.mediaType === 'video' || isVideoMediaFile(item.filename || item.fileName || url);
  const mediaType = isVideo ? 'video' : 'image';
  const effectiveUrl = url || campusImg;

  return {
    ...item,
    id: item.id || String(Date.now()),
    title: item.title || 'Campus Moment',
    category: (item.category === 'sports' || item.category === 'facilities') ? item.category : 'facilities',
    type: mediaType,
    mediaType: mediaType,
    publicUrl: effectiveUrl,
    image_url: effectiveUrl,
    image: effectiveUrl,
    mediaUrl: effectiveUrl,
    url: effectiveUrl,
    uploadedBy: item.uploadedBy || item.uploaderName || 'College Administration',
    uploaderName: item.uploaderName || item.uploadedBy || 'College Administration',
    description: item.description || item.desc || '',
    desc: item.desc || item.description || '',
    status: item.status || 'approved',
    isApproved: item.status === 'approved' || item.isApproved === true,
    size: item.size || (isVideo ? 'Video' : 'Photo'),
    uploadedTime: item.uploadedTime || item.date || 'Recent'
  };
};

export const normalizeFacultyItem = (item) => {
  if (!item) return null;
  const photo = item.photo_url || item.image_url || item.photoUrl || item.image || '';
  return {
    ...item,
    id: item.id || String(Date.now()),
    name: item.name || 'Faculty Member',
    designation: item.designation || item.role || 'Lecturer',
    role: item.role || item.designation || 'Lecturer',
    department: item.department || item.dept || 'Academics',
    dept: item.dept || item.department || 'Academics',
    qualification: item.qualification || item.qual || 'Master Degree',
    qual: item.qual || item.qualification || 'Master Degree',
    contact: item.contact || item.email || '',
    email: item.email || item.contact || '',
    is_hod: item.is_hod === true || item.isHOD === true,
    isHOD: item.is_hod === true || item.isHOD === true,
    photo_url: photo,
    image_url: photo,
    photoUrl: photo,
    sort_order: item.sort_order || 99
  };
};

export const getAdmissionFeeAmount = (admission) => {
  const amount = [
    admission.feeAmount,
    admission.fee_amount,
    admission.paymentAmount,
    admission.payment_amount,
    admission.amount
  ].find((value) =>
    value !== undefined &&
    value !== null &&
    value !== '' &&
    Number.isFinite(Number(value))
  );
  return amount === undefined ? '' : amount;
};

export const normalizeAdmissionItem = (item) => {
  if (!item) return null;
  const feeVerified = item.feeVerified === true;
  const feeAmount = getAdmissionFeeAmount(item);
  return {
    ...item,
    regId: item.regId || item.id || item.student_id || ('CASDCT-' + Math.floor(100000 + Math.random() * 900000)),
    fullName: item.fullName || item.name || 'Applicant',
    fatherName: item.fatherName || item.father_name || '',
    program: item.program || 'BS Program',
    meritPct: item.meritPct || item.merit_pct || '75',
    status: item.status || 'pending',
    isPaid: item.isPaid === true || feeVerified || Boolean(item.trxId),
    feeVerified,
    ...(feeAmount !== '' ? { feeAmount } : {}),
    paymentStatus: item.paymentStatus || (feeVerified ? 'Verified' : 'Pending'),
    feeSlipUrl: item.feeSlipUrl || item.feeSlipPath || '',
    feeSlipName: item.feeSlipName || item.filename || ''
  };
};

// LocalStorage helpers
const getStoredData = (key, fallback = []) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed !== undefined && parsed !== null ? parsed : fallback;
  } catch (err) {
    console.warn(`Error reading ${key} from localStorage:`, err);
    return fallback;
  }
};

const setStoredData = (key, data) => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    window.dispatchEvent(new Event('casdct_local_storage_updated'));
    return true;
  } catch (err) {
    console.error(`Error writing ${key} to localStorage:`, err);
    return false;
  }
};

const openLocalFilesDatabase = () => new Promise((resolve, reject) => {
  if (!window.indexedDB) {
    reject(new Error('This browser does not support local storage for circular files.'));
    return;
  }

  const request = window.indexedDB.open(LOCAL_FILES_DB_NAME, 1);
  request.onupgradeneeded = () => {
    const database = request.result;
    if (!database.objectStoreNames.contains(LOCAL_FILES_STORE_NAME)) {
      database.createObjectStore(LOCAL_FILES_STORE_NAME, { keyPath: 'id' });
    }
  };
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error || new Error('Unable to open circular file storage.'));
});

const storeLocalFile = async (id, file) => {
  const database = await openLocalFilesDatabase();
  try {
    await new Promise((resolve, reject) => {
      const transaction = database.transaction(LOCAL_FILES_STORE_NAME, 'readwrite');
      transaction.objectStore(LOCAL_FILES_STORE_NAME).put({
        id,
        blob: file,
        name: file.name,
        type: file.type || 'application/pdf'
      });
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error || new Error('Unable to save the circular file.'));
      transaction.onabort = () => reject(transaction.error || new Error('Saving the circular file was cancelled.'));
    });
  } finally {
    database.close();
  }
};

const deleteLocalFile = async (id) => {
  const database = await openLocalFilesDatabase();
  try {
    await new Promise((resolve, reject) => {
      const transaction = database.transaction(LOCAL_FILES_STORE_NAME, 'readwrite');
      transaction.objectStore(LOCAL_FILES_STORE_NAME).delete(id);
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error || new Error('Unable to remove the circular file.'));
      transaction.onabort = () => reject(transaction.error || new Error('Removing the circular file was cancelled.'));
    });
    const cachedUrl = localFileUrlCache.get(id);
    if (cachedUrl) URL.revokeObjectURL(cachedUrl);
    localFileUrlCache.delete(id);
  } finally {
    database.close();
  }
};

const getStoredLocalFileUrl = async (id) => {
  const cachedUrl = localFileUrlCache.get(id);
  if (cachedUrl) return cachedUrl;

  const database = await openLocalFilesDatabase();
  try {
    const fileRecord = await new Promise((resolve, reject) => {
      const transaction = database.transaction(LOCAL_FILES_STORE_NAME, 'readonly');
      const request = transaction.objectStore(LOCAL_FILES_STORE_NAME).get(id);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Unable to read the circular file.'));
    });
    if (!fileRecord?.blob) return '';
    const fileUrl = URL.createObjectURL(fileRecord.blob);
    localFileUrlCache.set(id, fileUrl);
    return fileUrl;
  } finally {
    database.close();
  }
};

// URL resolution
export const getLocalFileUrl = async (file) => {
  if (!file) return '';
  if (typeof file === 'string') return file;
  const localFileId = file.localFileId;
  if (typeof localFileId === 'string' && localFileId) {
    return getStoredLocalFileUrl(localFileId);
  }
  return file.publicUrl || file.image_url || file.photo_url || file.file_url || file.url || '';
};
export const getFileUrl = (file) => getLocalFileUrl(file);
export const getPublicFileUrl = (file) => getLocalFileUrl(file);
export const publicFileUrl = (file) => getLocalFileUrl(file);
export const localFileUrl = (file) => getLocalFileUrl(file);

export const getAdminSessionUsername = () => localStorage.getItem('casdct_admin_name') || localStorage.getItem('adminUser') || 'Admin';
export const signOutAdmin = () => {
  localStorage.removeItem('casdct_is_logged_in');
  localStorage.removeItem('adminUser');
};

// Main Admin Request Handler
export const adminRequest = async (action, payload = {}) => {
  if (action === 'admin.bootstrap') {
    const rawAdmissions = getStoredData(STORAGE_KEYS.ADMISSIONS, DEFAULT_ADMISSIONS);
    const rawGallery = getStoredData(STORAGE_KEYS.GALLERY, DEFAULT_GALLERY_ITEMS);
    const rawFaculty = getStoredData(STORAGE_KEYS.FACULTY, DEFAULT_FACULTY_MEMBERS);
    const rawNotices = getStoredData(STORAGE_KEYS.NOTICES, []);
    const rawSettings = getStoredData(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);

    return {
      username: getAdminSessionUsername(),
      admissions: (Array.isArray(rawAdmissions) && rawAdmissions.length > 0 ? rawAdmissions : DEFAULT_ADMISSIONS).map(normalizeAdmissionItem),
      gallery: (Array.isArray(rawGallery) && rawGallery.length > 0 ? rawGallery : DEFAULT_GALLERY_ITEMS).map(normalizeMediaItem),
      faculty: (Array.isArray(rawFaculty) ? rawFaculty : DEFAULT_FACULTY_MEMBERS).map(normalizeFacultyItem),
      circulars: Array.isArray(rawNotices) ? rawNotices : DEFAULT_CIRCULAR_ITEMS,
      settings: { ...DEFAULT_SETTINGS, ...rawSettings },
      popupNotice: getStoredData(STORAGE_KEYS.POPUP_NOTICE, DEFAULT_POPUP_NOTICE)
    };
  }

  // Gallery moderation
  if (action === 'admin.gallery.approve') {
    const list = getStoredData(STORAGE_KEYS.GALLERY, DEFAULT_GALLERY_ITEMS);
    const updated = list.map(item => item.id === payload.id ? { ...item, status: 'approved', isApproved: true } : item);
    setStoredData(STORAGE_KEYS.GALLERY, updated);
    const approvedItem = updated.find(item => item.id === payload.id);
    return approvedItem ? normalizeMediaItem(approvedItem) : { success: true };
  }

  // admin.gallery.moderate: approve/reject with optional category update — used by AdminDashboard moderation
  if (action === 'admin.gallery.moderate') {
    const list = getStoredData(STORAGE_KEYS.GALLERY, DEFAULT_GALLERY_ITEMS);
    const existing = list.find(item => item.id === payload.id);
    if (!existing) return { success: false, error: 'Media item not found.' };
    const updatedItem = normalizeMediaItem({
      ...existing,
      status: payload.status || existing.status,
      isApproved: (payload.status || existing.status) === 'approved',
      ...(payload.category ? { category: payload.category } : {})
    });
    const updatedList = list.map(item => item.id === payload.id ? updatedItem : item);
    setStoredData(STORAGE_KEYS.GALLERY, updatedList);
    return updatedItem;
  }

  if (action === 'admin.gallery.category') {
    const list = getStoredData(STORAGE_KEYS.GALLERY, DEFAULT_GALLERY_ITEMS);
    const existing = list.find(item => item.id === payload.id);
    if (!existing) return { success: false };
    const updatedItem = normalizeMediaItem({ ...existing, category: payload.category });
    const updatedList = list.map(item => item.id === payload.id ? updatedItem : item);
    setStoredData(STORAGE_KEYS.GALLERY, updatedList);
    return updatedItem;
  }

  if (action === 'admin.gallery.reject') {
    const list = getStoredData(STORAGE_KEYS.GALLERY, DEFAULT_GALLERY_ITEMS);
    const updated = list.map(item => item.id === payload.id ? { ...item, status: 'rejected', isApproved: false } : item);
    setStoredData(STORAGE_KEYS.GALLERY, updated);
    return { success: true };
  }

  if (action === 'admin.gallery.delete') {
    const list = getStoredData(STORAGE_KEYS.GALLERY, DEFAULT_GALLERY_ITEMS);
    const updated = list.filter(item => item.id !== payload.id);
    setStoredData(STORAGE_KEYS.GALLERY, updated);
    return { success: true };
  }

  // Faculty management
  if (action === 'admin.faculty.save') {
    const list = getStoredData(STORAGE_KEYS.FACULTY, DEFAULT_FACULTY_MEMBERS);
    const fac = payload.faculty || payload || {};
    const newItem = normalizeFacultyItem({
      ...fac,
      id: fac.id || ('fac_' + Date.now().toString())
    });
    const index = list.findIndex(m => m.id === newItem.id);
    if (index >= 0) list[index] = newItem;
    else list.push(newItem);
    if (!setStoredData(STORAGE_KEYS.FACULTY, list)) {
      throw new Error('Faculty profile could not be saved in this browser.');
    }
    return newItem;
  }

  if (action === 'admin.faculty.delete') {
    const list = getStoredData(STORAGE_KEYS.FACULTY, DEFAULT_FACULTY_MEMBERS);
    const updated = list.filter(item => item.id !== payload.id);
    if (!setStoredData(STORAGE_KEYS.FACULTY, updated)) {
      throw new Error('Faculty profile could not be deleted in this browser.');
    }
    return { success: true };
  }

  // Admissions management
  if (action === 'admin.admission.update') {
    const list = getStoredData(STORAGE_KEYS.ADMISSIONS, DEFAULT_ADMISSIONS);
    const updated = list.map((item) => {
      if (item.regId !== payload.regId) return item;
      const updatedItem = { ...item, ...payload };
      if (Object.prototype.hasOwnProperty.call(payload, 'feeAmount')) {
        const rawAmount = payload.feeAmount;
        if (rawAmount === '' || rawAmount === null || rawAmount === undefined) {
          updatedItem.feeAmount = '';
          delete updatedItem.paymentAmount;
          delete updatedItem.payment_amount;
          delete updatedItem.fee_amount;
          delete updatedItem.amount;
        } else {
          const amount = Number(rawAmount);
          if (!Number.isFinite(amount) || amount < 0) {
            throw new Error('Fee amount must be a non-negative number.');
          }
          updatedItem.feeAmount = amount;
          updatedItem.paymentAmount = amount;
          delete updatedItem.payment_amount;
          delete updatedItem.fee_amount;
          delete updatedItem.amount;
        }
      }
      return updatedItem;
    });
    if (!setStoredData(STORAGE_KEYS.ADMISSIONS, updated)) {
      throw new Error('The admission payment details could not be saved in this browser.');
    }
    const updatedItem = updated.find(item => item.regId === payload.regId);
    return updatedItem ? normalizeAdmissionItem(updatedItem) : { success: true };
  }

  // Delete a single admission record
  if (action === 'admin.admission.delete') {
    const list = getStoredData(STORAGE_KEYS.ADMISSIONS, DEFAULT_ADMISSIONS);
    const updated = list.filter(item => item.regId !== payload.regId);
    setStoredData(STORAGE_KEYS.ADMISSIONS, updated);
    return { success: true };
  }

  // Clear all admission records
  if (action === 'admin.admissions.clear') {
    setStoredData(STORAGE_KEYS.ADMISSIONS, []);
    return { success: true };
  }

  // Circulars
  if (action === 'admin.circular.delete') {
    const list = getStoredData(STORAGE_KEYS.NOTICES, []);
    const updated = list.filter(item => item.id !== payload.id);
    if (!setStoredData(STORAGE_KEYS.NOTICES, updated)) {
      throw new Error('The circular could not be removed from this browser.');
    }
    const circular = list.find((item) => item.id === payload.id);
    if (typeof circular?.storage_path?.localFileId === 'string') {
      await deleteLocalFile(circular.storage_path.localFileId);
    }
    return { success: true };
  }

  // Settings
  if (action === 'admin.settings.save') {
    const currentSettings = getStoredData(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
    const newSettings = { ...currentSettings, ...(payload.settings || payload) };
    setStoredData(STORAGE_KEYS.SETTINGS, newSettings);
    if (newSettings.principal_name) localStorage.setItem('casdct_principal_name', newSettings.principal_name);
    if (newSettings.phone) localStorage.setItem('casdct_college_phone', newSettings.phone);
    if (newSettings.email) localStorage.setItem('casdct_college_email', newSettings.email);
    if (newSettings.principal_message) localStorage.setItem('casdct_principal_message', newSettings.principal_message);
    if (newSettings.merit_list_live !== undefined) localStorage.setItem('casdct_merit_list_live', String(newSettings.merit_list_live));
    if (newSettings.easypaisa_title) localStorage.setItem('casdct_easypaisa_title', newSettings.easypaisa_title);
    if (newSettings.easypaisa_number) localStorage.setItem('casdct_easypaisa_number', newSettings.easypaisa_number);
    if (newSettings.fee_inter !== undefined) localStorage.setItem('casdct_fee_inter', String(newSettings.fee_inter));
    if (newSettings.fee_bs !== undefined) localStorage.setItem('casdct_fee_bs', String(newSettings.fee_bs));
    if (newSettings.payment_instructions) localStorage.setItem('casdct_payment_instructions', newSettings.payment_instructions);
    return newSettings;
  }

  // Credentials
  if (action === 'auth.credentials.update') {
    if (payload.username) {
      localStorage.setItem('casdct_admin_name', payload.username);
      localStorage.setItem('adminUser', payload.username);
    }
    if (payload.password) {
      localStorage.setItem('casdct_admin_pass', payload.password);
    }
    return { success: true };
  }

  // Popup Notice Settings
  if (action === 'admin.popup_notice.save' || action === 'admin.popup.save') {
    const currentNotice = getStoredData(STORAGE_KEYS.POPUP_NOTICE, DEFAULT_POPUP_NOTICE);
    const newNotice = { ...currentNotice, ...(payload.notice || payload) };
    setStoredData(STORAGE_KEYS.POPUP_NOTICE, newNotice);
    try {
      localStorage.setItem('casdct_popup_notice', JSON.stringify(newNotice));
    } catch (e) {
      console.warn('LocalStorage error:', e);
    }
    return newNotice;
  }

  // Homepage Content & Announcements (Section B)
  if (action === 'admin.homeContent.save' || action === 'admin.homepage_notices.save') {
    const currentSettings = getStoredData(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
    const incoming = payload.homeContent || payload;
    const newSettings = { ...currentSettings, ...incoming };
    setStoredData(STORAGE_KEYS.SETTINGS, newSettings);
    if (incoming.notices) {
      try {
        localStorage.setItem('casdct_homepage_notices', JSON.stringify(incoming.notices));
      } catch (e) {
        console.warn('LocalStorage error:', e);
      }
    }
    return newSettings;
  }

  return { success: true };
};

// Admin File Request (handles file uploads with image compression)
export const adminFileRequest = async (action, payload = {}, file) => {
  let fileData = '';
  if (file && action !== 'admin.circular.save') {
    fileData = await compressImageFile(file);
    if (!fileData) {
      throw new Error('The selected file could not be read. Please choose it again.');
    }
  }

  if (action === 'admin.gallery.upload') {
    const list = getStoredData(STORAGE_KEYS.GALLERY, DEFAULT_GALLERY_ITEMS);
    const isVideo = isVideoMediaFile(file);
    const mediaType = isVideo ? 'video' : 'image';
    const effectiveUrl = fileData || campusImg;

    const newItem = normalizeMediaItem({
      id: 'gal_' + Date.now().toString(),
      title: payload.title || (file?.name ? file.name.replace(/\.[^/.]+$/, '') : 'Campus Photo'),
      category: payload.category || 'facilities',
      type: mediaType,
      mediaType: mediaType,
      image_url: effectiveUrl,
      publicUrl: effectiveUrl,
      image: effectiveUrl,
      mediaUrl: effectiveUrl,
      url: effectiveUrl,
      filename: file?.name || '',
      description: payload.description || '',
      desc: payload.description || '',
      uploadedBy: 'Admin',
      uploaderName: 'Admin',
      status: 'approved',
      isApproved: true,
      date: new Date().toISOString().split('T')[0],
      uploadedTime: 'Just now'
    });

    list.unshift(newItem);
    setStoredData(STORAGE_KEYS.GALLERY, list);
    return newItem;
  }

  if (action === 'admin.faculty.save') {
    const list = getStoredData(STORAGE_KEYS.FACULTY, DEFAULT_FACULTY_MEMBERS);
    const fac = payload.faculty || payload || {};
    const effectivePhoto = fileData || fac.photo_url || fac.image_url || '';

    const newItem = normalizeFacultyItem({
      ...fac,
      id: fac.id || ('fac_' + Date.now().toString()),
      photo_url: effectivePhoto,
      image_url: effectivePhoto,
      photoUrl: effectivePhoto,
      filename: file?.name || fac.filename || ''
    });

    const index = list.findIndex(m => m.id === newItem.id);
    if (index >= 0) list[index] = newItem;
    else list.push(newItem);
    if (!setStoredData(STORAGE_KEYS.FACULTY, list)) {
      throw new Error('Faculty profile could not be saved in this browser.');
    }
    return newItem;
  }

  if (action === 'admin.circular.save') {
    const list = getStoredData(STORAGE_KEYS.NOTICES, DEFAULT_CIRCULAR_ITEMS);
    const pubDate = payload.publishDate || new Date().toISOString().split('T')[0];
    const id = `circ_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    if (file) await storeLocalFile(id, file);
    const newItem = {
      id,
      title: payload.title || file?.name || 'Notice',
      file_url: payload.file_url || '',
      public_url: payload.public_url || '',
      storage_path: file ? { localFileId: id } : payload.storage_path || '',
      url: payload.url || '',
      filename: file?.name || 'circular.pdf',
      file_name: file?.name || 'circular.pdf',
      publish_date: pubDate,
      created_at: new Date().toISOString(),
      category: payload.category || 'General',
      size: file ? `${Math.round(file.size / 1024)} KB` : 'PDF'
    };
    list.unshift(newItem);
    if (!setStoredData(STORAGE_KEYS.NOTICES, list)) {
      if (file) await deleteLocalFile(id);
      throw new Error('The circular could not be saved in this browser.');
    }
    return newItem;
  }

  return { success: true };
};

// Public File Request (visitor gallery upload, online admission form)
export const publicFileRequest = async (action, payload = {}, file) => {
  let fileData = '';
  if (file) {
    fileData = await compressImageFile(file);
  }

  if (action === 'public.gallery.upload' || action === 'user.gallery.share') {
    const list = getStoredData(STORAGE_KEYS.GALLERY, DEFAULT_GALLERY_ITEMS);
    const isVideo = isVideoMediaFile(file);
    const mediaType = isVideo ? 'video' : 'image';
    const effectiveUrl = fileData || campusImg;

    const newItem = normalizeMediaItem({
      id: 'user_' + Date.now().toString(),
      title: payload.title || (file?.name ? file.name.replace(/\.[^/.]+$/, '') : 'Campus Photo'),
      category: payload.category || 'facilities',
      type: mediaType,
      mediaType: mediaType,
      image_url: effectiveUrl,
      publicUrl: effectiveUrl,
      image: effectiveUrl,
      mediaUrl: effectiveUrl,
      url: effectiveUrl,
      filename: file?.name || '',
      description: payload.description || payload.desc || '',
      desc: payload.description || payload.desc || '',
      uploadedBy: payload.uploaderName || payload.uploadedBy || 'Student / Visitor',
      uploaderName: payload.uploaderName || payload.uploadedBy || 'Student / Visitor',
      status: 'pending', // Requires admin moderation
      isApproved: false,
      date: new Date().toISOString().split('T')[0],
      uploadedTime: 'Recent'
    });

    list.unshift(newItem);
    setStoredData(STORAGE_KEYS.GALLERY, list);
    return { success: true, item: newItem };
  }

  if (action === 'public.admission.submit' || payload.table === 'admissions') {
    const list = getStoredData(STORAGE_KEYS.ADMISSIONS, DEFAULT_ADMISSIONS);
    const studentId = payload.student_id || ('CASDCT-' + Math.floor(100000 + Math.random() * 900000));
    
    const marksObt = Number(payload.obtained_marks || payload.matricMarks || 800);
    const marksTotal = Number(payload.total_marks || payload.matricTotal || 1100);
    const calcMerit = marksTotal > 0 ? ((marksObt / marksTotal) * 100).toFixed(1) : '75.0';

    const newAdmission = normalizeAdmissionItem({
      regId: studentId,
      fullName: payload.name || payload.fullName || 'Student Applicant',
      fatherName: payload.father_name || payload.fatherName || '',
      phone: payload.phone || payload.mobile || '',
      program: payload.program || 'BS Program',
      discipline: payload.discipline || '',
      matricMarks: String(marksObt),
      matricTotal: String(marksTotal),
      meritPct: payload.meritPct || calcMerit,
      status: 'pending',
      feeSlipUrl: fileData || '',
      feeSlipName: file?.name || '',
      isPaid: Boolean(fileData),
      feeVerified: false,
      paymentStatus: fileData ? 'Fee Slip Uploaded · Pending Verification' : 'Pending',
      submittedAt: new Date().toISOString().split('T')[0]
    });

    list.unshift(newAdmission);
    setStoredData(STORAGE_KEYS.ADMISSIONS, list);
    return { success: true, regId: studentId };
  }

  // Payment Verification Submission
  if (action === 'public.payment.submit' || action === 'user.payment.verify') {
    const list = getStoredData(STORAGE_KEYS.ADMISSIONS, DEFAULT_ADMISSIONS);
    const studentId = payload.student_id || payload.regId || payload.studentId || ('CASDCT-' + Math.floor(100000 + Math.random() * 900000));
    const trxId = payload.trxId || payload.trx_id || '';
    const feeAmount = Number(payload.amount || payload.feeAmount || 300);

    const existingIndex = list.findIndex(item => item.regId === studentId || item.id === studentId);
    let updatedAdmission;

    if (existingIndex >= 0) {
      updatedAdmission = normalizeAdmissionItem({
        ...list[existingIndex],
        fullName: payload.studentName || list[existingIndex].fullName || 'Student Applicant',
        program: payload.program || list[existingIndex].program || 'Intermediate',
        trxId,
        paymentMethod: 'EasyPaisa',
        feeAmount,
        paymentAmount: feeAmount,
        feeSlipUrl: fileData || list[existingIndex].feeSlipUrl || '',
        feeSlipName: file?.name || list[existingIndex].feeSlipName || '',
        isPaid: true,
        feeVerified: false,
        paymentStatus: `EasyPaisa (TRX: ${trxId}) · Pending Verification`,
        notes: payload.notes || list[existingIndex].notes || '',
        paymentSubmittedAt: new Date().toISOString()
      });
      list[existingIndex] = updatedAdmission;
    } else {
      updatedAdmission = normalizeAdmissionItem({
        regId: studentId,
        fullName: payload.studentName || payload.name || 'Student Applicant',
        program: payload.program || 'Intermediate',
        trxId,
        paymentMethod: 'EasyPaisa',
        feeAmount,
        paymentAmount: feeAmount,
        feeSlipUrl: fileData || '',
        feeSlipName: file?.name || '',
        isPaid: true,
        feeVerified: false,
        paymentStatus: `EasyPaisa (TRX: ${trxId}) · Pending Verification`,
        notes: payload.notes || '',
        status: 'pending',
        submittedAt: new Date().toISOString().split('T')[0]
      });
      list.unshift(updatedAdmission);
    }

    setStoredData(STORAGE_KEYS.ADMISSIONS, list);
    return { success: true, regId: studentId, admission: updatedAdmission };
  }

  return { success: true };
};

export const publicRequest = async () => ({ success: true });
export const fileRequest = async (action, payload, file) => publicFileRequest(action, payload, file);

// Subscriptions
export const subscribeApprovedGallery = (callback) => {
  if (typeof callback !== 'function') return () => {};
  const notify = () => {
    const data = getStoredData(STORAGE_KEYS.GALLERY, DEFAULT_GALLERY_ITEMS);
    const approved = (Array.isArray(data) && data.length > 0 ? data : DEFAULT_GALLERY_ITEMS)
      .filter(item => item.status === 'approved' || item.isApproved === true)
      .map(normalizeMediaItem);
    callback(approved);
  };
  notify();
  window.addEventListener('casdct_local_storage_updated', notify);
  return () => window.removeEventListener('casdct_local_storage_updated', notify);
};

export const subscribeFaculty = (callback) => {
  if (typeof callback !== 'function') return () => {};
  const notify = () => {
    const data = getStoredData(STORAGE_KEYS.FACULTY, DEFAULT_FACULTY_MEMBERS);
    const list = (Array.isArray(data) ? data : DEFAULT_FACULTY_MEMBERS)
      .map(normalizeFacultyItem)
      .sort((a, b) => (a.sort_order || 99) - (b.sort_order || 99));
    callback(list);
  };
  notify();
  window.addEventListener('casdct_local_storage_updated', notify);
  return () => window.removeEventListener('casdct_local_storage_updated', notify);
};

export const subscribeAdmissions = (callback) => {
  if (typeof callback !== 'function') return () => {};
  const notify = () => {
    const data = getStoredData(STORAGE_KEYS.ADMISSIONS, DEFAULT_ADMISSIONS);
    const list = (Array.isArray(data) && data.length > 0 ? data : DEFAULT_ADMISSIONS).map(normalizeAdmissionItem);
    callback(list);
  };
  notify();
  window.addEventListener('casdct_local_storage_updated', notify);
  return () => window.removeEventListener('casdct_local_storage_updated', notify);
};

export const subscribeMeritList = (callback) => {
  if (typeof callback !== 'function') return () => {};
  const notify = () => {
    const data = getStoredData(STORAGE_KEYS.ADMISSIONS, DEFAULT_ADMISSIONS);
    const settings = getStoredData(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
    const isLive = settings.merit_list_live !== undefined ? Boolean(settings.merit_list_live) : true;
    const list = (Array.isArray(data) && data.length > 0 ? data : DEFAULT_ADMISSIONS)
      .map(normalizeAdmissionItem)
      .sort((a, b) => Number(b.meritPct || 0) - Number(a.meritPct || 0));
    callback({
      published: isLive,
      admissions: list
    });
  };
  notify();
  window.addEventListener('casdct_local_storage_updated', notify);
  return () => window.removeEventListener('casdct_local_storage_updated', notify);
};

export const subscribeAnnouncements = (callback) => {
  if (typeof callback !== 'function') return () => {};
  const notify = () => {
    const data = getStoredData(STORAGE_KEYS.NOTICES, DEFAULT_CIRCULAR_ITEMS);
    callback(Array.isArray(data) ? data : DEFAULT_CIRCULAR_ITEMS);
  };
  notify();
  window.addEventListener('casdct_local_storage_updated', notify);
  return () => window.removeEventListener('casdct_local_storage_updated', notify);
};

export const subscribeHomeContent = (callback) => {
  if (typeof callback !== 'function') return () => {};
  const notify = () => {
    const settings = getStoredData(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
    let notices = settings.notices;
    if (!Array.isArray(notices) || notices.length === 0) {
      try {
        const stored = localStorage.getItem('casdct_homepage_notices');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) {
            notices = parsed;
          }
        }
      } catch {
        // ignore
      }
    }
    const noticeBoard = normalizeNoticeBoardContent(settings.noticeBoard, settings.tickerAnnouncements);
    callback({
      ...DEFAULT_SETTINGS,
      ...settings,
      noticeBoard,
      tickerAnnouncements: noticeBoard.tickerAnnouncements,
      notices: Array.isArray(notices) ? notices : []
    });
  };
  notify();
  window.addEventListener('casdct_local_storage_updated', notify);
  return () => window.removeEventListener('casdct_local_storage_updated', notify);
};

// Flexible Local Data Subscriber
export const subscribeLocalData = (typeOrCallback, maybeCallback) => {
  let type = 'general';
  let callback = null;

  if (typeof typeOrCallback === 'string') {
    type = typeOrCallback;
    callback = maybeCallback;
  } else if (typeof typeOrCallback === 'function') {
    callback = typeOrCallback;
  }

  if (typeof callback !== 'function') return () => {};

  if (type === 'faculty') return subscribeFaculty(callback);
  if (type === 'gallery' || type === 'media') return subscribeApprovedGallery(callback);
  if (type === 'admissions') return subscribeAdmissions(callback);
  if (type === 'notices' || type === 'circulars') return subscribeAnnouncements(callback);
  if (type === 'settings') return subscribeHomeContent(callback);
  if (type === 'popup_notice' || type === 'popup' || type === 'popupNotice') return subscribePopupNotice(callback);
  if (type === 'payment' || type === 'payment_settings') return subscribePaymentSettings(callback);

  // Fallback generic subscriber
  const notify = () => callback([]);
  notify();
  window.addEventListener('casdct_local_storage_updated', notify);
  return () => window.removeEventListener('casdct_local_storage_updated', notify);
};

export const getPopupNotice = () => {
  try {
    const raw = localStorage.getItem('casdct_popup_notice');
    if (raw) return { ...DEFAULT_POPUP_NOTICE, ...JSON.parse(raw) };
  } catch {
    // fallback
  }
  return getStoredData(STORAGE_KEYS.POPUP_NOTICE, DEFAULT_POPUP_NOTICE);
};

export const savePopupNotice = (noticeData) => {
  const current = getPopupNotice();
  const updated = { ...current, ...noticeData };
  setStoredData(STORAGE_KEYS.POPUP_NOTICE, updated);
  try {
    localStorage.setItem('casdct_popup_notice', JSON.stringify(updated));
  } catch (e) {
    console.warn('LocalStorage error:', e);
  }
  return updated;
};

export const subscribePopupNotice = (callback) => {
  if (typeof callback !== 'function') return () => {};
  const notify = () => {
    const notice = getPopupNotice();
    callback(notice);
  };
  notify();
  window.addEventListener('casdct_local_storage_updated', notify);
  return () => window.removeEventListener('casdct_local_storage_updated', notify);
};

export const getPaymentSettings = () => {
  const settings = getStoredData(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
  return {
    easypaisaTitle: settings.easypaisa_title || settings.easypaisaTitle || DEFAULT_SETTINGS.easypaisa_title,
    easypaisaNumber: settings.easypaisa_number || settings.easypaisaNumber || DEFAULT_SETTINGS.easypaisa_number,
    interFee: Number(settings.fee_inter ?? settings.interFee ?? 300),
    bsFee: Number(settings.fee_bs ?? settings.bsFee ?? 500),
    instructions: settings.payment_instructions || settings.instructions || DEFAULT_SETTINGS.payment_instructions
  };
};

export const savePaymentSettings = (paymentSettings) => {
  const currentSettings = getStoredData(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
  const updatedSettings = {
    ...currentSettings,
    easypaisa_title: paymentSettings.easypaisaTitle ?? paymentSettings.easypaisa_title ?? currentSettings.easypaisa_title,
    easypaisa_number: paymentSettings.easypaisaNumber ?? paymentSettings.easypaisa_number ?? currentSettings.easypaisa_number,
    fee_inter: Number(paymentSettings.interFee ?? paymentSettings.fee_inter ?? 300),
    fee_bs: Number(paymentSettings.bsFee ?? paymentSettings.fee_bs ?? 500),
    payment_instructions: paymentSettings.instructions ?? paymentSettings.payment_instructions ?? currentSettings.payment_instructions
  };
  setStoredData(STORAGE_KEYS.SETTINGS, updatedSettings);
  if (updatedSettings.easypaisa_title) localStorage.setItem('casdct_easypaisa_title', updatedSettings.easypaisa_title);
  if (updatedSettings.easypaisa_number) localStorage.setItem('casdct_easypaisa_number', updatedSettings.easypaisa_number);
  if (updatedSettings.fee_inter !== undefined) localStorage.setItem('casdct_fee_inter', String(updatedSettings.fee_inter));
  if (updatedSettings.fee_bs !== undefined) localStorage.setItem('casdct_fee_bs', String(updatedSettings.fee_bs));
  if (updatedSettings.payment_instructions) localStorage.setItem('casdct_payment_instructions', updatedSettings.payment_instructions);
  return updatedSettings;
};

export const subscribePaymentSettings = (callback) => {
  if (typeof callback !== 'function') return () => {};
  const notify = () => {
    callback(getPaymentSettings());
  };
  notify();
  window.addEventListener('casdct_local_storage_updated', notify);
  return () => window.removeEventListener('casdct_local_storage_updated', notify);
};

export const subscribeWaitList = subscribeLocalData;
export const subscribeWaitlist = subscribeLocalData;
export const subscribeLocalChanges = (keys, callback) => {
  if (typeof callback === 'function') {
    window.addEventListener('casdct_local_storage_updated', callback);
    return () => window.removeEventListener('casdct_local_storage_updated', callback);
  }
  return () => {};
};
export const subscribeSiteContent = subscribeHomeContent;
export const subscribeAdminData = subscribeHomeContent;
export const subscribeLocalDataList = subscribeLocalData;
export const subscribeApprovedGalleryList = subscribeApprovedGallery;
export const subscribeGallery = subscribeApprovedGallery;

export default {
  subscribeLocalData,
  subscribeHomeContent,
  subscribeWaitList,
  subscribeAdmissions,
  subscribeMeritList,
  subscribeApprovedGallery,
  subscribeLocalChanges,
  subscribeAnnouncements,
  subscribeSiteContent,
  subscribeAdminData,
  subscribeFaculty,
  getPopupNotice,
  savePopupNotice,
  subscribePopupNotice,
  getPaymentSettings,
  savePaymentSettings,
  subscribePaymentSettings
};
