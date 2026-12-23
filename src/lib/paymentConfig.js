export const DEFAULT_PAYMENT_GATEWAY_SETTINGS = Object.freeze({
  easypaisaTitle: 'GDC Tank Admission Fund',
  easypaisaNumber: '0345-9876543',
  interFee: 300,
  bsFee: 500,
  instructions: 'Transfer the exact application processing fee to the official EasyPaisa account. Submit the 11-digit TRX ID and receipt for admin verification.'
});

export const MAX_RECEIPT_SIZE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_RECEIPT_TYPES = Object.freeze(['image/jpeg', 'image/png', 'application/pdf']);

export const normalizeTrxId = (value) => String(value ?? '').trim().replace(/\D/g, '');
export const isValidTrxId = (value) => /^\d{11}$/.test(normalizeTrxId(value));

export function validateReceiptFile(file) {
  if (!file) throw new Error('A payment receipt file is required.');
  if (!ALLOWED_RECEIPT_TYPES.includes(file.type)) {
    throw new Error('Receipt must be a JPEG, PNG, or PDF file.');
  }
  if (file.size <= 0 || file.size > MAX_RECEIPT_SIZE_BYTES) {
    throw new Error('Receipt file must be greater than 0 bytes and 5 MB or smaller.');
  }
  return { valid: true };
}

export function isDuplicateTrxError(error) {
  return error?.code === '23505' || /payments_trx_id|trx_id.*(unique|duplicate)|duplicate.*trx/i.test(error?.message || '');
}
