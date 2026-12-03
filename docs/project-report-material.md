# Report material (B.Tech final-year)

## Abstract
DonateLife is a MERN web platform that helps patients' families, hospitals and administrators locate consenting blood donors during emergencies, while protecting donor privacy and preventing misuse through moderation and verification.

## Modules
1. **Authentication & Authorization** – registration, JWT login, RBAC, reset password.
2. **Donor Management** – profile, availability, consent, verification.
3. **Blood Request Management** – lifecycle, moderation, emergency handling, expiry.
4. **Matching Engine** – filter by group/location/availability/verification/consent; Haversine distance sort.
5. **Contact & Response** – consent-gated contact exchange.
6. **Donation Records** – self-report + admin verification.
7. **Notifications** – in-app and email with preferences and de-duplication.
8. **Maps** – Leaflet + OSM with privacy-rounded coordinates.
9. **Admin & Analytics** – dashboards, moderation, complaints, hospitals.

## System architecture
Three-tier: React SPA → Express REST API → MongoDB Atlas, plus external services (SMTP, Cloudinary, OSM tiles, Nominatim). See `architecture.md` for diagrams and flows.

## Database design
See `database-design.md` (9 collections, relationships, indexes). Suggested diagrams to draw: ER diagram, use-case diagram (4 actors), sequence diagrams for *Submit request → approve → notify* and *Contact request → accept*.

## Security measures
bcrypt (cost 12) · JWT · RBAC + ownership checks · Zod validation · NoSQL-operator stripping · Helmet · rate limiting · CORS allow-list · upload type/size limits · hashed expiring reset tokens · privacy-minimised DTOs · no medical records stored.

## Test cases (sample)
| # | Case | Expected |
|---|------|----------|
| 1 | Register with duplicate email | 409 |
| 2 | Weak password | 400 with message |
| 3 | Donor calls `/admin/users` | 403 |
| 4 | Seeker approves own request | 400/403 |
| 5 | Request with past required date | 400 |
| 6 | Public `/donors` response | No phone/email/DOB |
| 7 | Contact accepted | Seeker sees donor contact |
| 8 | Donor responds to request | Notification to requester; donation NOT created |
| 9 | Suspended user login | 403 |
| 10 | 31+ login attempts / 15 min | 429 |

## Limitations & future work
No live blood-bank inventory integration, no SMS, no automated eligibility checks (deliberate), refresh tokens, multi-language UI (Tamil), mobile app.
