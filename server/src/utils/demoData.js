// Deterministic generator for FICTIONAL demo data: 20 donors + 20 doctors per district (38 x 20 = 760 each).
// Names, hospitals, addresses and phone numbers are invented. Phones use a 00000 prefix, which can never be a real mobile number.
import { DISTRICT_DATA, DISTRICTS, districtSlug } from './districts.js';
import { DEMO_ACCOUNTS, DEMO_DOMAIN } from './demoAccounts.js';
import { SPECIALTIES } from '../models/Doctor.js';

export const PER_DISTRICT = 20;

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const pad = (n) => String(n).padStart(2, '0');
function shuffle(r, arr) { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

const MALE = ['Arun', 'Karthik', 'Vijay', 'Suresh', 'Ramesh', 'Senthil', 'Murugan', 'Prakash', 'Dinesh', 'Vignesh', 'Manoj', 'Harish', 'Naveen', 'Saravanan', 'Gokul', 'Aravind', 'Bala', 'Kumar', 'Ravi', 'Selvam', 'Siva', 'Mohan', 'Rajesh', 'Ganesh', 'Hari', 'Pradeep', 'Santhosh', 'Tamilselvan', 'Vetri', 'Yuvaraj'];
const FEMALE = ['Priya', 'Divya', 'Kavitha', 'Lakshmi', 'Meena', 'Anitha', 'Deepa', 'Sangeetha', 'Revathi', 'Nithya', 'Swathi', 'Pavithra', 'Ramya', 'Janani', 'Keerthana', 'Mythili', 'Gayathri', 'Sowmya', 'Harini', 'Abirami', 'Bhuvana', 'Thenmozhi', 'Vasuki', 'Yamini', 'Shanthi', 'Malathi', 'Selvi', 'Indhu', 'Kalaivani', 'Poongodi'];
const SURNAMES = ['Subramanian', 'Krishnan', 'Murugesan', 'Rajendran', 'Natarajan', 'Palanisamy', 'Ramasamy', 'Chandran', 'Venkatesh', 'Annamalai', 'Govindan', 'Sundaram', 'Balasubramanian', 'Arumugam', 'Selvaraj', 'Nagarajan', 'Kannan', 'Perumal', 'Velu', 'Thangavel', 'Duraisamy', 'Pandian', 'Manickam', 'Sekar', 'Raman', 'Kumaravel', 'Esakkiappan', 'Sivakumar'];

// Realistic spread of ABO/Rh groups (O+ and B+ most common in India); every district gets every group at least once.
const BLOOD_TEMPLATE = ['O+', 'O+', 'O+', 'O+', 'O+', 'O+', 'B+', 'B+', 'B+', 'B+', 'B+', 'A+', 'A+', 'A+', 'A+', 'AB+', 'O-', 'B-', 'A-', 'AB-'];
const SPECIALTY_TEMPLATE = ['General Physician', 'General Physician', 'General Physician', 'Hematologist', 'Hematologist', 'Cardiologist', 'Cardiologist', 'Emergency Medicine', 'Emergency Medicine', 'Pediatrician', 'Pediatrician', 'General Surgeon', 'Orthopedic', 'Gynecologist', 'Gynecologist', 'Dermatologist', 'ENT', 'Dentist', 'Dentist', 'Ophthalmologist'];
const FEE_BASE = { 'General Physician': 250, Hematologist: 600, Cardiologist: 800, 'Emergency Medicine': 400, Pediatrician: 350, 'General Surgeon': 600, Orthopedic: 600, Gynecologist: 500, Dermatologist: 450, ENT: 400, Dentist: 300, Ophthalmologist: 450 };
const SLOTS = ['9:00 AM - 1:00 PM, 5:00 PM - 8:00 PM', '10:00 AM - 1:00 PM, 4:30 PM - 7:30 PM', '9:30 AM - 12:30 PM, 4:00 PM - 6:30 PM', '8:30 AM - 12:30 PM, 5:30 PM - 8:30 PM', '11:00 AM - 2:00 PM, 6:00 PM - 8:00 PM', '10:00 AM - 4:00 PM'];
const DAY_SETS = [['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], ['Mon', 'Wed', 'Fri'], ['Tue', 'Thu', 'Sat'], ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], ['Mon', 'Tue', 'Thu', 'Sat'], ['Wed', 'Thu', 'Fri', 'Sat', 'Sun']];
const HOSP_ADJ = ['Sunrise', 'Lifeline', 'Greenfield', 'Unity', 'Harmony', 'Riverside', 'Hillview', 'Sai Demo', 'Evergreen', 'Cresta', 'Nalam', 'Amudham'];
const HOSP_TYPE = ['Hospital', 'Clinic', 'Medical Centre', 'Care Centre'];

const ANCHOR = Date.UTC(2026, 0, 1); // fixed anchor so re-seeding produces identical data
const DAY = 86400000;

const loc = (r, c) => ({ lat: Math.round((c.lat + (r() - 0.5) * 0.3) * 100) / 100, lng: Math.round((c.lng + (r() - 0.5) * 0.3) * 100) / 100 });

export function generateDonors() {
  const out = [];
  let seq = 0;
  DISTRICTS.forEach((district, di) => {
    const c = DISTRICT_DATA[district];
    const slug = districtSlug(district);
    const groups = shuffle(mulberry32(7000 + di), BLOOD_TEMPLATE);
    for (let n = 1; n <= PER_DISTRICT; n++) {
      seq++;
      const r = mulberry32(100000 + di * 1000 + n);
      const gender = r() < 0.52 ? 'male' : r() < 0.97 ? 'female' : 'other';
      const first = pick(r, gender === 'female' ? FEMALE : MALE);
      const isLogin = district === 'Coimbatore' && n === 1;
      const age = int(r, 20, 58);
      const hasDonated = r() < 0.55;
      const v = r();
      out.push({
        seedKey: `demo-donor-${slug}-${pad(n)}`,
        isLoginAccount: isLogin,
        email: isLogin ? DEMO_ACCOUNTS.donor.email : `demo.donor.${slug}.${pad(n)}@${DEMO_DOMAIN}`,
        name: isLogin ? DEMO_ACCOUNTS.donor.name : `${first} ${pick(r, SURNAMES)}`,
        phone: `+91 00000 ${10000 + seq}`,
        bloodGroup: isLogin ? 'O+' : groups[n - 1],
        gender,
        dateOfBirth: new Date(ANCHOR - age * 365.25 * DAY - int(r, 0, 364) * DAY),
        district,
        city: pick(r, c.towns),
        state: 'Tamil Nadu',
        address: `Demo address: ${int(r, 1, 120)}, Demo Street, ${pick(r, c.towns)}, ${district} district`,
        location: loc(r, c),
        lastDonationDate: hasDonated ? new Date(Date.UTC(2026, 10, 30) - int(r, 70, 560) * DAY) : undefined,
        // mutable state (only set when the record is first created, so re-seeding never reverts admin/user changes)
        isAvailable: isLogin ? true : r() < 0.72,
        verificationStatus: isLogin ? 'verified' : v < 0.65 ? 'verified' : v < 0.9 ? 'unverified' : 'pending',
        consentToContact: true,
        showPhone: false,
      });
    }
  });
  return out;
}

export function generateDoctors() {
  const out = [];
  let seq = 0;
  DISTRICTS.forEach((district, di) => {
    const c = DISTRICT_DATA[district];
    const slug = districtSlug(district);
    const specs = shuffle(mulberry32(9000 + di), SPECIALTY_TEMPLATE);
    for (let n = 1; n <= PER_DISTRICT; n++) {
      seq++;
      const r = mulberry32(500000 + di * 1000 + n);
      const isLogin = district === 'Coimbatore' && n === 1;
      const specialty = isLogin ? 'General Physician' : specs[n - 1];
      const first = pick(r, r() < 0.5 ? MALE : FEMALE);
      const town = pick(r, c.towns);
      out.push({
        seedKey: `demo-doc-${slug}-${pad(n)}`,
        isLoginAccount: isLogin,
        email: isLogin ? DEMO_ACCOUNTS.doctor.email : `demo.doctor.${slug}.${pad(n)}@${DEMO_DOMAIN}`,
        userName: isLogin ? DEMO_ACCOUNTS.doctor.name : `Dr. ${first} ${pick(r, SURNAMES)}`,
        phone: `+91 00000 ${20000 + seq}`,
        specialty,
        hospitalName: `Demo ${pick(r, HOSP_ADJ)} ${pick(r, HOSP_TYPE)}`,
        district,
        city: town,
        state: 'Tamil Nadu',
        address: `Demo address: ${int(r, 1, 99)}, Sample Road, ${town}, ${district} district, Tamil Nadu`,
        experienceYears: int(r, 3, 35),
        consultationFee: FEE_BASE[specialty] + int(r, 0, 6) * 50,
        availableDays: pick(r, DAY_SETS),
        timings: pick(r, SLOTS),
        photoUrl: null,
        isDemo: true,
        isAvailable: isLogin ? true : r() < 0.8,
        isVerified: isLogin ? true : r() < 0.85,
        isActive: true,
      });
    }
  });
  return out;
}

export function generateHospitals() {
  return DISTRICTS.map((district) => {
    const c = DISTRICT_DATA[district];
    return { name: `Demo ${district} District Hospital`, city: c.towns[0], district, state: 'Tamil Nadu', address: `Demo address: Hospital Road, ${c.towns[0]}`, phone: '00000 99999', location: { lat: c.lat, lng: c.lng }, isActive: true, isDemo: true };
  });
}

// A few demo blood requests: one active request per district + a handful of other statuses for the demo patient
export function generateRequests(now = new Date()) {
  const today = new Date(now); today.setHours(0, 0, 0, 0);
  const inDays = (n) => new Date(today.getTime() + n * DAY);
  const groups = ['O+', 'B+', 'A+', 'AB+', 'O-', 'B-', 'A-', 'AB-'];
  const out = DISTRICTS.map((district, i) => {
    const c = DISTRICT_DATA[district];
    return {
      seedKey: `demo-request-${districtSlug(district)}`,
      patientRef: `Demo patient ${i + 1}`, bloodGroup: groups[i % groups.length], hospitalName: `Demo ${district} District Hospital`, hospitalLocation: `Hospital Road, ${c.towns[0]}`,
      city: c.towns[0], district, state: 'Tamil Nadu', location: { lat: Math.round(c.lat * 100) / 100, lng: Math.round(c.lng * 100) / 100 },
      unitsRequested: 1 + (i % 3), requiredDate: inDays(1 + (i % 9)), urgency: i % 7 === 0 ? 'Emergency' : i % 3 === 0 ? 'Urgent' : 'Normal',
      contactName: 'Demo Patient', contactPhone: '00000 30001', description: 'DEMO DATA: this is a fictional request for demonstration only.', status: 'Active',
    };
  });
  const extra = [['pending', 'Pending', 'B+', 5], ['review', 'Under Review', 'A+', 6], ['fulfilled', 'Fulfilled', 'O+', 2], ['cancelled', 'Cancelled', 'AB+', 3]];
  extra.forEach(([k, status, bg, d]) => out.push({
    seedKey: `demo-request-coimbatore-${k}`, patientRef: `Demo patient (${status})`, bloodGroup: bg, hospitalName: 'Demo Coimbatore District Hospital', hospitalLocation: 'Hospital Road, Coimbatore',
    city: 'Coimbatore', district: 'Coimbatore', state: 'Tamil Nadu', location: { lat: 11.0, lng: 76.96 }, unitsRequested: 2, requiredDate: inDays(d), urgency: 'Normal',
    contactName: 'Demo Patient', contactPhone: '00000 30001', description: 'DEMO DATA: this is a fictional request for demonstration only.', status,
  }));
  return out;
}
export { SPECIALTIES };
