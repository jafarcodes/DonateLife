# Database design (MongoDB / Mongoose)

| Collection | Key fields | Relations / indexes |
|------------|-----------|---------------------|
| User | role (donor/seeker/doctor/hospital/admin), isDemo, name, email (unique), phone, passwordHash (select:false), role, status, isApproved, notificationPrefs | role, status indexes |
| Donor | user, bloodGroup, city, district, state, location{lat,lng}, dateOfBirth (select:false), isAvailable, consentToContact, showPhone, lastDonationDate, verificationStatus, gender and address (private, select:false), isDemo, seedKey | `user` unique → User; compound (bloodGroup,district,city) |
| BloodRequest | requester, patientRef, bloodGroup, hospitalName, hospital?, city, district, location, unitsRequested, requiredDate, urgency, contactPhone, status, adminNote | requester → User; compound (status,bloodGroup,district,requiredDate) |
| Donation | donor, request?, hospitalName, donationDate, status, verifiedBy, verifiedAt | donor → User; request → BloodRequest |
| Notification | user, type, title, message, link, read, emailSent, dedupeKey | unique partial (user,dedupeKey) |
| Hospital | name, city, district, state, location, isActive | unique (name,city) |
| ContactRequest | seeker, donor, request?, initiatedBy, message, status | unique (seeker,donor,request) |
| Complaint | user?, category, subject, message, status, adminResponse | status index |
| Doctor | user (→ User, unique sparse), name, specialty (12 values), hospitalName, district, city, address, experienceYears, consultationFee, availableDays, timings, photoUrl, isAvailable, isVerified, isActive, isDemo, seedKey | indexes on specialty, district, city, (district, specialty) |
| PasswordResetToken | user, tokenHash (unique), expiresAt | TTL index on expiresAt |

## Relationships
- User 1—0..1 Donor (only donor-role users)
- User 1—N BloodRequest (requester)
- User 1—N Donation; BloodRequest 1—N Donation (optional link)
- User N—N User through ContactRequest (seeker ↔ donor), optionally scoped to a BloodRequest
- User 1—N Notification, Complaint, PasswordResetToken

## Design notes
Donor profile is split from User so non-donors carry no donor fields. Sensitive/medical data is minimised: only blood group, optional last-donation date, and a patient *reference* (not identity) are stored. Reset tokens are stored as SHA-256 hashes and auto-expire.
