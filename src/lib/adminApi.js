// Client-side Storage API implementation for Captain Ashfaq Shaheed Degree College, Tank
import campusImg from '../assets/campus.png';
import principalImg from '../assets/principal.jpg';
import {
  DEFAULT_NOTICE_BOARD_CONTENT,
  normalizeNoticeBoardContent
} from './siteContentDefaults';
import { signOutLocalAdmin } from './adminAuth';
import { supabase } from './supabase';
import { DEFAULT_PAYMENT_GATEWAY_SETTINGS, isDuplicateTrxError, isValidTrxId, normalizeTrxId } from './paymentConfig';
import { auditAdminAction, fetchApplications, fetchPublicCirculars, fetchPublicFaculty, fetchPublicGallery, fetchPublicNotices, subscribeTable } from './supabaseData';
import {
  clearOnlineAdmissions,
  deleteOnlineAdmission,
  fetchAdminAdmissions,
  fetchPublishedMeritLists,
  submitAdmissionPayment,
  submitOnlineAdmission,
  subscribePublishedMeritLists,
  subscribeAdminAdmissions,
  updateOnlineAdmission
} from './meritLists';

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
  easypaisa_title: DEFAULT_PAYMENT_GATEWAY_SETTINGS.easypaisaTitle,
  easypaisa_number: DEFAULT_PAYMENT_GATEWAY_SETTINGS.easypaisaNumber,
  fee_inter: DEFAULT_PAYMENT_GATEWAY_SETTINGS.interFee,
  fee_bs: DEFAULT_PAYMENT_GATEWAY_SETTINGS.bsFee,
  payment_instructions: DEFAULT_PAYMENT_GATEWAY_SETTINGS.instructions,
  tickerAnnouncements: DEFAULT_NOTICE_BOARD_CONTENT.tickerAnnouncements,
  noticeBoard: DEFAULT_NOTICE_BOARD_CONTENT
};

export { DEFAULT_PAYMENT_GATEWAY_SETTINGS } from './paymentConfig';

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
    window.dispatchEvent(new CustomEvent('casdct_local_storage_updated', { detail: { key } }));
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
  if (file?.receipt_path) return (await supabase.storage.from('receipts').createSignedUrl(file.receipt_path, 3600)).data?.signedUrl || '';
  if (file?.media_path) return (await supabase.storage.from('gallery').createSignedUrl(file.media_path, 3600)).data?.signedUrl || '';
  if (file?.file_path) return (await supabase.storage.from('circulars').createSignedUrl(file.file_path, 3600)).data?.signedUrl || '';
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

export const getAdminSessionUsername = () => 'Admin';
export const signOutAdmin = signOutLocalAdmin;

// Main Admin Request Handler
export const adminRequest = async (action, payload = {}) => {
  // Live Supabase-backed admin operations. The legacy browser adapter below remains only for non-database site settings.
  if (action === 'admin.bootstrap') {
    const [admissions, facultyRows, galleryRows, noticeRows, circularRows, meritResult, paymentsResult] = await Promise.all([
      fetchApplications(), supabase.from('faculty_members').select('*').order('created_at'), supabase.from('gallery_items').select('*').order('created_at', { ascending: false }), supabase.from('notices').select('*').order('created_at', { ascending: false }), supabase.from('circulars').select('*').order('created_at', { ascending: false }), supabase.from('merit_lists').select('*').order('created_at', { ascending: false }), supabase.from('payments').select('*').order('created_at', { ascending: false })
    ]);
    for (const result of [facultyRows, galleryRows, noticeRows, circularRows, meritResult, paymentsResult]) if (result.error) throw result.error;
    const trxCounts = paymentsResult.data.reduce((counts, payment) => ({ ...counts, [payment.trx_id]: (counts[payment.trx_id] || 0) + 1 }), {});
    const applicationById = new Map(admissions.map((application) => [application.id, application]));
    for (const payment of paymentsResult.data) {
      const application = applicationById.get(payment.application_id); if (!application) continue;
      application.trxId = payment.trx_id; application.feeAmount = payment.amount; application.paymentId = payment.id; application.paymentStatus = payment.status;
      application.feeVerified = payment.status === 'verified'; application.feeSlipPath = payment.receipt_path;
      application.feeSlipUrl = (await supabase.storage.from('receipts').createSignedUrl(payment.receipt_path, 3600)).data?.signedUrl || '';
      application.trxDuplicate = trxCounts[payment.trx_id] > 1;
    }
    const gallery = await Promise.all(galleryRows.data.map(async (row) => ({ ...row, media_path: row.media_path, publicUrl: (await supabase.storage.from('gallery').createSignedUrl(row.media_path, 3600)).data?.signedUrl || '', status: row.status })));
    const { data: auth } = await supabase.auth.getUser();
    const { data: profile } = auth.user ? await supabase.from('profiles').select('full_name').eq('id', auth.user.id).maybeSingle() : { data: null };
    return { username: profile?.full_name || auth.user?.email || 'Admin', admissions, faculty: await Promise.all(facultyRows.data.map(async (row) => normalizeFacultyItem({ ...row, id: row.id, name: row.full_name, photo_url: row.photo_path ? (await supabase.storage.from('gallery').createSignedUrl(row.photo_path, 3600)).data?.signedUrl || '' : '' }))), gallery: gallery.map(normalizeMediaItem), circulars: circularRows.data, notices: noticeRows.data, payments: paymentsResult.data, publishedMeritLists: await Promise.all(meritResult.data.map(async (row) => ({ ...row.data, id: row.id, title: row.title, program: row.program, file_path: row.file_path, pdf_url: (await supabase.storage.from('circulars').createSignedUrl(row.file_path, 3600)).data?.signedUrl || '' }))), settings: { ...DEFAULT_SETTINGS }, popupNotice: getStoredData(STORAGE_KEYS.POPUP_NOTICE, DEFAULT_POPUP_NOTICE) };
  }
  if (action === 'admin.admission.update') {
    if (payload.feeVerified !== undefined) throw new Error('Payment approval and rejection are available only in Fee Records.');
    const updated = await updateOnlineAdmission(payload.regId, payload);
    await auditAdminAction('application.updated', { tracking_code: payload.regId, changes: Object.keys(payload).filter((key) => key !== 'regId') });
    return updated;
  }
  if (action === 'admin.payment.update') {
    const trxId = normalizeTrxId(payload.trxId);
    if (!isValidTrxId(trxId)) throw new Error('Enter a valid 11-digit transaction ID.');
    const amount = Number(payload.amount);
    if (!Number.isFinite(amount) || amount <= 0) throw new Error('Payment amount must be greater than zero.');
    const { data, error } = await supabase.from('payments').update({ trx_id: trxId, amount }).eq('id', payload.paymentId).select().single();
    if (error) {
      if (isDuplicateTrxError(error)) throw new Error('This transaction ID has already been submitted. Enter the correct unique TRX ID.');
      throw error;
    }
    await auditAdminAction('payment.details_updated', { payment_id: data.id });
    return data;
  }
  if (action === 'admin.payment.review') {
    if (!['verified', 'rejected'].includes(payload.status)) throw new Error('Choose Approve or Reject for this payment.');
    const { data, error } = await supabase.from('payments').update({ status: payload.status }).eq('id', payload.paymentId).select().single();
    if (error) throw error;
    await auditAdminAction(payload.status === 'verified' ? 'payment.verified' : 'payment.rejected', { payment_id: data.id, application_id: data.application_id });
    return data;
  }
  if (action === 'admin.payment.delete') {
    const { data: payment, error: lookupError } = await supabase.from('payments').select('id, application_id, receipt_path').eq('id', payload.paymentId).single();
    if (lookupError) throw lookupError;
    const { error } = await supabase.from('payments').delete().eq('id', payment.id);
    if (error) throw error;
    if (payment.receipt_path) {
      const { error: storageError } = await supabase.storage.from('receipts').remove([payment.receipt_path]);
      if (storageError) console.warn('Payment was deleted, but its receipt file could not be removed:', storageError.message);
    }
    await auditAdminAction('payment.deleted', { payment_id: payment.id, application_id: payment.application_id });
    return { success: true, paymentId: payment.id };
  }
  if (action === 'admin.admission.delete') { const result = await deleteOnlineAdmission(payload.regId); await auditAdminAction('application.deleted', { tracking_code: payload.regId }); return result; }
  if (action === 'admin.admissions.clear') { const { error } = await supabase.from('applications').delete().neq('id', ''); if (error) throw error; return { success: true }; }
  if (action === 'admin.circular.delete') { const { data } = await supabase.from('circulars').select('file_path').eq('id', payload.id).single(); const { error } = await supabase.from('circulars').delete().eq('id', payload.id); if (error) throw error; if (data?.file_path) await supabase.storage.from('circulars').remove([data.file_path]); await auditAdminAction('circular.deleted', { id: payload.id }); return { success: true }; }
  if (action === 'admin.notice.save') {
    const n = payload.notice || payload; const values = { title: n.title, body: n.body || n.content || '', category: n.category || 'General', is_published: n.is_published ?? n.isPublished ?? true };
    const result = n.id ? await supabase.from('notices').update(values).eq('id', n.id).select().single() : await supabase.from('notices').insert(values).select().single(); if (result.error) throw result.error; await auditAdminAction('notice.saved', { id: result.data.id }); return result.data;
  }
  if (action === 'admin.notice.delete') { const { error } = await supabase.from('notices').delete().eq('id', payload.id); if (error) throw error; await auditAdminAction('notice.deleted', { id: payload.id }); return { success: true }; }
  if (action === 'admin.homeContent.save') {
    const home = payload.homeContent || payload; const board = home.noticeBoard || {};
    const rows = [
      ...(board.title || board.summary ? [{ title: board.title || 'Notice Board', body: [board.summary, board.content].filter(Boolean).join('\n\n'), category: 'notice-board', is_published: true }] : []),
      ...(home.tickerAnnouncements || []).map((title) => ({ title, body: title, category: 'ticker', is_published: true }))
    ];
    const { error: hideError } = await supabase.from('notices').update({ is_published: false }).eq('is_published', true); if (hideError) throw hideError;
    if (rows.length) { const { error } = await supabase.from('notices').insert(rows); if (error) throw error; }
    await auditAdminAction('notices.published', { count: rows.length }); return { success: true };
  }
  if (action === 'admin.gallery.moderate' || action === 'admin.gallery.approve' || action === 'admin.gallery.reject' || action === 'admin.gallery.category') {
    const status = action === 'admin.gallery.approve' ? 'approved' : action === 'admin.gallery.reject' ? 'rejected' : payload.status;
    const { data, error } = await supabase.from('gallery_items').update({ ...(status ? { status } : {}), ...(payload.category ? { category: payload.category } : {}) }).eq('id', payload.id).select().single();
    if (error) throw error; await auditAdminAction(`gallery.${status || 'updated'}`, { id: payload.id }); return normalizeMediaItem(data);
  }
  if (action === 'admin.gallery.delete') { const { data } = await supabase.from('gallery_items').select('media_path').eq('id', payload.id).single(); const { error } = await supabase.from('gallery_items').delete().eq('id', payload.id); if (error) throw error; if (data?.media_path) await supabase.storage.from('gallery').remove([data.media_path]); await auditAdminAction('gallery.deleted', { id: payload.id }); return { success: true }; }
  if (action === 'admin.faculty.save') {
    const f = payload.faculty || payload; const row = { full_name: f.full_name || f.name, designation: f.designation || f.role, department: f.department || f.dept, qualification: f.qualification || f.qual, photo_path: f.photo_path || null, is_active: f.is_active ?? true };
    const result = f.id ? await supabase.from('faculty_members').update(row).eq('id', f.id).select().single() : await supabase.from('faculty_members').insert(row).select().single(); if (result.error) throw result.error; await auditAdminAction('faculty.saved', { id: result.data.id }); return normalizeFacultyItem({ ...result.data, name: result.data.full_name });
  }
  if (action === 'admin.faculty.delete') { const { error } = await supabase.from('faculty_members').delete().eq('id', payload.id); if (error) throw error; await auditAdminAction('faculty.deleted', { id: payload.id }); return { success: true }; }
  if (action === 'admin.bootstrap') {
    const rawGallery = getStoredData(STORAGE_KEYS.GALLERY, DEFAULT_GALLERY_ITEMS);
    const rawFaculty = getStoredData(STORAGE_KEYS.FACULTY, DEFAULT_FACULTY_MEMBERS);
    const rawNotices = getStoredData(STORAGE_KEYS.NOTICES, []);
    const rawSettings = getStoredData(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);

    const admissions = await fetchAdminAdmissions();
    const publishedMeritLists = await fetchPublishedMeritLists();

    return {
      username: getAdminSessionUsername(),
      admissions,
      publishedMeritLists,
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
    return updateOnlineAdmission(payload.regId, payload);
  }

  // Delete a single admission record
  if (action === 'admin.admission.delete') {
    return deleteOnlineAdmission(payload.regId);
  }

  // Clear all admission records
  if (action === 'admin.admissions.clear') {
    return clearOnlineAdmissions();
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
  if (action === 'admin.gallery.upload') {
    if (!file) throw new Error('Choose a file to upload.');
    const path = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const uploaded = await supabase.storage.from('gallery').upload(path, file, { contentType: file.type, upsert: false }); if (uploaded.error) throw uploaded.error;
    const result = await supabase.from('gallery_items').insert({ title: payload.title || file.name, category: payload.category || 'facilities', media_path: path, status: 'approved' }).select().single();
    if (result.error) { await supabase.storage.from('gallery').remove([path]); throw result.error; }
    await auditAdminAction('gallery.uploaded', { id: result.data.id });
    return normalizeMediaItem({ ...result.data, publicUrl: (await supabase.storage.from('gallery').createSignedUrl(path, 3600)).data?.signedUrl || '' });
  }
  if (action === 'admin.circular.save') {
    if (!file) throw new Error('Choose a circular file to upload.');
    const path = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const uploaded = await supabase.storage.from('circulars').upload(path, file, { contentType: file.type, upsert: false }); if (uploaded.error) throw uploaded.error;
    const result = await supabase.from('circulars').insert({ title: payload.title || file.name, file_path: path }).select().single();
    if (result.error) { await supabase.storage.from('circulars').remove([path]); throw result.error; }
    await auditAdminAction('circular.uploaded', { id: result.data.id }); return result.data;
  }
  if (action === 'admin.faculty.save' && file) {
    const path = `faculty/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const uploaded = await supabase.storage.from('gallery').upload(path, file, { contentType: file.type, upsert: true }); if (uploaded.error) throw uploaded.error;
    payload.faculty = { ...(payload.faculty || payload), photo_path: path }; delete payload.faculty.photo_url; delete payload.faculty.image_url;
    return adminRequest(action, payload);
  }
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
      category: payload.category || 'Circular',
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
  if (action === 'public.admission.submit' || action === 'user.admission.submit') {
    return submitOnlineAdmission({ ...payload, applicationId: payload.applicationId || payload.student_id, studentName: payload.studentName || payload.fullName || payload.name, fatherName: payload.fatherName || payload.father_name, programLevel: payload.programLevel || payload.programType || 'Intermediate', marksObtained: payload.marksObtained || payload.obtained_marks || payload.matricMarks, marksTotal: payload.marksTotal || payload.total_marks || payload.matricTotal });
  }
  if (action === 'public.admission.submit') {
    return submitOnlineAdmission(payload);
  }
  if (action === 'public.payment.submit' || action === 'user.payment.verify') {
    return submitAdmissionPayment(payload, file);
  }
  if (action === 'public.gallery.upload' || action === 'user.gallery.share') {
    if (!file) throw new Error('Choose a photo or video to submit.');
    const path = `public-${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const uploaded = await supabase.storage.from('gallery').upload(path, file, { contentType: file.type, upsert: false }); if (uploaded.error) throw uploaded.error;
    const result = await supabase.from('gallery_items').insert({ title: payload.title || file.name, category: payload.category || 'facilities', media_path: path, status: 'pending' });
    if (result.error) { await supabase.storage.from('gallery').remove([path]); throw result.error; }
    return { success: true };
  }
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

  if (payload.table === 'admissions') {
    return submitOnlineAdmission({
      ...payload,
      applicationId: payload.applicationId || payload.student_id,
      studentName: payload.studentName || payload.fullName || payload.name,
      fatherName: payload.fatherName || payload.father_name,
      programLevel: payload.programLevel || payload.programType || 'Intermediate',
      marksObtained: payload.marksObtained || payload.obtained_marks || payload.matricMarks,
      marksTotal: payload.marksTotal || payload.total_marks || payload.matricTotal
    });
  }

  return { success: true };
};

export const publicRequest = async () => ({ success: true });
export const fileRequest = async (action, payload, file) => publicFileRequest(action, payload, file);

// Subscriptions
export const subscribeApprovedGallery = (callback) => {
  let active = true;
  const refresh = async () => { try { const rows = await fetchPublicGallery(); if (active) callback(await Promise.all(rows.map(async (row) => normalizeMediaItem({ ...row, publicUrl: (await supabase.storage.from('gallery').createSignedUrl(row.media_path, 3600)).data?.signedUrl || '' })))); } catch (error) { if (active) console.error('Gallery query failed:', error); } };
  refresh(); const stop = subscribeTable('gallery_items', refresh); return () => { active = false; stop(); };
  /* Legacy local subscription retained for fallback environments. */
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
  let active = true;
  const refresh = async () => { try { const rows = await fetchPublicFaculty(); if (active) callback(rows.map((row) => normalizeFacultyItem({ ...row, name: row.full_name, photo_url: row.photo_url }))); } catch (error) { if (active) console.error('Faculty query failed:', error); } };
  refresh(); const stop = subscribeTable('faculty_members', refresh); return () => { active = false; stop(); };
  /* Legacy local subscription retained for fallback environments. */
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
    fetchAdminAdmissions()
      .then(callback)
      .catch((error) => console.error('Unable to load browser-stored admissions:', error));
  };
  notify();
  return subscribeAdminAdmissions(notify);
};

export const subscribeMeritList = (callback) => {
  if (typeof callback !== 'function') return () => {};
  return subscribePublishedMeritLists((lists) => callback({
    published: lists.length > 0,
    admissions: [],
    lists
  }));
};

export const subscribeAnnouncements = (callback) => {
  let active = true;
  const refresh = async () => { try { const rows = await fetchPublicNotices(); if (active) callback(rows); } catch (error) { if (active) console.error('Notice query failed:', error); } };
  refresh(); const stop = subscribeTable('notices', refresh); return () => { active = false; stop(); };
  /* Legacy local subscription retained for fallback environments. */
  if (typeof callback !== 'function') return () => {};
  const notify = () => {
    const data = getStoredData(STORAGE_KEYS.NOTICES, DEFAULT_CIRCULAR_ITEMS);
    callback(Array.isArray(data) ? data : DEFAULT_CIRCULAR_ITEMS);
  };
  notify();
  window.addEventListener('casdct_local_storage_updated', notify);
  return () => window.removeEventListener('casdct_local_storage_updated', notify);
};

export const subscribeCirculars = (callback) => {
  let active = true;
  const refresh = async () => {
    try {
      const rows = await fetchPublicCirculars();
      if (active) callback(rows);
    } catch (error) {
      if (active) console.error('Circulars query failed:', error);
    }
  };
  refresh();
  const stop = subscribeTable('circulars', refresh);
  return () => { active = false; stop(); };
};

export const subscribeHomeContent = (callback) => {
  let active = true;
  const refresh = async () => { try { const rows = await fetchPublicNotices(); if (active) callback({ notices: rows, tickerAnnouncements: rows.map((row) => row.title), noticeBoard: { ...DEFAULT_NOTICE_BOARD_CONTENT, announcements: rows.map((row) => ({ id: row.id, title: row.title, body: row.body, category: row.category, created_at: row.created_at })) } }); } catch (error) { if (active) console.error('Published notice query failed:', error); } };
  refresh(); const stop = subscribeTable('notices', refresh); return () => { active = false; stop(); };
  /* Legacy local subscription retained for fallback environments. */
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
  if (type === 'notices') return subscribeAnnouncements(callback);
  if (type === 'circulars') return subscribeCirculars(callback);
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
  if (typeof callback !== 'function') return () => {};
  const storageKeys = {
    admissions: STORAGE_KEYS.ADMISSIONS,
    gallery: STORAGE_KEYS.GALLERY,
    faculty: STORAGE_KEYS.FACULTY,
    settings: STORAGE_KEYS.SETTINGS,
    circulars: STORAGE_KEYS.NOTICES
  };
  const watchedKeys = (keys || []).map((key) => storageKeys[key] || key);
  const handleLocalUpdate = (event) => {
    const changedKey = event.detail?.key;
    if (!changedKey || watchedKeys.includes(changedKey)) callback();
  };
  const handleStorage = (event) => {
    if (!event.key || watchedKeys.includes(event.key)) callback();
  };
  window.addEventListener('casdct_local_storage_updated', handleLocalUpdate);
  window.addEventListener('storage', handleStorage);
  return () => {
    window.removeEventListener('casdct_local_storage_updated', handleLocalUpdate);
    window.removeEventListener('storage', handleStorage);
  };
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
  subscribeCirculars,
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
