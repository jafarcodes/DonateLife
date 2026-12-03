# Architecture

```
React (Vite, Tailwind, Motion)  --HTTPS/JSON-->  Express REST API  --Mongoose-->  MongoDB Atlas
        |  Leaflet + OSM tiles                      |  JWT, Zod, Helmet, rate limit
        |                                           |-- Nodemailer (SMTP)   |-- Cloudinary (photos)
        |                                           |-- Nominatim (city-level geocoding)
```

## Backend layers
`routes → middleware (auth, validate, rate limit) → controllers → services (matching, notification, email, geocode) → models`

- **Auth**: JWT bearer token (7 days). Token kept in `localStorage` by the SPA, which suits a cross-origin Vercel ↔ Render deployment. Trade-off: vulnerable to XSS if the frontend is compromised; mitigated with Helmet, no `dangerouslySetInnerHTML`, and short-lived tokens. An httpOnly-cookie variant needs same-site hosting or `SameSite=None; Secure` + CSRF protection.
- **RBAC**: `protect` + `authorize(...roles)` on every sensitive route; ownership checks inside controllers.
- **Privacy**: public DTOs (`toPublicDonor`, request `publicView`) omit phone/email/DOB; coordinates rounded to 2 decimals (~1 km).
- **Notifications**: `notify()` checks user preferences, stores in-app record, optionally emails, and uses a unique `(user, dedupeKey)` index to avoid repeats.

## Frontend structure
`pages/` (routes) · `features/` (role dashboards & panels) · `components/` (common UI, layout, cards, forms) · `context/` (auth, toast) · `services/api.js` (Axios + token interceptor) · `routes/ProtectedRoute.jsx`.

## Key flows
1. **Request lifecycle**: seeker submits → `Pending` → admin `Under Review`/`Active`/`Rejected` → on `Active`, opted-in verified donors in the same district and blood group are notified once → donors respond or are contacted → seeker marks `Fulfilled`/`Cancelled`. Past required date requests drop off public lists.
2. **Contact consent**: seeker → `ContactRequest(pending)` → donor accepts → contact details become visible to the seeker.
3. **Donation record**: donor records → `pending` → admin verifies → donor's `lastDonationDate` updated.
