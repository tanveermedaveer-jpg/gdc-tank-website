# Government Captain Ashfaq Shaheed Degree College, Tank

## Admissions and merit lists

Online admission applications, payment verification details, and published merit lists are stored in the browser. Application and published-list records use `localStorage`; receipt images and generated PDFs use IndexedDB. No external database, environment variables, migration, or backend service is required.

Each published merit list keeps a complete student-row snapshot in browser storage and has a dedicated `/merit-list/:id` detail page. The detail page and generated PDF show rank, tracking ID, student and father names, marks, percentage, and status. Directory cards and search filters link to these permanent local routes.

The browser-local admin login retains the project's existing default credentials:

- Username: `Shabir Ahmad`
- Password: `122011577`

This login is only a convenience barrier, not secure authentication. Browser storage and frontend credentials can be read or changed by anyone with access to the site. Browser-local data is not shared between visitors, devices, browser profiles, or Vercel deployments, and can be removed by clearing site data. Use this mode for local/demo workflows only; do not use it to process real confidential student information or as a shared production admissions system.

## Portal data limitations

Admissions, fee receipts, published merit lists, faculty, gallery files, circulars, homepage content, and institutional settings remain in browser-local storage. Different visitors cannot see submissions or published lists saved by another browser. Keep important records backed up outside the browser. Gallery images/videos are limited to 5 MB per file, receipts to 5 MB, and circular PDFs to 10 MB.

## Development

```powershell
npm install
npm run build
npm run lint
```
