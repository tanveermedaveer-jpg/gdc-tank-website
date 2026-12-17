import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import {
  configureLocalAdmin,
  getAdminSession,
  isLocalAdminConfigured,
  signInAdmin,
  signOutLocalAdmin,
  subscribeAuthState
} from './adminAuth.js';

globalThis.crypto = webcrypto;
const storage = new Map();
globalThis.localStorage = {
  getItem: (key) => storage.get(key) || null,
  setItem: (key, value) => storage.set(key, value),
  removeItem: (key) => storage.delete(key)
};
const listeners = new Map();
globalThis.window = {
  dispatchEvent: (event) => {
    listeners.get(event.type)?.forEach((listener) => listener(event));
    return true;
  },
  addEventListener: (type, listener) => {
    const callbacks = listeners.get(type) || new Set();
    callbacks.add(listener);
    listeners.set(type, callbacks);
  },
  removeEventListener: (type, listener) => listeners.get(type)?.delete(listener)
};

test('local demo setup stores only a salted password hash and session flags do not authenticate', async () => {
  assert.equal(isLocalAdminConfigured(), false);
  await assert.rejects(configureLocalAdmin('Reviewer', 'short'), /at least 12 characters/);

  const passphrase = 'local-demo-passphrase-2026';
  await configureLocalAdmin('Reviewer', passphrase);
  assert.equal(isLocalAdminConfigured(), true);
  assert.equal([...storage.values()].some((value) => value === passphrase), false);
  assert.notEqual(storage.get('admin_password_hash'), passphrase);
  assert.notEqual(storage.get('admin_password_hash'), storage.get('admin_password_salt'));

  await signOutLocalAdmin();
  storage.set('casdct_is_logged_in', 'true');
  storage.set('isLoggedIn', 'true');
  storage.set('userRole', 'admin');
  assert.equal(await getAdminSession(), null);

  await assert.rejects(signInAdmin('Reviewer', 'incorrect-passphrase'), /Incorrect administrator/);
  await signInAdmin('Reviewer', passphrase);
  assert.deepEqual(await getAdminSession(), { user: { username: 'Reviewer', role: 'admin' } });
});

test('local auth subscriptions notify on sign-in and sign-out', async () => {
  const observed = [];
  const unsubscribe = subscribeAuthState((session) => observed.push(session?.user?.username || null));
  await signOutLocalAdmin();
  await signInAdmin('Reviewer', 'local-demo-passphrase-2026');
  await signOutLocalAdmin();
  unsubscribe();
  assert.deepEqual(observed, [null, 'Reviewer', null]);
});
