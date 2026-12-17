/**
 * Role-Based Access Control (RBAC) & Data Protection Policy for College Dost AI
 * Aligned with Part 6 of the College Dost AI Governance & Security Plan.
 */

export const ROLES = {
  PUBLIC_VISITOR: 'public_visitor',
  PROSPECTIVE_STUDENT: 'prospective_student',
  AUTHENTICATED_STUDENT: 'authenticated_student',
  FACULTY: 'faculty',
  CONTENT_EDITOR: 'content_editor',
  AUTHORIZED_APPROVER: 'authorized_approver',
  PRINCIPAL_ADMIN: 'principal_admin'
};

export const PERMISSIONS = {
  VIEW_APPROVED_KB: 'view_approved_kb',
  USE_AGENT_2_GUIDE: 'use_agent_2_guide',
  SUBMIT_PUBLIC_APPLICATION: 'submit_public_application',
  VIEW_STUDENT_RESOURCES: 'view_student_resources',
  RUN_GOVERNANCE_SCAN: 'run_governance_scan',
  CREATE_DRAFT: 'create_draft',
  EDIT_DRAFT: 'edit_draft',
  APPROVE_DRAFT: 'approve_draft',
  REJECT_DRAFT: 'reject_draft',
  ARCHIVE_APPROVED_KB: 'archive_approved_kb',
  VIEW_AUDIT_LOG: 'view_audit_log',
  SYNC_EXTERNAL_SHEET: 'sync_external_sheet',
  MANAGE_RBAC_SETTINGS: 'manage_rbac_settings'
};

export const ROLE_DEFINITIONS = [
  {
    role: ROLES.PUBLIC_VISITOR,
    label: 'Public Visitor',
    labelUr: 'عوامی وزیٹر',
    level: 1,
    boundary: 'Read-only access to public portal pages, approved KB, and Agent 2 guide. Cannot access drafts, audit logs, or admin routes.',
    permissions: [
      PERMISSIONS.VIEW_APPROVED_KB,
      PERMISSIONS.USE_AGENT_2_GUIDE
    ]
  },
  {
    role: ROLES.PROSPECTIVE_STUDENT,
    label: 'Prospective Student',
    labelUr: 'امیدوار طالب علم',
    level: 2,
    boundary: 'Public read + guided /apply and /payment-gateway workflows + 8-point upload guide. Cannot view other applicants or governance/audit records.',
    permissions: [
      PERMISSIONS.VIEW_APPROVED_KB,
      PERMISSIONS.USE_AGENT_2_GUIDE,
      PERMISSIONS.SUBMIT_PUBLIC_APPLICATION
    ]
  },
  {
    role: ROLES.AUTHENTICATED_STUDENT,
    label: 'Authenticated Student',
    labelUr: 'تصدیق شدہ طالب علم',
    level: 3,
    boundary: 'Accesses approved academic, examination, scholarship, and student resources. Cannot create/approve KB drafts or inspect admin audit logs.',
    permissions: [
      PERMISSIONS.VIEW_APPROVED_KB,
      PERMISSIONS.USE_AGENT_2_GUIDE,
      PERMISSIONS.VIEW_STUDENT_RESOURCES
    ]
  },
  {
    role: ROLES.FACULTY,
    label: 'Faculty',
    labelUr: 'فیکلٹی / استاد',
    level: 4,
    boundary: 'Can read approved KB, view student resources, and propose academic/circular drafts for review. Cannot self-approve or publish live.',
    permissions: [
      PERMISSIONS.VIEW_APPROVED_KB,
      PERMISSIONS.USE_AGENT_2_GUIDE,
      PERMISSIONS.VIEW_STUDENT_RESOURCES,
      PERMISSIONS.CREATE_DRAFT
    ]
  },
  {
    role: ROLES.CONTENT_EDITOR,
    label: 'Content Editor',
    labelUr: 'مواد ایڈیٹر',
    level: 5,
    boundary: 'Can run Agent 1 governance scans and author/edit multilingual drafts with sources. Separation of duties: CANNOT approve or publish to Approved KB.',
    permissions: [
      PERMISSIONS.VIEW_APPROVED_KB,
      PERMISSIONS.USE_AGENT_2_GUIDE,
      PERMISSIONS.VIEW_STUDENT_RESOURCES,
      PERMISSIONS.RUN_GOVERNANCE_SCAN,
      PERMISSIONS.CREATE_DRAFT,
      PERMISSIONS.EDIT_DRAFT,
      PERMISSIONS.VIEW_AUDIT_LOG
    ]
  },
  {
    role: ROLES.AUTHORIZED_APPROVER,
    label: 'Authorized Approver',
    labelUr: 'مجاز منظوری کنندہ',
    level: 6,
    boundary: 'Can review, approve, reject, and archive KB records and audit logs after human verification. Cannot alter system-level RBAC/integration secrets.',
    permissions: [
      PERMISSIONS.VIEW_APPROVED_KB,
      PERMISSIONS.USE_AGENT_2_GUIDE,
      PERMISSIONS.VIEW_STUDENT_RESOURCES,
      PERMISSIONS.RUN_GOVERNANCE_SCAN,
      PERMISSIONS.CREATE_DRAFT,
      PERMISSIONS.EDIT_DRAFT,
      PERMISSIONS.APPROVE_DRAFT,
      PERMISSIONS.REJECT_DRAFT,
      PERMISSIONS.ARCHIVE_APPROVED_KB,
      PERMISSIONS.VIEW_AUDIT_LOG
    ]
  },
  {
    role: ROLES.PRINCIPAL_ADMIN,
    label: 'Principal / System Admin',
    labelUr: 'پرنسپل / سسٹم ایڈمن',
    level: 7,
    boundary: 'Highest institutional authority: full governance approval, audit oversight, Apps Script sync orchestration, and portal administration.',
    permissions: Object.values(PERMISSIONS)
  }
];

const ROLE_PERMISSION_MAP = ROLE_DEFINITIONS.reduce((acc, def) => {
  acc[def.role] = new Set(def.permissions);
  return acc;
}, {});

export const isValidRole = (role) => Boolean(role && ROLE_PERMISSION_MAP[role]);

export const getRoleDefinition = (role) =>
  ROLE_DEFINITIONS.find((def) => def.role === role) || ROLE_DEFINITIONS[0];

export const hasPermission = (role, permission) => {
  if (!isValidRole(role)) return false;
  return ROLE_PERMISSION_MAP[role].has(permission);
};

export const assertPermission = (role, permission, actionLabel = permission) => {
  if (!hasPermission(role, permission)) {
    throw new Error(
      `RBAC_DENIED: Role "${role || 'unknown'}" is not authorized for "${actionLabel}".`
    );
  }
};

// Patterns that must NEVER appear in frontend logs, audit trails, drafts, or public AI calls.
const SENSITIVE_PATTERNS = [
  /AIza[0-9A-Za-z\-_]{20,}/g, // Google / Gemini API keys
  /sk-[0-9A-Za-z]{20,}/g, // Generic secret keys
  /ghp_[0-9A-Za-z]{20,}/g, // GitHub PAT
  /Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi,
  /(?:api[_-]?key|secret|token|password|passcode|pin)\s*[:=]\s*['"]?[^\s'",;]{4,}/gi,
  /\b\d{5}-\d{7}-\d\b/g, // Pakistani CNIC
  /\b(?:\+92|0)3\d{2}-?\d{7}\b/g // Personal mobile numbers when pasted in user queries
];

export const containsSensitivePattern = (input) => {
  if (typeof input !== 'string' || !input.trim()) return false;
  return SENSITIVE_PATTERNS.some((pattern) => {
    pattern.lastIndex = 0;
    return pattern.test(input);
  });
};

export const redactSensitiveText = (input) => {
  if (typeof input !== 'string') return '';
  let sanitized = input;
  for (const pattern of SENSITIVE_PATTERNS) {
    pattern.lastIndex = 0;
    sanitized = sanitized.replace(pattern, '[REDACTED]');
  }
  return sanitized;
};

/**
 * Strips governance/internal metadata before exposing approved knowledge to public Agent 2 surfaces.
 */
export const sanitizePublicKnowledgeRecord = (record) => {
  if (!record || record.status !== 'approved') return null;
  return {
    id: record.id,
    category: record.category,
    languages: record.languages,
    relatedRoutes: Array.isArray(record.relatedRoutes) ? record.relatedRoutes : [],
    downloads: Array.isArray(record.downloads)
      ? record.downloads.filter((d) => d && d.url && d.url !== '#')
      : [],
    effectiveDate: record.effectiveDate || null,
    expiryDate: record.expiryDate || null,
    sourceLabel: record.source?.label || 'Official College Portal',
    documentRef: record.source?.documentRef || ''
  };
};
