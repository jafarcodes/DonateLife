# API documentation

Base URL: `http://localhost:5000/api`. Auth: `Authorization: Bearer <token>`. Success: `{ success: true, data, pagination? }`. Error: `{ success: false, message, details? }`. List endpoints accept `page` and `limit`.

## Auth
| Method | Path | Access | Notes |
|---|---|---|---|
| POST | /auth/register | public | body: name, email, phone, password, role (`donor`/`seeker`/`hospital`), donor{bloodGroup,city,district,state,...} when donor |
| POST | /auth/login | public | returns `{ token, user }` |
| POST | /auth/logout | public | stateless; client discards token |
| GET | /auth/me | auth | user + donor profile |
| POST | /auth/forgot-password | public | always 200; emails link (console in dev) |
| POST | /auth/reset-password | public | body: token, password |

## Users
GET/PUT `/users/profile` · POST `/users/photo` (multipart `photo`, JPG/PNG/WebP ≤ 2 MB, needs Cloudinary)

## Donors
GET `/donors` (public; filters `district`, `bloodGroup`, `city` (partial), `available`, `verified`, `q` name, `sort=newest|name|lastDonation`) · GET `/donors/:id` · GET/POST/PUT `/donors/profile` (donor) · PATCH `/donors/availability` · POST `/donors/verification-request`

## Requests
POST `/requests` (seeker/hospital/admin) · GET `/requests` (public active; `mine=true` for own; filters bloodGroup, city, district, urgency, emergency) · GET `/requests/:id` · PUT `/requests/:id` · PATCH `/requests/:id/status` · DELETE `/requests/:id` · POST `/requests/:id/respond` (donor)

## Matching & contact
GET `/matching/donors?bloodGroup=O+&city=&district=&lat=&lng=&radiusKm=` (auth) · POST `/contact-requests` · GET `/contact-requests` · PATCH `/contact-requests/:id` (donor: accepted/declined)

## Donations, notifications
POST `/donations` · GET `/donations/history` · GET `/notifications` · PATCH `/notifications/:id/read` · PATCH `/notifications/read-all`

## Districts, demo login
GET `/districts` (all 38 districts with live donor/doctor counts) · GET `/auth/demo-status` · POST `/auth/demo-login` body `{ role: donor|patient|doctor|admin }` (disabled in production).

## Doctors
GET `/doctors` (public; filters `district`, `specialty`, `q` name/hospital/town, `available=true`, `day=Mon..Sun`, `sort=name|experience|fee|newest`, `page`, `limit`) · GET `/doctors/filters` · GET `/doctors/:id` · doctor role: GET/PUT `/doctors/profile`, PATCH `/doctors/availability` · admin: GET `/admin/doctors`, PATCH `/admin/doctors/:id/verify|active`, POST/PUT/DELETE `/admin/doctors[/:id]`. Public responses never include email, phone or the linked user.

## Public
GET `/public/stats` · GET `/hospitals` · POST `/contact` · POST `/complaints` (auth)

## Admin (role: admin)
GET `/admin/dashboard|users|donors|doctors|districts|requests|donations|complaints|notifications|hospitals|demo` (donors, doctors and requests accept `district`; all accept `demo=true|false`) · PATCH `/admin/demo/active` · PATCH `/admin/users/:id/verify` · PATCH `/admin/users/:id/suspend` · PATCH `/admin/donations/:id/verify` · PATCH `/admin/complaints/:id` · POST/PUT/DELETE `/admin/hospitals[/:id]` · GET `/analytics/overview`

## Postman quick start
1. `POST /auth/login` → copy `data.token`.
2. Set collection variable `token`; add header `Authorization: Bearer {{token}}`.
3. Import `docs/DonateLife.postman_collection.json`.
