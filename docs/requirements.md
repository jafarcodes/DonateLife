# Requirements

## Problem statement
Finding blood donors during an emergency relies on social-media forwards and phone chains: slow, unverified and privacy-invasive. DonateLife provides a structured, consent-based network linking donors, blood seekers, hospitals and administrators.

## Functional requirements
| ID | Requirement |
|----|-------------|
| FR1 | Register/login for roles: donor, seeker, hospital, admin; JWT auth; password reset by email |
| FR2 | Donors manage profile, availability, consent, contact visibility and verification request |
| FR3 | Public donor directory (consenting donors only) with blood-group/location filters, list + map |
| FR4 | Seekers/hospitals submit, edit, cancel, fulfil and delete blood requests; track status |
| FR5 | Admin review of requests (Pending → Under Review → Active/Rejected); hospitals approved by admin publish directly |
| FR6 | Matching service: exact blood group + location + availability + verified + consent; optional distance sort |
| FR7 | Emergency board: `Emergency` urgency, auto-expiry by required date |
| FR8 | Contact requests: donor must accept before contact details are revealed; donors can respond to requests |
| FR9 | Donation records self-reported by donor, verified by admin; never auto-completed |
| FR10 | In-app + email notifications with user preferences and de-duplication |
| FR11 | Admin dashboard: stats, charts, users, requests, donations, complaints, hospitals, notification monitor, suspension |

## Non-functional requirements
Security (hashing, RBAC, validation, rate limiting, helmet, CORS), privacy (rounded coordinates, hidden contact), responsiveness, maintainability (layered architecture), deployability (Vercel + Render + Atlas).

## Out of scope / safety
The system never determines medical eligibility or transfusion compatibility. Matching uses an exact blood-group match only and always displays a medical disclaimer.
