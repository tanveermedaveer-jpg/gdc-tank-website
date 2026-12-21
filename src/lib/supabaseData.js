import { supabase } from './supabase';

const throwIfError = ({ data, error }) => { if (error) throw error; return data; };
const levelFor = (value) => { const normalized = String(value).toLowerCase().replace(/[^a-z]/g, ''); return normalized.includes('bs') ? 'BS' : normalized.includes('ics') ? 'ICS' : normalized.startsWith('fa') ? 'FA' : 'F.Sc'; };
const toAdmission = (row) => ({ ...row.payload, id: row.id, regId: row.tracking_code, applicationId: row.tracking_code, fullName: row.applicant_name, studentName: row.applicant_name, email: row.email, program: row.program, programType: row.level === 'BS' ? 'BS' : 'Intermediate', status: row.status, submittedAt: row.created_at, appliedAt: row.created_at, meritStatus: row.status === 'approved' ? 'Selected' : row.status === 'rejected' ? 'Not Selected' : 'Pending' });

export const fetchApplications = async () => (throwIfError(await supabase.from('applications').select('*').order('created_at', { ascending: false }) || []) || []).map(toAdmission);
export const createApplication = async (payload) => {
  const trackingCode = payload.applicationId || payload.tracking_code || `CASDCT-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const databaseId = crypto.randomUUID();
  const name = String(payload.studentName || payload.applicant_name || '').trim();
  const email = String(payload.email || '').trim();
  const program = String(payload.program || payload.studyGroup || payload.programType || '').trim();
  const { error } = await supabase.from('applications').insert({ id: databaseId, applicant_name: name, email, program, level: levelFor(payload.programType || program), tracking_code: trackingCode, status: 'pending', payload });
  if (error) throw error;
  return { success: true, regId: trackingCode, applicationId: trackingCode, applicationDbId: databaseId };
};
export const submitPayment = async (payload, file) => {
  if (!file) throw new Error('A payment receipt file is required.');
  if (!['image/jpeg', 'image/png', 'application/pdf'].includes(file.type)) throw new Error('Receipt must be a JPEG, PNG, or PDF file.');
  if (file.size > 5 * 1024 * 1024) throw new Error('Receipt file must be 5 MB or smaller.');
  const trxId = String(payload.trxId || '').trim();
  if (!/^\d{11}$/.test(trxId)) throw new Error('Enter a valid 11-digit transaction ID.');
  const applicationId = payload.applicationDbId;
  if (!applicationId) throw new Error('Application reference is missing. Return to your submitted application and reopen payment.');
  const possibleDuplicate = await supabase.from('payments').select('id').eq('trx_id', trxId).limit(1);
  if (!possibleDuplicate.error && possibleDuplicate.data?.length) throw new Error('This transaction ID has already been submitted.');
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const path = `${applicationId}/${Date.now()}-${safeName}`;
  const uploaded = await supabase.storage.from('receipts').upload(path, file, { contentType: file.type, upsert: false });
  if (uploaded.error) throw uploaded.error;
  const { error } = await supabase.from('payments').insert({ application_id: applicationId, amount: Number(payload.amount), trx_id: trxId, receipt_path: path, remarks: payload.notes || null, status: 'pending' });
  if (error) { await supabase.storage.from('receipts').remove([path]); throw error; }
  return { success: true, receiptPath: path };
};

export const fetchPublicNotices = () => supabase.from('notices').select('*').eq('is_published', true).order('created_at', { ascending: false }).then(throwIfError);
export const fetchPublicFaculty = async () => {
  const rows = throwIfError(await supabase.from('faculty_members').select('*').eq('is_active', true).order('created_at', { ascending: true }));
  return Promise.all(rows.map(async (row) => ({ ...row, photo_url: row.photo_path ? (await supabase.storage.from('gallery').createSignedUrl(row.photo_path, 3600)).data?.signedUrl || '' : '' })));
};
export const fetchPublicGallery = async () => {
  const rows = throwIfError(await supabase.from('gallery_items').select('*').eq('status', 'approved').order('created_at', { ascending: false }));
  return Promise.all(rows.map(async (row) => ({ ...row, publicUrl: (await supabase.storage.from('gallery').createSignedUrl(row.media_path, 3600)).data?.signedUrl || '' })));
};
export const fetchPublicMeritLists = async (program) => {
  let query = supabase.from('merit_lists').select('*').order('created_at', { ascending: false });
  if (program && program !== 'All Programs') query = query.ilike('program', `%${program}%`);
  const rows = throwIfError(await query);
  return Promise.all(rows.map(async (row) => ({ ...row, pdf_url: row.file_path ? (await supabase.storage.from('circulars').createSignedUrl(row.file_path, 3600)).data?.signedUrl || '' : '' })));
};
export const auditAdminAction = async (action, details = {}) => {
  const { data: { user } } = await supabase.auth.getUser();
  const { error } = await supabase.from('audit_logs').insert({ actor_id: user?.id || null, action, details });
  if (error) console.warn('Could not record audit event:', error.message);
};
export const subscribeTable = (table, callback, filter = '*') => {
  const channel = supabase.channel(`public-${table}-${crypto.randomUUID()}`).on('postgres_changes', { event: '*', schema: 'public', table }, callback).subscribe();
  return () => supabase.removeChannel(channel);
};
