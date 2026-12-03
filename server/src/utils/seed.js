// Usage:
//   npm run seed                   -> admin (from .env) + demo login accounts + 760 demo donors + 760 demo doctors + demo hospitals/requests
//   npm run seed -- --admin-only   -> only create the real admin from .env
// Safe to run repeatedly: records are upserted by a stable key, real users are never modified or deleted.
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { env, isProd, assertEnv } from '../config/env.js';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import Donor from '../models/Donor.js';
import Doctor from '../models/Doctor.js';
import Hospital from '../models/Hospital.js';
import BloodRequest from '../models/BloodRequest.js';
import { DEMO_ACCOUNTS, DEMO_PASSWORD, DEMO_EMAILS, DEMO_DOMAIN, demoEnabled } from './demoAccounts.js';
import { generateDonors, generateDoctors, generateHospitals, generateRequests, PER_DISTRICT } from './demoData.js';
import { DISTRICTS } from './districts.js';

const adminOnly = process.argv.includes('--admin-only');

try {
  assertEnv();
  if (!adminOnly && !demoEnabled()) {
    throw new Error('Refusing to seed demo data when NODE_ENV=production. Use "npm run seed -- --admin-only", or set ALLOW_DEMO_IN_PRODUCTION=true if you really want demo data there.');
  }
  await connectDB();
  await Promise.all([User.init(), Donor.init(), Doctor.init(), Hospital.init(), BloodRequest.init()]);

  // ---- real admin from .env (never demo) ----
  if (env.admin.email && env.admin.password) {
    const email = env.admin.email.toLowerCase();
    if (!(await User.exists({ email }))) {
      await User.create({ name: 'Administrator', email, phone: '0000000000', passwordHash: await bcrypt.hash(env.admin.password, 12), role: 'admin' });
      console.log('Admin created:', email);
    } else console.log('Admin already exists:', email);
  } else console.log('ADMIN_EMAIL / ADMIN_PASSWORD not set: skipping real admin creation');

  if (adminOnly) { console.log('Done (admin only).'); process.exit(0); }

  // ---- remove legacy sample data from the earlier seed (native driver, so Mongoose filter-stripping can never widen the query) ----
  const legacy = (await User.collection.find({ isSample: true }, { projection: { _id: 1 } }).toArray()).map((u) => u._id);
  if (legacy.length) {
    const db = mongoose.connection.db;
    await Promise.all([
      db.collection('donors').deleteMany({ user: { $in: legacy } }), db.collection('notifications').deleteMany({ user: { $in: legacy } }),
      db.collection('donations').deleteMany({ donor: { $in: legacy } }), db.collection('contactrequests').deleteMany({ $or: [{ seeker: { $in: legacy } }, { donor: { $in: legacy } }] }),
      db.collection('bloodrequests').deleteMany({ $or: [{ isSample: true }, { requester: { $in: legacy } }] }), db.collection('hospitals').deleteMany({ isSample: true }),
    ]);
    await User.collection.deleteMany({ _id: { $in: legacy } });
    console.log(`Removed ${legacy.length} legacy sample users and their sample records`);
  }
  const legacyDoctors = await Doctor.collection.deleteMany({ seedKey: { $regex: '^demo-doctor-' } });
  if (legacyDoctors.deletedCount) console.log(`Removed ${legacyDoctors.deletedCount} legacy demo doctors (replaced by the district-wise set)`);

  // ---- demo users ----
  const donors = generateDonors();
  const doctors = generateDoctors();
  const demoHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const unusableHash = await bcrypt.hash(crypto.randomBytes(24).toString('hex'), 10); // bulk demo users cannot log in
  const userDocs = [
    ...donors.map((d) => ({ email: d.email, name: d.name, phone: d.phone, role: 'donor', login: d.isLoginAccount })),
    ...doctors.map((d) => ({ email: d.email, name: d.userName, phone: d.phone, role: 'doctor', login: d.isLoginAccount })),
    { email: DEMO_ACCOUNTS.patient.email, name: DEMO_ACCOUNTS.patient.name, phone: '+91 00000 30001', role: 'seeker', login: true },
    { email: DEMO_ACCOUNTS.admin.email, name: DEMO_ACCOUNTS.admin.name, phone: '+91 00000 30002', role: 'admin', login: true },
  ];
  await User.bulkWrite(userDocs.map((u) => ({
    updateOne: {
      filter: { email: u.email },
      update: {
        $set: { name: u.name, phone: u.phone, role: u.role, isDemo: true, isApproved: true, ...(u.login ? { passwordHash: demoHash, status: 'active' } : {}) },
        $setOnInsert: { ...(u.login ? {} : { passwordHash: unusableHash, status: 'active' }), notificationPrefs: { inApp: true, email: false } },
      },
      upsert: true,
    },
  })), { ordered: false });
  const idByEmail = Object.fromEntries((await User.find({ email: new RegExp(`@${DEMO_DOMAIN.replace(/\./g, '\\.')}$`) }).select('email')).map((u) => [u.email, u._id]));

  // ---- donors & doctors: identity fields are updated on every seed; mutable state only on first insert ----
  await Donor.bulkWrite(donors.map((d) => ({
    updateOne: {
      filter: { seedKey: d.seedKey },
      update: {
        $set: { user: idByEmail[d.email], bloodGroup: d.bloodGroup, gender: d.gender, dateOfBirth: d.dateOfBirth, district: d.district, city: d.city, state: d.state, address: d.address, location: d.location, lastDonationDate: d.lastDonationDate, isDemo: true },
        $setOnInsert: { isAvailable: d.isAvailable, verificationStatus: d.verificationStatus, consentToContact: d.consentToContact, showPhone: d.showPhone },
      },
      upsert: true,
    },
  })), { ordered: false });

  await Doctor.bulkWrite(doctors.map((d) => ({
    updateOne: {
      filter: { seedKey: d.seedKey },
      update: {
        $set: { user: idByEmail[d.email], name: d.userName, specialty: d.specialty, hospitalName: d.hospitalName, district: d.district, city: d.city, state: d.state, address: d.address, experienceYears: d.experienceYears, consultationFee: d.consultationFee, availableDays: d.availableDays, timings: d.timings, photoUrl: null, isDemo: true },
        $setOnInsert: { isAvailable: d.isAvailable, isVerified: d.isVerified, isActive: true },
      },
      upsert: true,
    },
  })), { ordered: false });

  // ---- demo hospitals + blood requests (owned by the demo patient) ----
  await Hospital.bulkWrite(generateHospitals().map((h) => ({ updateOne: { filter: { name: h.name, city: h.city }, update: { $set: h }, upsert: true } })), { ordered: false });
  const patientId = idByEmail[DEMO_ACCOUNTS.patient.email];
  await BloodRequest.bulkWrite(generateRequests().map(({ status, ...r }) => ({
    updateOne: { filter: { seedKey: r.seedKey }, update: { $set: { ...r, requester: patientId, isDemo: true }, $setOnInsert: { status } }, upsert: true },
  })), { ordered: false });

  // ---- verify the result ----
  const [dc, kc] = await Promise.all([
    Donor.aggregate([{ $match: { isDemo: true } }, { $group: { _id: '$district', n: { $sum: 1 } } }]),
    Doctor.aggregate([{ $match: { isDemo: true } }, { $group: { _id: '$district', n: { $sum: 1 } } }]),
  ]);
  const bad = DISTRICTS.filter((d) => dc.find((x) => x._id === d)?.n !== PER_DISTRICT || kc.find((x) => x._id === d)?.n !== PER_DISTRICT);
  const totals = { donors: await Donor.countDocuments({ isDemo: true }), doctors: await Doctor.countDocuments({ isDemo: true }), requests: await BloodRequest.countDocuments({ isDemo: true }) };
  console.log(`Demo data ready: ${totals.donors} donors, ${totals.doctors} doctors, ${totals.requests} blood requests across ${DISTRICTS.length} districts.`);
  if (bad.length || totals.donors !== DISTRICTS.length * PER_DISTRICT || totals.doctors !== DISTRICTS.length * PER_DISTRICT) throw new Error(`Count check failed for: ${bad.join(', ') || 'totals'}`);
  console.log(`Verified: exactly ${PER_DISTRICT} demo donors and ${PER_DISTRICT} demo doctors in each of the ${DISTRICTS.length} districts.`);
  console.log('\nDemo logins (local development only), password for all: ' + DEMO_PASSWORD);
  Object.values(DEMO_ACCOUNTS).forEach((a) => console.log(`  ${a.role.padEnd(7)} ${a.email}`));
  process.exit(0);
} catch (e) {
  console.error('Seed failed:', e.message);
  process.exit(1);
}
