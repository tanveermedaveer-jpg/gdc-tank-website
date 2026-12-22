# Government Captain Ashfaq Shaheed Degree College, Tank

## Admissions and merit lists

Online admission applications, payment verification details, and published merit lists are stored in the browser. Application and published-list records use `localStorage`; receipt images and generated PDFs use IndexedDB. No external database, environment variables, migration, or backend service is required.

Each published merit list keeps a complete student-row snapshot in browser storage and has a dedicated `/merit-list/:id` detail page. The detail page and generated PDF show rank, tracking ID, student and father names, marks, percentage, and status. Directory cards and search filters link to these permanent local routes.

There are no shipped admin credentials. On the first local demo login, configure a name and a 12-character-or-longer passphrase; only a salted PBKDF2 hash is stored in this browser profile, and the login session exists in memory until refresh or sign-out. This remains a convenience barrier, not secure authentication: anyone controlling the browser can alter client code or local data, and clearing site data resets the login and deletes local records. Use this mode only for local/demo workflows, never for confidential student records or shared production administration.

## Portal data limitations

Admissions, fee receipts, published merit lists, faculty, gallery files, circulars, homepage content, and institutional settings remain in browser-local storage. Different visitors cannot see submissions or published lists saved by another browser. Keep important records backed up outside the browser. Gallery images/videos are limited to 5 MB per file, receipts to 5 MB, and circular PDFs to 10 MB.

## College Dost AI foundation

The public site includes a client-side College Dost AI guide with English, Urdu, and Pashto UI, page shortcuts, a knowledge-only answer lookup, approved-download lookup, and an eight-step file-upload checklist. `src/lib/collegeKnowledge.js` defines the versioned knowledge contract and source-linked records of current upload-form behavior. These describe code-level format/size limits, not broader college policies; no document download links are currently approved. The guide does not submit or inspect files, check application/payment records, or persist chat messages.

The guide does not invent fees, dates, file limits, document links, or outcomes: when a source-backed, current, approved entry is unavailable in the selected language, it says so and offers relevant pages or the college contact page. The upload checklist does not claim that files are restricted to authorized staff; users are told to confirm the approved channel before sharing sensitive material. Future knowledge changes should use human approval before entries are added to the approved collection. Audit events should record who acted, what record and fields changed, and when, without copying sensitive user submissions.

College Dost also provides route-based guidance for faculty, examinations/results, FSc/BS programs, the central library, scholarships/careers, and institutional information in English, Urdu, and Pashto. It links to existing pages such as `/faculty`, `/examination`, `/merit-list`, `/facilities`, `/all-announcements`, `/academics`, and `/about/vision`; it does not invent a digital-library or QEC route. These routes are navigation only: fees, current eligibility, scholarship dates, direct result-portal URLs, individual results, and QEC reports are not stated unless a current approved knowledge record supports them. The merit-list page is identified as admissions information, not an examination result.

## College Dost AI Governance

The admin dashboard's **AI Governance** section runs a local, rule-based review of approved knowledge, existing public-route coverage, allow-listed homepage notice fields, and only the static fallback announcements' title/date metadata. It flags missing category records or approved download links, missing approval/source metadata, stale, ambiguous, or invalid dates, expired entries, incomplete notice fields, and possible conflicts. Yearless announcement dates are marked ambiguous; the review never infers a year. Findings are recommendations only: the reviewer must verify every fact and provide complete English, Urdu, and Pashto text plus an authoritative source before approval. The review does not generate fees, deadlines, policies, examination results, or replacement values.

Drafts, approved knowledge additions, and metadata-only audit events are stored in this browser profile's versioned `localStorage` store (`src/lib/collegeDostGovernance.js`). Approving a draft adds it to the knowledge read by College Dost AI; it does not edit or publish any site page. Passwords, API keys, personal contact data, individual exam-result data, numeric marks/grades, and identified roll numbers are excluded or rejected, and audit records do not copy draft content. Local demo approvals are not authenticated, independent, or tamper-resistant; the UI and client-side checks are not a security boundary.

The version 5 knowledge store reads existing version 4 browser data without deleting it; subsequent governance writes use the version 5 key. Public-page review uses a fixed route manifest and does not inspect faculty profiles, admissions/payments, dynamic announcement descriptions, uploaded files, or individual examination results. The guide cannot access individual results and provides no unapproved third-party result links. A missing QEC/report record is reported without fabricating a page or report.

This is a local demonstration workflow, not secure or shared governance: its local sign-in and browser storage are client-side and can be changed by someone with browser access. Do not enter real confidential data or treat the audit as tamper-proof. A production deployment needs server-enforced authentication, authorization, durable shared storage, and server-side audit controls before it can be used for institutional approvals.

## Optional Google Sheets backend

The site remains in its existing browser-local mode unless `VITE_APPS_SCRIPT_URL` is configured. The optional Apps Script service is in `integrations/google-apps-script/Code.gs`; it stores shared knowledge in a spreadsheet named `College_Dost_AI_Knowledge`, using the `Approved_KB`, `Pending_Drafts`, and `Audit_Log` tabs. Each tab is created when first accessed. Existing tabs must use these exact, case-sensitive header rows:

```text
Approved_KB: id, category, title, keywords_json, content_en, content_ur, content_ps, audiences_json, routes_json, links_json, sources_json, upload_guidance_json, validity_json, approval_json, status, updated_at
Pending_Drafts: id, proposed_entry_json, created_by, created_at, change_reason, sources_json, finding_id, status, review_json
Audit_Log: id, actor_type, actor_id, actor_role, initiated_by_json, action, approval_status, entity_type, entity_id, occurred_at, changed_fields_json, sources_json, summary
```

### Setup / سیٹ اپ

1. Open the target Google Sheet, then choose **Extensions > Apps Script**. Replace the editor contents with `integrations/google-apps-script/Code.gs` and save.
2. In **Project Settings > Script Properties**, add:
   - `SPREADSHEET_ID`: the ID between `/d/` and `/edit` in the spreadsheet URL.
   - `RBAC_USERS_JSON`: a JSON array of enabled governance identities. Each entry has a unique, non-personal `userId`, a role, and the lowercase SHA-256 hash of that person's unique high-entropy token. Do not reuse tokens or use an email address as `userId`.
   - `GEMINI_API_KEY` (optional): add only if enabling Gemini candidate selection. Never paste this key into the website or a spreadsheet cell.
3. Choose **Deploy > New deployment > Web app**. Execute as the spreadsheet owner. Public guide access requires a deployment accessible to site visitors (often **Anyone**); this exposes only approved public knowledge. Governance writes still require `ADMIN_API_TOKEN`. Review your Google account's access options and share the admin token only with trusted approvers.
4. Deploy, authorize the requested Google permissions, and copy the Web app URL ending in `/exec`. Put it in the project-root `.env` file:

   ```dotenv
   VITE_APPS_SCRIPT_URL=https://script.google.com/macros/s/DEPLOYMENT_ID/exec
   ```

   Start/restart the Vite server or rebuild after changing the environment variable. `.env.example` contains an intentionally blank value; do not commit real secrets.

The first guide request initializes `Approved_KB`; the first successful remote Governance request initializes all three tabs. Only rows with `status` exactly `Approved`, a human approval record, current validity, and a checked source can answer guide questions. Draft approval adds a row to the knowledge sheet, but does not publish or edit a college webpage. Approval, rejection, and draft changes create metadata-only audit records with the configured pseudonymous user ID and role.

Gemini is optional and is used only to select an ID among multiple matching, approved candidates. It receives a non-sensitive eligible English/ASCII question and candidate IDs/categories/titles/keywords, not the approved answer text; faculty candidates and detected sensitive queries are excluded. Its output is accepted only if it exactly matches a supplied candidate ID. The final answer, links, and sources are read from the approved sheet row. The Apps Script code does not write chat questions or secrets to the audit sheet, and does not include API keys or the admin token in the Gemini request body; Google service infrastructure may have its own processing and retention policies. Never send passwords, API keys, personal identifiers, individual exam results, or confidential material.

Apps Script Web Apps may have browser redirect/CORS limitations depending on deployment and account settings. If a guide request cannot reach the service, the widget explicitly falls back to the existing local guide; remote Governance actions show an error and do not silently write to local storage. Verify the deployment URL and browser network access before relying on remote mode. The local browser login is not an identity provider, and remote tokens are bearer credentials visible to the authorized browser while in use. For high-assurance production use, replace token authentication with institutional identity/OAuth, server-side role assignment, and monitored key rotation.

## Role-based access and limits

The public guide is read-only and uses approved public knowledge only. Governance RBAC is enforced in Apps Script for every remote action; hiding a button in React is only a usability aid. A unique token hash maps to one pseudonymous `userId` and role. An approver cannot approve or reject a draft that they created or last edited. The local browser-only dashboard remains a demo and does not provide equivalent security.

| Role | Current access |
|---|---|
| Public Visitor | Read public pages and the approved, non-sensitive College Dost guide. |
| Prospective Student | Same public read-only access; no private application or payment data. |
| Authenticated Student | Individual account, own-submission, and private status access are not implemented. Do not use the local browser as student authentication. |
| Faculty | Public guide access; authenticated faculty records or privileged uploads are not implemented. |
| Content Editor | Read remote governance data; create and edit pending knowledge drafts. Cannot approve or reject. |
| Authorized Approver | Read remote governance data; approve/reject drafts. Cannot create or edit drafts and cannot review their own draft. |
| Principal / System Admin | Full remote governance permissions; self-review is still blocked. This does not grant secure access to the browser-local admissions dashboard. |

Use separate, individually issued tokens for editors and approvers, and map each to a stable non-personal ID. The `RBAC_USERS_JSON` property stores token hashes, not plaintext tokens. Generate the 64-character hash locally on Windows without placing the secret in shell history:

```powershell
$secure = Read-Host "Paste the generated token" -AsSecureString
$pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try {
  $token = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
  $sha = [Security.Cryptography.SHA256]::Create()
  ([BitConverter]::ToString($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($token)))).Replace('-', '').ToLowerInvariant()
} finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
}
```

Add entries in Apps Script Script Properties, for example:

```json
[
  {"userId":"editor-01","role":"content_editor","tokenHash":"<64-character-sha256-hex>","enabled":true},
  {"userId":"approver-01","role":"authorized_approver","tokenHash":"<64-character-sha256-hex>","enabled":true},
  {"userId":"system-admin-01","role":"principal_system_admin","tokenHash":"<64-character-sha256-hex>","enabled":true}
]
```

Set `RBAC_USERS_JSON` to this JSON value and remove the legacy `ADMIN_API_TOKEN` property. A user token is sent only to Apps Script governance requests and stays in the page's memory; never paste it into source, `.env`, Gemini settings, or a public issue. Disable a user by setting `enabled` to `false`, then issue a new token if rotation is required. Token RBAC is still bearer-token authentication, not institutional SSO or proof of a named person's identity; the configured `userId` is the audit identity.

## Deployment verification checklist

- [ ] Confirm Script Properties contain `SPREADSHEET_ID`, valid `RBAC_USERS_JSON`, and optionally `GEMINI_API_KEY`; no real key/token is in `.env`, source, logs, or sheet data.
- [ ] Redeploy the Apps Script Web App and verify `WEB_APP_URL?action=health` returns the service health JSON.
- [ ] Set `VITE_APPS_SCRIPT_URL` locally, restart Vite, and confirm the widget obtains answers only from current, approved knowledge; a missing/invalid backend should show the documented local fallback.
- [ ] Confirm first remote governance access creates all three tabs with the exact headers above; create a draft and verify it is not publicly answered before approval.
- [ ] Connect with a Content Editor token: read/create/edit should work; approve/reject should fail server-side. Connect with an Authorized Approver token: review should work, editing should fail, and approving/rejecting a draft created/edited under the same `userId` should fail.
- [ ] Verify a different approver can approve a complete, sourced draft, and that role, pseudonymous actor ID, action, state, time, and source appear in the audit log without draft content or token material.
- [ ] Test an unknown, disabled, short, or incorrect token; verify remote write/read actions are denied. Verify the local demo login alone does not grant Sheets access.
- [ ] If Gemini is enabled, test a normal English query with multiple approved candidates and a sensitive query; confirm the key remains only in Script Properties and Gemini can return only an eligible candidate ID. With no key, verify deterministic approved-record lookup still works.
- [ ] Test browser CORS/redirect behavior on the actual deployment and deployed origin. Confirm remote admin failures are visible and do not silently fall back to local writes.
- [ ] Inspect the production build and deployment settings; rotate test credentials, restrict the Google Sheet and Apps Script editor, and do not enter real student or confidential data in this demo.

## Demo / viva summary

**College Dost AI** has two cooperating agents. **Agent 1**, the College Website Intelligence and Governance Agent, checks allowed public metadata and knowledge for missing, stale, conflicting, or unverified information. It prepares a blank/reviewable draft; it cannot publish a website change or invent a fee, date, policy, or result. A human must provide verified content and sources. **Agent 2**, the College Digital Guide and User Assistance Agent, answers in English, Urdu, or Pashto from approved records, links to existing pages, and explains safe download/upload steps. It does not claim an application, complaint, or payment was submitted without system confirmation.

The knowledge lifecycle is **Approved_KB → Pending_Drafts → human review → Approved_KB**, with metadata-only actions in **Audit_Log**. Public guide calls cannot read drafts or individual student records. The optional no-cost-oriented Google architecture uses Apps Script as the policy-enforcing web API, Google Sheets as shared storage, and optional Gemini only to select among approved record IDs. The Gemini key stays in Apps Script Script Properties; the frontend receives only the Apps Script URL. Google quotas, account requirements, and Gemini free-tier availability can change, so this is a demo architecture, not a guarantee of permanent free production service.

## Development

```powershell
npm install
npm run build
npm run lint
npm test
```
