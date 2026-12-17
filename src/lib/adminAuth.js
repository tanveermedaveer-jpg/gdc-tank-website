const ADMIN_AUTH_EVENT = 'casdct_admin_auth_updated';
const ADMIN_USERNAME_KEY = 'admin_username';
const ADMIN_PASSWORD_HASH_KEY = 'admin_password_hash';
const ADMIN_PASSWORD_SALT_KEY = 'admin_password_salt';
const PASSWORD_ITERATIONS = 210000;
let activeLocalAdmin = null;

const getCrypto = () => {
  if (!globalThis.crypto?.subtle || !globalThis.crypto?.getRandomValues) {
    throw new Error('Secure browser cryptography is unavailable. Use HTTPS or localhost.');
  }
  return globalThis.crypto;
};

const toHex = (bytes) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

async function derivePasswordHash(password, salt) {
  const cryptoApi = getCrypto();
  const key = await cryptoApi.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await cryptoApi.subtle.deriveBits({
    name: 'PBKDF2',
    hash: 'SHA-256',
    salt,
    iterations: PASSWORD_ITERATIONS
  }, key, 256);
  return toHex(new Uint8Array(bits));
}

const decodeHex = (value) => {
  if (typeof value !== 'string' || !/^(?:[a-f0-9]{2})+$/i.test(value)) return null;
  return new Uint8Array(value.match(/.{2}/g).map((part) => parseInt(part, 16)));
};

const hasLocalAdminCredentials = () => Boolean(
  localStorage.getItem(ADMIN_USERNAME_KEY)
  && decodeHex(localStorage.getItem(ADMIN_PASSWORD_HASH_KEY))
  && decodeHex(localStorage.getItem(ADMIN_PASSWORD_SALT_KEY))
);

function clearLegacySessionFlags() {
  localStorage.removeItem('casdct_is_logged_in');
  localStorage.removeItem('isLoggedIn');
  localStorage.removeItem('userRole');
  localStorage.removeItem('admin_password');
}

function notifyAuthChanged() {
  window.dispatchEvent(new Event(ADMIN_AUTH_EVENT));
}

export const isLocalAdminConfigured = hasLocalAdminCredentials;

export const configureLocalAdmin = async (username, password) => {
  const normalizedUsername = typeof username === 'string' ? username.trim() : '';
  if (hasLocalAdminCredentials()) {
    throw new Error('A local demo administrator is already configured. Clear this browser profile to reset it.');
  }
  if (normalizedUsername.length < 3 || normalizedUsername.length > 80) {
    throw new Error('Enter an administrator name between 3 and 80 characters.');
  }
  if (typeof password !== 'string' || password.length < 12 || password.length > 256) {
    throw new Error('Choose a local demo passphrase with at least 12 characters.');
  }

  const cryptoApi = getCrypto();
  const salt = cryptoApi.getRandomValues(new Uint8Array(16));
  const passwordHash = await derivePasswordHash(password, salt);
  localStorage.setItem(ADMIN_USERNAME_KEY, normalizedUsername);
  localStorage.setItem(ADMIN_PASSWORD_SALT_KEY, toHex(salt));
  localStorage.setItem(ADMIN_PASSWORD_HASH_KEY, passwordHash);
  clearLegacySessionFlags();
  activeLocalAdmin = { username: normalizedUsername, role: 'admin' };
  localStorage.setItem('casdct_admin_name', normalizedUsername);
  notifyAuthChanged();
  return { username: normalizedUsername, role: 'admin' };
};

export const signInAdmin = async (username, password) => {
  if (!hasLocalAdminCredentials()) {
    throw new Error('Set up a local demo administrator before signing in.');
  }
  const storedUsername = localStorage.getItem(ADMIN_USERNAME_KEY);
  const salt = decodeHex(localStorage.getItem(ADMIN_PASSWORD_SALT_KEY));
  const expectedHash = localStorage.getItem(ADMIN_PASSWORD_HASH_KEY);
  if (typeof username !== 'string' || username.trim() !== storedUsername
    || typeof password !== 'string' || !salt || !expectedHash) {
    throw new Error('Incorrect administrator name or passphrase.');
  }

  const actualHash = await derivePasswordHash(password, salt);
  if (actualHash !== expectedHash) {
    throw new Error('Incorrect administrator name or passphrase.');
  }

  activeLocalAdmin = { username: storedUsername, role: 'admin' };
  clearLegacySessionFlags();
  localStorage.setItem('casdct_admin_name', storedUsername);
  notifyAuthChanged();
  return activeLocalAdmin;
};

export const getAdminSession = async () => (activeLocalAdmin
  ? { user: { ...activeLocalAdmin } }
  : null);

export const subscribeAuthState = (callback) => {
  const notify = () => callback(activeLocalAdmin ? { user: { ...activeLocalAdmin } } : null);
  window.addEventListener(ADMIN_AUTH_EVENT, notify);
  window.addEventListener('storage', notify);
  return () => {
    window.removeEventListener(ADMIN_AUTH_EVENT, notify);
    window.removeEventListener('storage', notify);
  };
};

export const signOutLocalAdmin = async () => {
  activeLocalAdmin = null;
  clearLegacySessionFlags();
  localStorage.removeItem('adminUser');
  localStorage.removeItem('casdct_admin_name');
  notifyAuthChanged();
};
