import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getAdminSession,
  isLocalAdminConfigured,
  signInAdmin,
  signOutLocalAdmin,
  subscribeAuthState
} from './adminAuth.js';

test('admin auth exposes the Supabase session API without local demo credentials', () => {
  assert.equal(isLocalAdminConfigured(), false);
  assert.equal(typeof getAdminSession, 'function');
  assert.equal(typeof signInAdmin, 'function');
  assert.equal(typeof signOutLocalAdmin, 'function');
  assert.equal(typeof subscribeAuthState, 'function');
});
