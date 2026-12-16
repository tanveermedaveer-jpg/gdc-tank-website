import { jsPDF } from 'jspdf';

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

  const applications = readAdmissions();
  const applicationId = payload.applicationId || createId(`CASDCT-${new Date().getFullYear()}`);
  if (applications.some((item) => item.regId === applicationId)) {
    throw new Error('This application was already submitted. Refresh the page and contact the admission helpdesk if needed.');
  }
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
  writeStoredArray(ADMISSIONS_KEY, [application, ...applications]);
  return { success: true, regId: applicationId };
};

export const submitAdmissionPayment = async (payload, receiptFile) => {
  if (!receiptFile) throw new Error('A payment receipt file is required.');
  if (receiptFile.size > MAX_RECEIPT_SIZE_BYTES) throw new Error('Receipt file must be 5 MB or smaller.');
  if (!['image/jpeg', 'image/png', 'application/pdf'].includes(receiptFile.type)) {
    throw new Error('Receipt must be a JPEG, PNG, or PDF file.');
  }
  const trxId = String(payload.trxId || '').trim();
  if (!/^\d{8,11}$/.test(trxId)) throw new Error('Enter a valid transaction ID before submitting payment details.');
  const amount = Number(payload.amount);
  if (!Number.isFinite(amount) || amount <= 0) throw new Error('Payment amount must be greater than zero.');

  const admissions = readAdmissions();
  const index = admissions.findIndex((item) => item.regId === payload.studentId);
  if (index < 0) throw new Error('The application could not be found in this browser. Reopen the application before submitting payment.');
  const receiptId = createId('admission-receipt');
  await storeLocalFile(receiptId, receiptFile, receiptFile.name, receiptFile.type);
  const previousReceiptId = admissions[index].feeSlipFileId;
  admissions[index] = normalizeAdmission({
    ...admissions[index],
    trxId,
    paymentMethod: payload.paymentMethod || 'EasyPaisa',
    feeAmount: amount,
    feeSlipFileId: receiptId,
    feeSlipUrl: '',
    feeSlipName: receiptFile.name,
    notes: payload.notes || '',
    isPaid: true,
    feeVerified: false,
    paymentStatus: 'Pending',
    paymentSubmittedAt: new Date().toISOString()
  });
  try {
    writeStoredArray(ADMISSIONS_KEY, admissions);
  } catch (error) {
    await removeLocalFile(receiptId);
    throw error;
  }
  if (previousReceiptId) {
    try {
      await removeLocalFile(previousReceiptId);
    } catch (error) {
      console.warn('Unable to remove the previous admission receipt:', error);
    }
  }
  return { success: true };
};

export const fetchAdminAdmissions = async () => {
  const admissions = readAdmissions().sort((a, b) => String(b.submittedAt || '').localeCompare(String(a.submittedAt || '')));
  return Promise.all(admissions.map(async (admission) => ({
    ...admission,
    feeSlipUrl: admission.feeSlipFileId
      ? await getLocalFileUrl(admission.feeSlipFileId)
      : admission.feeSlipUrl || ''
  })));
};

export const updateOnlineAdmission = async (applicationId, changes) => {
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
  const lists = readPublishedLists().filter((list) => list.is_published !== false);
  const hydrated = await Promise.all(lists.map(async (list) => ({
    ...list,
    pdf_url: list.pdf_file_id ? await getLocalFileUrl(list.pdf_file_id) : list.pdf_url || ''
  })));
  return hydrated.sort((a, b) =>
    String(b.published_date || '').localeCompare(String(a.published_date || '')) ||
    String(b.created_at || '').localeCompare(String(a.created_at || ''))
  );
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
      const lists = await fetchPublishedMeritLists();
      if (active) callback(lists);
    } catch (error) {
      if (active) onError?.(error);
    }
  };
  void load();
  const unsubscribe = subscribeToStorageKeys([PUBLISHED_LISTS_KEY], load);
  return () => {
    active = false;
    unsubscribe();
  };
};

export const subscribeAdminAdmissions = (onChanged) =>
  subscribeToStorageKeys([ADMISSIONS_KEY], onChanged);
