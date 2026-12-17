import test from 'node:test';
import assert from 'node:assert/strict';
import { COLLEGE_DOST_ROLE_ACCESS, getCollegeDostRoleLabel } from './collegeDostRoles.js';

test('public and planned user roles do not receive remote governance permissions', () => {
  for (const role of ['public_visitor', 'prospective_student', 'authenticated_student', 'faculty']) {
    assert.equal(COLLEGE_DOST_ROLE_ACCESS[role].canEditDrafts, undefined);
    assert.equal(COLLEGE_DOST_ROLE_ACCESS[role].canReviewDrafts, undefined);
  }
  assert.equal(COLLEGE_DOST_ROLE_ACCESS.authenticated_student.implemented, false);
  assert.equal(COLLEGE_DOST_ROLE_ACCESS.faculty.implemented, false);
});

test('editor and approver permissions are separate; system admin has both', () => {
  assert.deepEqual(COLLEGE_DOST_ROLE_ACCESS.content_editor, {
    label: 'Content Editor',
    implemented: true,
    canEditDrafts: true,
    canReviewDrafts: false
  });
  assert.deepEqual(COLLEGE_DOST_ROLE_ACCESS.authorized_approver, {
    label: 'Authorized Approver',
    implemented: true,
    canEditDrafts: false,
    canReviewDrafts: true
  });
  assert.equal(COLLEGE_DOST_ROLE_ACCESS.principal_system_admin.canEditDrafts, true);
  assert.equal(COLLEGE_DOST_ROLE_ACCESS.principal_system_admin.canReviewDrafts, true);
  assert.equal(getCollegeDostRoleLabel('authorized_approver'), 'Authorized Approver');
});
