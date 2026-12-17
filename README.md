# Government Captain Ashfaq Shaheed Degree College, Tank

Official college portal (F.Sc & BS 4-Year Programs) featuring **College Dost AI** — a governed, multilingual (English, Urdu, Pashto) digital assistant and knowledge governance system.

## Admissions and merit lists

Online admission applications, payment verification details, and published merit lists are stored in the browser. Application and published-list records use `localStorage`; receipt images and generated PDFs use IndexedDB. No external database, environment variables, migration, or backend service is required.

Each published merit list keeps a complete student-row snapshot in browser storage and has a dedicated `/merit-list/:id` detail page. The detail page and generated PDF show rank, tracking ID, student and father names, marks, percentage, and status. Directory cards and search filters link to these permanent local routes.

The browser-local admin login retains the project's existing default credentials:

- Username: `Shabir Ahmad`
- Password: `122011577`

This login is only a convenience barrier, not secure authentication. Browser storage and frontend credentials can be read or changed by anyone with access to the site. Browser-local data is not shared between visitors, devices, browser profiles, or Vercel deployments, and can be removed by clearing site data. Use this mode for local/demo workflows only; do not use it to process real confidential student information or as a shared production admissions system.

## Portal data limitations

Admissions, fee receipts, published merit lists, faculty, gallery files, circulars, homepage content, and institutional settings remain in browser-local storage. Different visitors cannot see submissions or published lists saved by another browser. Keep important records backed up outside the browser. Gallery images/videos are limited to 5 MB per file, receipts to 5 MB, and circular PDFs to 10 MB. The `/apply` form does not accept public file uploads (documents are submitted physically at the Admission Board).

## Development

```powershell
npm install
npm run lint
npm test
npm run build
```

---

## College Dost AI Architecture (Stages 1–7)

| Layer | File(s) | Purpose |
| :--- | :--- | :--- |
| **Central Knowledge Model (Schema v5)** | `src/data/collegeKnowledge.js`, `src/data/defaultAnnouncements.js` | Stores `approvedKnowledge`, `pendingDrafts`, and `auditLog` with Schema v1–v4 → v5 migration. Zero fabricated fees, deadlines, or results. |
| **RBAC & Sensitive Data Guard** | `src/lib/collegeDostRbac.js` | Enforces 7-role permissions (Part 6), blocks/redacts API keys, tokens, passwords, CNICs, and private mobile numbers from logs and public AI calls. |
| **Agent 2 (Digital Guide)** | `src/lib/collegeDostGuide.js`, `src/components/CollegeDostWidget.jsx` | Public-pages-only floating chat widget (hidden on `/login` and `/admin*`). Supports EN/UR/PS, verified routes only, approved downloads only, and the 8-point file upload guide. |
| **Agent 1 (Governance & Audit)** | `src/lib/collegeDostGovernance.js`, `src/components/CollegeDostGovernancePanel.jsx` | Dedicated **AI Governance** tab in `AdminDashboard.jsx`. Detects stale dates, yearless announcement dates, missing sources/approvals, category gaps, placeholder `#` links, and contradictions. Enforces human-only approval. |
| **Google Sheets + Apps Script + Gemini** | `integrations/google-apps-script/Code.gs`, `src/lib/collegeDostAppsScript.js`, `.env.example` | Optional backend connector for `College_Dost_AI_Knowledge` (`Approved_KB`, `Pending_Drafts`, `Audit_Log`) and constrained Gemini candidate ID selection. Falls back cleanly to Safe Local Mode when `VITE_APPS_SCRIPT_URL` is unset. |

---

## RBAC Role Matrix & Security Boundaries (Part 6)

| Role | Key | Allowed Actions | Restricted Boundaries |
| :--- | :--- | :--- | :--- |
| **Public Visitor** | `public_visitor` | Read public portal pages, approved KB, approved downloads, and use Agent 2 guide | Cannot view drafts, audit logs, student records, or `/admin*` |
| **Prospective Student** | `prospective_student` | Public read + `/apply` & `/payment-gateway` workflows + 8-point upload guide | Cannot view other applicants' data, drafts, or audit logs |
| **Authenticated Student** | `authenticated_student` | Approved KB, circulars, merit status, and student resources | Cannot create/approve KB drafts or modify admin settings |
| **Faculty** | `faculty` | Read approved KB/resources and propose academic drafts for review | Cannot self-approve or publish directly to `approvedKnowledge` |
| **Content Editor** | `content_editor` | Run Agent 1 audit scans, author/edit EN/UR/PS drafts with sources, view audit log | **Separation of duties:** CANNOT approve, reject, or publish drafts live |
| **Authorized Approver** | `authorized_approver` | Approve/reject drafts (mandatory review note), archive records, view audit log | Cannot modify system integration secrets or RBAC config |
| **Principal / System Admin** | `principal_admin` | Full governance approval, audit oversight, Google Sheets sync, and portal admin | Must keep `GEMINI_API_KEY` & write tokens strictly server-side (Apps Script) |

### Security & Secret Hygiene Rules
- **Never** store `GEMINI_API_KEY`, `GOVERNANCE_SHARED_TOKEN`, or admin passwords in frontend source files, `.env` (`VITE_*` variables), browser `localStorage`, or `auditLog`.
- Agent 2 and `collegeDostAppsScript.js` automatically block queries containing API key patterns (`AIza...`, `Bearer ...`), passwords, CNICs, or personal mobile numbers before any external request is made.
- Optional Gemini integration only selects a matching `selectedId` from already-approved candidate titles/IDs; it never invents facts, fees, dates, or results.

---

## Google Apps Script & `.env` Deployment Checklist

1. **Create Google Sheet:**
   - Create a Google Spreadsheet named `College_Dost_AI_Knowledge`.
   - Create 3 tabs (or let `Code.gs` auto-create them on first sync): `Approved_KB`, `Pending_Drafts`, `Audit_Log`.
2. **Add Apps Script Backend:**
   - Open **Extensions → Apps Script** inside the spreadsheet.
   - Replace `Code.gs` with the contents of `integrations/google-apps-script/Code.gs`.
3. **Configure Server-Side Secrets (Script Properties):**
   - Go to **Project Settings → Script Properties** in Apps Script and add:
     - `GEMINI_API_KEY`: Your Google Gemini API key (optional; if omitted, Agent 2 runs deterministically without error).
     - `GOVERNANCE_SHARED_TOKEN`: A strong secret token required by `syncKnowledgeBundle` when an admin pushes updates to Google Sheets.
4. **Deploy Apps Script Web App:**
   - Click **Deploy → New deployment → Web app**.
   - Set **Execute as:** `Me` and **Who has access:** `Anyone` (read/candidate-select actions are safe and public-scoped; sheet writes require `GOVERNANCE_SHARED_TOKEN`).
   - Copy the generated `https://script.google.com/macros/s/.../exec` URL.
5. **Configure Frontend `.env`:**
   - Copy `.env.example` to `.env`:
     ```powershell
     Copy-Item .env.example .env
     ```
   - Set `VITE_APPS_SCRIPT_URL=<your-deployed-exec-url>`.
   - **Verify `.env` contains NO `GEMINI_API_KEY` or passwords** (`.env` is ignored by `.gitignore`).
6. **Post-Deployment Verification Checklist:**
   - [ ] Open the Apps Script Web App URL directly in a browser (`GET`): verify `{ "ok": true, "tabs": ["Approved_KB", "Pending_Drafts", "Audit_Log"] }`.
   - [ ] Test with `VITE_APPS_SCRIPT_URL` blank: verify College Dost AI operates cleanly in **Safe Local Mode**.
   - [ ] Test with `VITE_APPS_SCRIPT_URL` set: verify Agent 2 widget on `/`, `/home`, `/admission` displays **Sheets + Gemini Linked** and resolves queries in EN, UR, and PS.
   - [ ] Confirm College Dost AI floating widget appears on public pages (`/`, `/home`, `/admission`, `/merit-list`, `/academics/bs-programs`) and does **not** appear on `/login` or `/admin`.
   - [ ] Test the **8-Point Upload Guide** in Agent 2: verify exact limits (`5 MB` gallery/receipt, `10 MB` staff circular PDF, no public upload on `/apply`) and sensitive-input blocking.
   - [ ] Open `/admin` → **AI Governance (College Dost)** tab: run Agent 1 Audit Scan, verify Content Editor cannot approve drafts, approve a multilingual draft as Authorized Approver with a review note, and check sanitized `Audit_Log`.
   - [ ] Run local verification commands:
     ```powershell
     npm install
     npm run lint
     npm test
     npm run build
     ```

---

## Supervisor Demo & Viva Summary (Brief)

- **Problem Solved:** Students & visitors needed instant bilingual/trilingual guidance (EN/UR/PS) for F.Sc and BS programs without hallucinated fees, fake deadlines, dead links, or unverified uploads.
- **Dual-Agent Governance Architecture:**
  - **Agent 2 (Public Digital Guide):** Answers queries strictly from human-approved records, links only to verified routes in `App.jsx`, enforces safe 8-point file upload guidance, and blocks sensitive inputs.
  - **Agent 1 (Website Intelligence & Governance):** Audits notices, circulars, translations, and settings for yearless/expired dates, missing approvals, and contradictions; queues multilingual drafts for human sign-off and records a sanitized audit trail.
- **RBAC & Security:** Implements a 7-role RBAC policy with separation of duties (`Content Editor` ≠ `Authorized Approver`) and isolates `GEMINI_API_KEY` inside Google Apps Script Script Properties with graceful fallback to Safe Local Mode.
