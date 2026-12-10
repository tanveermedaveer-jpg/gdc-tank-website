const SKIP_HOME_NOTICE_KEY = 'casdct_skip_home_notice_once';

export function markHomepageNoticeSkip() {
  try {
    sessionStorage.setItem(SKIP_HOME_NOTICE_KEY, 'true');
  } catch (error) {
    console.error('Unable to prepare homepage notice suppression:', error);
  }
}

export function shouldSkipHomepageNotice() {
  try {
    return sessionStorage.getItem(SKIP_HOME_NOTICE_KEY) === 'true';
  } catch (error) {
    console.error('Unable to read homepage notice suppression:', error);
    return false;
  }
}

export function clearHomepageNoticeSkip() {
  try {
    sessionStorage.removeItem(SKIP_HOME_NOTICE_KEY);
  } catch (error) {
    console.error('Unable to clear homepage notice suppression:', error);
  }
}
