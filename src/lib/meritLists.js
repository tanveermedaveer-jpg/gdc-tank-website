import { jsPDF } from 'jspdf';
import { supabase } from './supabase';
import { auditAdminAction, createApplication, fetchApplications, fetchPublicMeritLists, submitPayment } from './supabaseData';

const ADMISSIONS_KEY = 'casdct_admissions';
const PUBLISHED_LISTS_KEY = 'casdct_published_merit_lists';
const LOCAL_FILES_DB_NAME = 'casdct-local-files';
const LOCAL_FILES_STORE_NAME = 'files';
const MERIT_LIST_SESSION = '2026-27';
const MAX_RECEIPT_SIZE_BYTES = 5 * 1024 * 1024;
const fileUrlCache = new Map();

const createId = (prefix) => {
  const id = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `${prefix}-${id}`;
};

const readStoredArray = (key) => {
  let raw;
  try {
    raw = localStorage.getItem(key);
  } catch (error) {
    console.error(`Unable to access browser storage for ${key}:`, error);
    throw new Error('Browser storage is unavailable. Enable site storage and try again.');
  }
  if (!raw) return [];
  try {
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) throw new Error('Stored data is not a list.');
    return data;
  } catch (error) {
    console.error(`Unable to read stored data for ${key}:`, error);
    throw new Error('Saved admission data is unreadable. Export or clear the corrupted browser data before continuing.');
  }
};

const writeStoredArray = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Unable to save browser data for ${key}:`, error);
    if (error?.name === 'QuotaExceededError') {
      throw new Error('Browser storage is full. Remove old admission or merit-list records and try again.');
    }
    throw new Error('Unable to save data in this browser. Check site storage permissions and try again.');
  }
  window.dispatchEvent(new CustomEvent('casdct_local_storage_updated', { detail: { key } }));
};

const openLocalFilesDatabase = () => new Promise((resolve, reject) => {
  if (!window.indexedDB) {
    reject(new Error('This browser does not support persistent receipt and PDF storage.'));
    return;
  }
  const request = window.indexedDB.open(LOCAL_FILES_DB_NAME, 1);
  request.onupgradeneeded = () => {
    if (!request.result.objectStoreNames.contains(LOCAL_FILES_STORE_NAME)) {
      request.result.createObjectStore(LOCAL_FILES_STORE_NAME, { keyPath: 'id' });
    }
  };
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error || new Error('Unable to open browser file storage.'));
});

const storeLocalFile = async (id, blob, name, type) => {
  const database = await openLocalFilesDatabase();
  try {
    await new Promise((resolve, reject) => {
      const transaction = database.transaction(LOCAL_FILES_STORE_NAME, 'readwrite');
      transaction.objectStore(LOCAL_FILES_STORE_NAME).put({ id, blob, name, type });
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error || new Error('Unable to save the file in this browser.'));
      transaction.onabort = () => reject(transaction.error || new Error('Saving the file was cancelled.'));
    });
  } finally {
    database.close();
  }
};

const removeLocalFile = async (id) => {
  const database = await openLocalFilesDatabase();
  try {
    await new Promise((resolve, reject) => {
      const transaction = database.transaction(LOCAL_FILES_STORE_NAME, 'readwrite');
      transaction.objectStore(LOCAL_FILES_STORE_NAME).delete(id);
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error || new Error('Unable to remove the stored file.'));
      transaction.onabort = () => reject(transaction.error || new Error('Removing the stored file was cancelled.'));
    });
  } finally {
    database.close();
  }
  const cachedUrl = fileUrlCache.get(id);
  if (cachedUrl) URL.revokeObjectURL(cachedUrl);
  fileUrlCache.delete(id);
};

const getLocalFileUrl = async (id) => {
  if (!id) return '';
  const cachedUrl = fileUrlCache.get(id);
  if (cachedUrl) return cachedUrl;
  const database = await openLocalFilesDatabase();
  try {
    const record = await new Promise((resolve, reject) => {
      const transaction = database.transaction(LOCAL_FILES_STORE_NAME, 'readonly');
      const request = transaction.objectStore(LOCAL_FILES_STORE_NAME).get(id);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Unable to read the stored file.'));
    });
    if (!record?.blob) return '';
    const url = URL.createObjectURL(record.blob);
    fileUrlCache.set(id, url);
    return url;
  } finally {
    database.close();
  }
};

const normalizeAdmission = (item) => {
  const meritStatus = item.meritStatus || (
    item.status === 'approved' ? 'Selected' : item.status === 'rejected' ? 'Not Selected' : 'Pending'
  );
  const marksObtained = Number(item.marksObtained ?? item.intermediateMarks ?? item.matricMarks ?? 0);
  const marksTotal = Number(item.marksTotal ?? item.intermediateTotal ?? item.matricTotal ?? 0);
  return {
    ...item,
    regId: item.regId || item.applicationId || item.id,
    fullName: item.fullName || item.studentName || 'Applicant',
    fatherName: item.fatherName || '',
    program: item.program || 'Program not specified',
    programType: item.programType || item.programLevel || 'Intermediate',
    quota: item.quota || 'Open Merit',
    rollNumber: item.rollNumber || '',
    marksObtained,
    marksTotal,
    marksText: `${marksObtained}/${marksTotal}`,
    matricMarks: String(item.matricMarks || (item.programType === 'Intermediate' ? marksObtained : '')),
    matricTotal: String(item.matricTotal || (item.programType === 'Intermediate' ? marksTotal : '')),
    intermediateMarks: String(item.intermediateMarks || (item.programType === 'BS' ? marksObtained : '')),
    intermediateTotal: String(item.intermediateTotal || (item.programType === 'BS' ? marksTotal : '')),
    meritPct: Number(item.meritPct || (marksTotal > 0 ? (marksObtained / marksTotal) * 100 : 0)).toFixed(2),
    meritStatus,
    status: meritStatus === 'Selected' ? 'approved' : meritStatus === 'Not Selected' ? 'rejected' : 'pending',
    feeVerified: item.feeVerified === true,
    paymentStatus: item.paymentStatus || (item.feeVerified ? 'Verified' : 'Pending')
  };
};

const readAdmissions = () => readStoredArray(ADMISSIONS_KEY).map(normalizeAdmission);
const readPublishedLists = () => readStoredArray(PUBLISHED_LISTS_KEY);

const subscribeToStorageKeys = (keys, callback) => {
  const onLocalUpdate = (event) => {
    const changedKey = event.detail?.key;
    if (!changedKey || keys.includes(changedKey)) callback();
  };
  const onStorage = (event) => {
    if (!event.key || keys.includes(event.key)) callback();
  };
  window.addEventListener('casdct_local_storage_updated', onLocalUpdate);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener('casdct_local_storage_updated', onLocalUpdate);
    window.removeEventListener('storage', onStorage);
  };
};

export const submitOnlineAdmission = async (payload) => {
  const marksObtained = Number(payload.marksObtained);
  const marksTotal = Number(payload.marksTotal);
  if (!Number.isFinite(marksObtained) || !Number.isFinite(marksTotal) || marksObtained < 0 || marksTotal <= 0 || marksObtained > marksTotal) {
    throw new Error('Enter valid academic marks before submitting the application.');
  }
  if (!String(payload.studentName || '').trim() || !String(payload.fatherName || '').trim()) {
    throw new Error('Enter the student and father names before submitting the application.');
  }

  const applicationId = payload.applicationId || createId(`CASDCT-${new Date().getFullYear()}`);
  const programType = payload.programLevel || (String(payload.programType).includes('BS') ? 'BS' : 'Intermediate');
  const now = new Date().toISOString();
  const application = normalizeAdmission({
    ...payload,
    applicationId,
    regId: applicationId,
    fullName: String(payload.studentName).trim(),
    fatherName: String(payload.fatherName).trim(),
    programType,
    marksObtained,
    marksTotal,
    meritPct: ((marksObtained / marksTotal) * 100).toFixed(2),
    meritStatus: 'Pending',
    status: 'pending',
    quota: payload.quota || 'Open Merit',
    rollNumber: '',
    feeVerified: false,
    paymentStatus: 'Pending',
    submittedAt: now,
    appliedAt: now
  });
  return createApplication(application);
};

export const submitAdmissionPayment = async (payload, receiptFile) => {
  if (!receiptFile) throw new Error('A payment receipt file is required.');
  if (receiptFile.size > MAX_RECEIPT_SIZE_BYTES) throw new Error('Receipt file must be 5 MB or smaller.');
  if (!['image/jpeg', 'image/png', 'application/pdf'].includes(receiptFile.type)) {
    throw new Error('Receipt must be a JPEG, PNG, or PDF file.');
  }
  const trxId = String(payload.trxId || '').trim();
  if (!/^\d{11}$/.test(trxId)) throw new Error('Enter a valid 11-digit transaction ID before submitting payment details.');
  const amount = Number(payload.amount);
  if (!Number.isFinite(amount) || amount <= 0) throw new Error('Payment amount must be greater than zero.');

  return submitPayment({ ...payload, trxId, amount }, receiptFile);
};

export const fetchAdminAdmissions = async () => {
  return fetchApplications();
};

export const updateOnlineAdmission = async (applicationId, changes) => {
  const { data: current, error: findError } = await supabase.from('applications').select('*').eq('tracking_code', applicationId).single();
  if (findError) throw findError;
  const nextStatus = changes.status || (changes.meritStatus === 'Selected' ? 'approved' : changes.meritStatus === 'Not Selected' ? 'rejected' : undefined);
  const nextPayload = { ...(current.payload || {}), ...changes };
  const { data: row, error } = await supabase.from('applications').update({ ...(nextStatus ? { status: nextStatus } : {}), payload: nextPayload }).eq('id', current.id).select().single();
  if (error) throw error;
  return { ...nextPayload, id: row.id, regId: row.tracking_code, applicationId: row.tracking_code, fullName: row.applicant_name, program: row.program, status: row.status };
  /* Legacy local adapter retained for migration reference. */
  const admissions = readAdmissions();
  const index = admissions.findIndex((item) => item.regId === applicationId);
  if (index < 0) throw new Error('The admission record could not be found.');

  const updated = { ...admissions[index] };
  for (const [key, value] of Object.entries(changes)) {
    if (key === 'regId') continue;
    if (key === 'feeAmount') {
      const amount = value === '' || value === null ? '' : Number(value);
      if (amount !== '' && (!Number.isFinite(amount) || amount < 0)) {
        throw new Error('Fee amount must be a non-negative number.');
      }
      updated.feeAmount = amount;
      updated.paymentAmount = amount;
    } else if (key === 'feeVerified') {
      updated.feeVerified = value === true;
      updated.paymentStatus = value === true ? 'Verified' : 'Pending';
    } else if (key === 'meritStatus') {
      updated.meritStatus = value;
      updated.status = value === 'Selected' ? 'approved' : value === 'Not Selected' ? 'rejected' : 'pending';
    } else {
      updated[key] = value;
    }
  }
  admissions[index] = normalizeAdmission(updated);
  writeStoredArray(ADMISSIONS_KEY, admissions);
  return {
    ...admissions[index],
    feeSlipUrl: admissions[index].feeSlipFileId
      ? await getLocalFileUrl(admissions[index].feeSlipFileId)
      : admissions[index].feeSlipUrl || ''
  };
};

export const deleteOnlineAdmission = async (applicationId) => {
  const { error } = await supabase.from('applications').delete().eq('tracking_code', applicationId);
  if (error) throw error;
  return { success: true };
  /* Legacy local adapter retained for migration reference. */
  const admissions = readAdmissions();
  const removed = admissions.find((item) => item.regId === applicationId);
  writeStoredArray(ADMISSIONS_KEY, admissions.filter((item) => item.regId !== applicationId));
  if (removed?.feeSlipFileId) await removeLocalFile(removed.feeSlipFileId);
  return { success: true };
};

export const clearOnlineAdmissions = async () => {
  const admissions = readAdmissions();
  writeStoredArray(ADMISSIONS_KEY, []);
  await Promise.all(admissions.map((item) => item.feeSlipFileId
    ? removeLocalFile(item.feeSlipFileId)
    : Promise.resolve()));
  return { success: true };
};

export const fetchPublishedMeritLists = async () => {
  const rows = await fetchPublicMeritLists();
  return rows.map((row) => ({ ...row.data, id: row.id, title: row.title, program: row.program, file_path: row.file_path, created_at: row.created_at }));
};

export const savePublishedMeritList = async ({ program, programLevel, quota, round, publishedDate, admissions }) => {
  if (!program || !Array.isArray(admissions) || !admissions.length) {
    throw new Error('There are no applicants in this program and quota to publish.');
  }
  if (![1, 2, 3].includes(Number(round))) throw new Error('Choose a valid merit-list round.');
  if (!publishedDate) throw new Error('Choose the merit-list publication date.');
  const students = [...admissions]
    .sort((a, b) => Number(b.meritPct) - Number(a.meritPct) || a.fullName.localeCompare(b.fullName))
    .map((student, index) => ({
      rank: index + 1,
      applicationId: student.regId,
      rollNumber: student.rollNumber || '',
      studentName: student.fullName,
      fatherName: student.fatherName || '',
      marksObtained: Number(student.marksObtained),
      marksTotal: Number(student.marksTotal),
      meritPct: Number(student.meritPct),
      meritStatus: student.meritStatus || 'Pending',
      remarks: student.remarks || student.meritStatus || 'Pending'
    }));

  const document = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageWidth = document.internal.pageSize.getWidth();
  const pageHeight = document.internal.pageSize.getHeight();
  const left = 10;
  const right = pageWidth - left;
  const listRound = Number(round);
  const suffix = listRound === 1 ? 'st' : listRound === 2 ? 'nd' : 'rd';
  const title = `${program} - ${listRound}${suffix} Merit List`;

  const drawHeader = (pageNumber) => {
    document.setFillColor(8, 77, 60);
    document.rect(0, 0, pageWidth, 35, 'F');
    document.setTextColor(255, 255, 255);
    document.setFont('helvetica', 'bold');
    document.setFontSize(15);
    document.text('CAPTAIN ASHFAQ SHAHEED DEGREE COLLEGE, TANK', pageWidth / 2, 14, { align: 'center' });
    document.setFontSize(12);
    document.text(title, pageWidth / 2, 24, { align: 'center' });
    document.setFont('helvetica', 'normal');
    document.setFontSize(9);
    document.text(`Session ${MERIT_LIST_SESSION} | ${quota} | Published: ${publishedDate}`, pageWidth / 2, 31, { align: 'center' });
    document.setTextColor(30, 41, 59);
    document.setFont('helvetica', 'bold');
    document.setFontSize(8);
    document.text('Rank', left, 44);
    document.text('Application / Tracking ID', 24, 44);
    document.text('Student Name', 69, 44);
    document.text('Father Name', 122, 44);
    document.text('Total Marks', 177, 44);
    document.text('Obtained Marks', 204, 44);
    document.text('Percentage', 228, 44);
    document.text('Remarks / Status', 255, 44);
    document.setDrawColor(15, 118, 110);
    document.line(left, 47, right, 47);
    document.setFont('helvetica', 'normal');
    document.setFontSize(7);
    document.text(`Page ${pageNumber}`, right, pageHeight - 10, { align: 'right' });
  };

  drawHeader(1);
  let y = 54;
  students.forEach((student, index) => {
    if (y > pageHeight - 17) {
      document.addPage();
      drawHeader(document.getNumberOfPages());
      y = 54;
    }
    if (index % 2 === 0) {
      document.setFillColor(241, 245, 249);
      document.rect(left, y - 5, right - left, 8, 'F');
    }
    document.setTextColor(30, 41, 59);
    document.text(String(student.rank), left, y);
    document.text(document.splitTextToSize(student.applicationId, 42)[0], 24, y);
    document.text(document.splitTextToSize(student.studentName, 50)[0], 69, y);
    document.text(document.splitTextToSize(student.fatherName || '-', 50)[0], 122, y);
    document.text(String(student.marksTotal), 177, y);
    document.text(String(student.marksObtained), 204, y);
    document.text(`${student.meritPct.toFixed(2)}%`, 228, y);
    document.text(document.splitTextToSize(student.remarks, 34)[0], 255, y);
    y += 8;
  });

  const pdfBlob = document.output('blob');
  const filePath = `merit-${Date.now()}-${String(program).replace(/[^a-z0-9]+/gi, '-')}.pdf`;
  const upload = await supabase.storage.from('circulars').upload(filePath, pdfBlob, { contentType: 'application/pdf', upsert: true });
  if (upload.error) throw upload.error;
  const data = { session: MERIT_LIST_SESSION, program_level: programLevel, quota, round_number: listRound, published_date: publishedDate, student_rows: students, is_published: true };
  const { data: row, error } = await supabase.from('merit_lists').insert({ program, title, file_path: filePath, data }).select().single();
  if (error) { await supabase.storage.from('circulars').remove([filePath]); throw error; }
  await auditAdminAction('merit-list.published', { id: row.id, program, round: listRound });
  return { ...data, id: row.id, program, title, file_path: filePath, pdf_url: (await supabase.storage.from('circulars').createSignedUrl(filePath, 3600)).data?.signedUrl || '' };
  /* Legacy browser-only publishing retained below for migration reference. */
  const fileId = createId('merit-pdf');
  await storeLocalFile(fileId, pdfBlob, `${title}.pdf`, 'application/pdf');
  const lists = readPublishedLists();
  const previous = lists.find((list) =>
    list.session === MERIT_LIST_SESSION &&
    list.program === program &&
    list.quota === quota &&
    Number(list.round_number) === listRound
  );
  const publishedList = {
    id: previous?.id || createId('merit-list'),
    session: MERIT_LIST_SESSION,
    program_level: programLevel,
    program,
    quota,
    round_number: listRound,
    published_date: publishedDate,
    title,
    pdf_file_id: fileId,
    student_rows: students,
    is_published: true,
    created_at: new Date().toISOString()
  };

  try {
    writeStoredArray(PUBLISHED_LISTS_KEY, [publishedList, ...lists.filter((list) => list.id !== publishedList.id)]);
  } catch (error) {
    await removeLocalFile(fileId);
    throw error;
  }
  if (previous?.pdf_file_id) {
    try {
      await removeLocalFile(previous.pdf_file_id);
    } catch (error) {
      console.warn('Unable to remove the previous published merit-list PDF:', error);
    }
  }
  return {
    ...publishedList,
    pdf_url: await getLocalFileUrl(fileId)
  };
};

export const deletePublishedMeritList = async (listId) => {
  const { data: row, error: readError } = await supabase.from('merit_lists').select('file_path').eq('id', listId).single();
  if (readError) throw readError;
  const { error } = await supabase.from('merit_lists').delete().eq('id', listId);
  if (error) throw error;
  if (row.file_path) await supabase.storage.from('circulars').remove([row.file_path]);
  await auditAdminAction('merit-list.deleted', { id: listId });
  return { success: true };
  /* Legacy browser-only deletion retained below for migration reference. */
  const lists = readPublishedLists();
  const removed = lists.find((list) => list.id === listId);
  if (!removed) return { success: true };
  writeStoredArray(PUBLISHED_LISTS_KEY, lists.filter((list) => list.id !== listId));
  if (removed.pdf_file_id) await removeLocalFile(removed.pdf_file_id);
  return { success: true };
};

export const subscribePublishedMeritLists = (callback, onError) => {
  let active = true;
  const load = async () => {
    try {
      const lists = await fetchPublicMeritLists();
      if (active) callback(lists.map((row) => ({ ...row.data, id: row.id, title: row.title, program: row.program, file_path: row.file_path, created_at: row.created_at })));
    } catch (error) {
      if (active) onError?.(error);
    }
  };
  void load();
  const channel = supabase.channel(`merit-lists-${crypto.randomUUID()}`).on('postgres_changes', { event: '*', schema: 'public', table: 'merit_lists' }, load).subscribe();
  return () => { active = false; supabase.removeChannel(channel); };
};

export const subscribeAdminAdmissions = (onChanged) => {
  const channel = supabase.channel(`applications-${crypto.randomUUID()}`).on('postgres_changes', { event: '*', schema: 'public', table: 'applications' }, onChanged).subscribe();
  return () => supabase.removeChannel(channel);
};
