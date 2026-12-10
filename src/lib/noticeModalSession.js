const NOTICE_DISMISSED_KEY = 'noticeDismissed';

export function markNoticeDismissed() {
  try {
    sessionStorage.setItem(NOTICE_DISMISSED_KEY, 'true');
  } catch (error) {
    console.error('Unable to save notice dismissal for this session:', error);
  }
}

export function isNoticeDismissed() {
  try {
    return sessionStorage.getItem(NOTICE_DISMISSED_KEY) === 'true';
  } catch (error) {
    console.error('Unable to read notice dismissal for this session:', error);
    return false;
  }
}
