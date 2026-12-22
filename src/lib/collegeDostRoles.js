export const COLLEGE_DOST_ROLE_ACCESS = Object.freeze({
  public_visitor: {
    label: 'Public Visitor',
    implemented: true,
    access: 'Public pages and approved guide knowledge only.'
  },
  prospective_student: {
    label: 'Prospective Student',
    implemented: true,
    access: 'Same public read-only access; no private application or payment data.'
  },
  authenticated_student: {
    label: 'Authenticated Student',
    implemented: false,
    access: 'No student account, private submission, or personal status access is implemented.'
  },
  faculty: {
    label: 'Faculty',
    implemented: false,
    access: 'No authenticated faculty account or privileged faculty operation is implemented.'
  },
  content_editor: {
    label: 'Content Editor',
    implemented: true,
    canEditDrafts: true,
    canReviewDrafts: false
  },
  authorized_approver: {
    label: 'Authorized Approver',
    implemented: true,
    canEditDrafts: false,
    canReviewDrafts: true
  },
  principal_system_admin: {
    label: 'Principal / System Admin',
    implemented: true,
    canEditDrafts: true,
    canReviewDrafts: true
  }
});

export function getCollegeDostRoleLabel(role) {
  return COLLEGE_DOST_ROLE_ACCESS[role]?.label || role;
}
