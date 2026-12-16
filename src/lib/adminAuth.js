const DEFAULT_ADMIN_USERNAME = 'Shabir Ahmad';
const DEFAULT_ADMIN_PASSWORD = '122011577';
const ADMIN_AUTH_EVENT = 'casdct_admin_auth_updated';

const getConfiguredUsername = () => localStorage.getItem('admin_username') || DEFAULT_ADMIN_USERNAME;
const getConfiguredPassword = () => localStorage.getItem('admin_password') || DEFAULT_ADMIN_PASSWORD;

const isSignedIn = () => localStorage.getItem('casdct_is_logged_in') === 'true'
  || (localStorage.getItem('isLoggedIn') === 'true' && localStorage.getItem('userRole') === 'admin');

export const signInAdmin = async (username, password) => {
  if (username.trim() !== getConfiguredUsername() || password !== getConfiguredPassword()) {
    throw new Error('Incorrect admin username or password.');
  }
  localStorage.setItem('casdct_is_logged_in', 'true');
  localStorage.setItem('isLoggedIn', 'true');
  localStorage.setItem('userRole', 'admin');
  localStorage.setItem('adminUser', username.trim());
  localStorage.setItem('casdct_admin_name', username.trim());
  window.dispatchEvent(new Event(ADMIN_AUTH_EVENT));
  return { username: username.trim(), role: 'admin' };
};

export const getAdminSession = async () => (isSignedIn()
  ? { user: { username: localStorage.getItem('adminUser') || DEFAULT_ADMIN_USERNAME, role: 'admin' } }
  : null);

export const subscribeAuthState = (callback) => {
  const notify = () => callback(isSignedIn() ? {
    user: { username: localStorage.getItem('adminUser') || DEFAULT_ADMIN_USERNAME, role: 'admin' }
  } : null);
  window.addEventListener(ADMIN_AUTH_EVENT, notify);
  window.addEventListener('storage', notify);
  return () => {
    window.removeEventListener(ADMIN_AUTH_EVENT, notify);
    window.removeEventListener('storage', notify);
  };
};

export const signOutLocalAdmin = async () => {
  localStorage.removeItem('casdct_is_logged_in');
  localStorage.removeItem('adminUser');
  localStorage.removeItem('isLoggedIn');
  localStorage.removeItem('userRole');
  window.dispatchEvent(new Event(ADMIN_AUTH_EVENT));
};
