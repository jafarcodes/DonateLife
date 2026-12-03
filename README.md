# DonateLife – Smart Blood Donation and Emergency Donor Network

MERN-stack web application (JavaScript) connecting blood donors, seekers, hospitals and administrators. B.Tech IT final-year project.

> **Medical disclaimer:** DonateLife only helps find and coordinate *potential* donors. It never decides medical eligibility or transfusion compatibility; that is for qualified healthcare professionals.

## Problem statement
Emergency blood searches rely on unverified message forwards and expose personal phone numbers. DonateLife offers a consent-based, privacy-aware, admin-moderated alternative.

## Objectives
Connect donors and seekers · protect donor privacy · moderate requests to avoid false urgency · record verified donations · give admins monitoring and analytics.

## Tech stack
- **Frontend:** React 18, Vite, Tailwind CSS 3, Motion, React Router, Axios, Lucide, Recharts, React Leaflet + OpenStreetMap
- **Backend:** Node.js, Express 4, JWT, bcryptjs, Zod, Helmet, express-rate-limit, Nodemailer, Multer
- **Database:** MongoDB Atlas + Mongoose · **Images:** Cloudinary
- **Deploy:** Vercel (client), Render (server), Atlas (db)

## Features
Tamil Nadu-wide coverage of all 38 districts · roles (donor, patient/seeker, doctor, hospital, admin) · doctor directory and doctor dashboard · demo login · JWT auth, forgot/reset password · donor profile, availability, consent, verification · donor directory with list/map · blood requests with admin moderation · emergency board with auto-expiry · smart matching (blood group, location, availability, verified, consent, distance) · consent-gated contact requests · donation records verified by admins · in-app/email notifications with preferences · admin dashboard with Recharts, search, filters, pagination, confirmations · complaints, hospitals, notification monitor.

## Folder structure
```
DonateLife/
├── client/   (Vite + React app: src/{components,pages,features,context,hooks,services,routes,utils})
├── server/   (Express API: src/{config,models,controllers,routes,middleware,services,validators,utils})
├── docs/     (requirements, architecture, database design, API docs, Postman collection, report material)
└── README.md
```

## Run locally in VS Code
Prerequisites: Node.js 18+ and a MongoDB Atlas cluster (free tier).

```bash
npm run install:all                    # install root, server and client packages
cp server/.env.example server/.env     # Windows: copy server\.env.example server\.env  (fill MONGODB_URI, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD)
cp client/.env.example client/.env
npm run seed                           # admin + demo login accounts + 760 demo donors + 760 demo doctors
npm run dev                            # API on :5000, client on :5173
```

### Seeding the 1,520 demo profiles
`npm run seed` is the only command you need. It:
- creates the real admin from `ADMIN_EMAIL` / `ADMIN_PASSWORD` (not a demo account),
- creates **20 demo donors and 20 demo doctors in each of the 38 Tamil Nadu districts** (760 + 760), 38 demo hospitals and 42 demo blood requests,
- creates the four demo login accounts,
- verifies the result and fails loudly unless every district has exactly 20 + 20.

It is **idempotent**: records are upserted by a stable key (`seedKey` / email), so running it again creates no duplicates. It never modifies or deletes real users. On re-seed, identity fields of demo records are refreshed, but state that admins or users changed (availability, verification, active/inactive) is preserved. The first run also removes the older sample data from earlier versions (`isSample` users and the 20 earlier demo doctors), since the district-wise set replaces them.
`npm run seed -- --admin-only` creates just the admin.

### Demo login (local development only)
The login page has a **Demo Login** box (one click, no typing). Demo accounts show a **Demo account** badge. You can also log in manually; the password for all of them is `Demo@12345`:

| Role | Email |
|---|---|
| Donor | `demo.donor@demo.donatelife.example` |
| Patient (blood requester) | `demo.patient@demo.donatelife.example` |
| Doctor | `demo.doctor@demo.donatelife.example` |
| Admin | `demo.admin@demo.donatelife.example` |

The other 1,518 demo profiles use invented names, `@demo.donatelife.example` emails, unusable random passwords, and phone numbers starting `00000` (never a real mobile number). Demo hospitals are named "Demo ...". All demo records have `isDemo: true` and show a "Demo profile" badge.

**Production protection:** when `NODE_ENV=production`, demo login is disabled (404), demo accounts cannot log in with passwords (403), and `npm run seed` refuses to add demo data. Setting `ALLOW_DEMO_IN_PRODUCTION=true` re-enables demo donor/patient/doctor accounts (for a college demo deployment), but the **demo admin never works in production**. Admins can also hide/show all demo profiles from **Dashboard → Demo data**.

### Tests
```bash
npm test                          # backend: 13 end-to-end API tests against your seeded database
npm test --prefix client          # frontend: 12 UI tests (needs the API running on :5000 with the seeded DB)
```
Tests create `e2e.*` users and remove them afterwards.

## Environment variables
**server/.env:** `PORT`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL` (comma-separated origins), `SMTP_*`, `MAIL_FROM`, `CLOUDINARY_*`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ALLOW_DEMO_IN_PRODUCTION` (default `false`).
**client/.env:** `VITE_API_URL` (e.g. `http://localhost:5000/api`).

## API & database
See `docs/api-documentation.md`, `docs/database-design.md`, and `docs/DonateLife.postman_collection.json`.

## Testing checklist
Register (all roles) · login/logout · protected routes & role denial (donor opening admin API → 403) · donor profile create/edit · donor search/filters/map · request submit → admin approve → appears publicly → expiry · status transitions (invalid ones rejected) · contact request accept/decline · donation record → admin verify · notifications + preferences · suspended user cannot log in · validation errors (400) · rate limiting (429) · responsive layouts (mobile/tablet/desktop).

## Deployment
**Backend (Render):** root `server`, build `npm install`, start `npm start`; set all server env vars; `CLIENT_URL` = your Vercel URL. Health check: `/health`.
**Frontend (Vercel):** root `client`, framework Vite, build `npm run build`, output `dist`; set `VITE_API_URL=https://<render-app>.onrender.com/api` (`vercel.json` handles SPA routing).
**Production security checklist:** strong 32+ char `JWT_SECRET` · no `.env` in Git · Atlas user with least privilege · CORS limited to your domain · HTTPS only · SMTP configured · demo data **not** seeded in production (unless deliberately enabled) · demo admin never enabled in production · change the admin password · review rate limits.

## Screenshots
Add screenshots here (home, find donors map, donor dashboard, admin dashboard).

## Known limitations / next steps
- There is no appointment-booking feature, so doctors cannot manage appointment requests. Doctors can manage their profile, availability and see active blood requests in their district.
- Emails are only printed to the console until SMTP is configured; Cloudinary photo upload and Nominatim geocoding need real credentials/network and were not exercised by the tests.
- Maps (Leaflet) and the visual layout were checked only through a successful production build, not in a real browser.
- Add refresh-token rotation, SMS alerts, and a Tamil-language UI as future work.
