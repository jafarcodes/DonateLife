// End-to-end API tests against a SEEDED MongoDB (run `npm run seed` first). Creates and removes its own `e2e.*` users.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { startServer, E2E_PREFIX } from './helpers.js';
import { DISTRICTS } from '../src/utils/districts.js';
import { DEMO_PASSWORD, DEMO_ACCOUNTS } from '../src/utils/demoAccounts.js';

let t, tokens = {};
const PRIVATE_KEYS = ['email', 'phone', 'dateOfBirth', 'age', 'gender', 'address', 'passwordHash', 'user', 'seedKey', 'lastDonationDate'];
const future = (d) => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);

before(async () => {
  t = await startServer();
  await t.cleanup();
  for (const r of ['donor', 'patient', 'doctor', 'admin']) tokens[r] = await t.demoToken(r);
  await t.call('PATCH', '/admin/demo/active', { token: tokens.admin, body: { active: true } }); // self-heal if an earlier run was interrupted
});
after(async () => { await t.stop(); });

test('demo login works for all four roles and returns the right profile', async () => {
  const status = await t.call('GET', '/auth/demo-status');
  assert.equal(status.body.data.enabled, true);
  assert.deepEqual(status.body.data.roles.sort(), ['admin', 'doctor', 'donor', 'patient']);
  const expected = { donor: 'donor', patient: 'seeker', doctor: 'doctor', admin: 'admin' };
  for (const [role, dbRole] of Object.entries(expected)) {
    const me = await t.call('GET', '/auth/me', { token: tokens[role] });
    assert.equal(me.status, 200);
    assert.equal(me.body.data.user.role, dbRole);
    assert.equal(me.body.data.user.isDemo, true);
    if (role === 'donor') assert.ok(me.body.data.donor?.bloodGroup);
    if (role === 'doctor') assert.ok(me.body.data.doctor?.specialty);
  }
});

test('demo accounts also work with the documented email + password', async () => {
  const r = await t.call('POST', '/auth/login', { body: { email: DEMO_ACCOUNTS.donor.email, password: DEMO_PASSWORD } });
  assert.equal(r.status, 200);
  const bad = await t.call('POST', '/auth/login', { body: { email: DEMO_ACCOUNTS.donor.email, password: 'wrong-password1' } });
  assert.equal(bad.status, 401);
});

test('all 38 districts have exactly 20 demo donors and 20 demo doctors (760 each)', async () => {
  const r = await t.call('GET', '/admin/districts', { token: tokens.admin });
  assert.equal(r.status, 200);
  assert.equal(r.body.data.length, 38);
  assert.deepEqual(r.body.data.map((d) => d.name), DISTRICTS);
  for (const d of r.body.data) { assert.equal(d.demoDonors, 20, `${d.name} donors`); assert.equal(d.demoDoctors, 20, `${d.name} doctors`); }
  assert.equal(r.body.data.reduce((a, d) => a + d.demoDonors, 0), 760);
  assert.equal(r.body.data.reduce((a, d) => a + d.demoDoctors, 0), 760);
  const pub = await t.call('GET', '/districts');
  assert.equal(pub.body.data.length, 38);
  for (const d of pub.body.data) { assert.ok(d.donors >= 20 && d.doctors >= 20, d.name); }
});

test('donor search: district, blood group, availability, name, city, sort, pagination', async () => {
  const all = await t.call('GET', '/donors?district=Madurai&limit=50');
  assert.equal(all.status, 200);
  assert.equal(all.body.pagination.total, 20);
  assert.ok(all.body.data.every((d) => d.district === 'Madurai'));
  const bg = await t.call('GET', '/donors?district=Madurai&bloodGroup=O%2B&limit=50');
  assert.ok(bg.body.data.length > 0 && bg.body.data.every((d) => d.bloodGroup === 'O+' && d.district === 'Madurai'));
  const av = await t.call('GET', '/donors?district=Salem&available=true&limit=50');
  assert.ok(av.body.data.length > 0 && av.body.data.every((d) => d.isAvailable));
  const first = all.body.data[0].name.split(' ')[0];
  const byName = await t.call('GET', `/donors?q=${encodeURIComponent(first)}&limit=50`);
  assert.ok(byName.body.data.length > 0 && byName.body.data.every((d) => d.name.toLowerCase().includes(first.toLowerCase()) || d.city.toLowerCase().includes(first.toLowerCase())));
  const city = all.body.data[0].city;
  const byCity = await t.call('GET', `/donors?district=Madurai&city=${encodeURIComponent(city.slice(0, 4))}&limit=50`);
  assert.ok(byCity.body.data.length > 0 && byCity.body.data.every((d) => d.city.toLowerCase().includes(city.slice(0, 4).toLowerCase())));
  const sorted = await t.call('GET', '/donors?district=Erode&sort=name&limit=50');
  const names = sorted.body.data.map((d) => d.name);
  assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' })).length === names.length ? [...names].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)) : names);
  const p1 = await t.call('GET', '/donors?district=Erode&limit=8&page=1');
  const p3 = await t.call('GET', '/donors?district=Erode&limit=8&page=3');
  assert.equal(p1.body.data.length, 8); assert.equal(p3.body.data.length, 4); assert.equal(p3.body.pagination.pages, 3);
  const none = await t.call('GET', '/donors?q=zzzznomatch');
  assert.equal(none.body.data.length, 0);
});

test('public donor results never expose private data and are labelled demo', async () => {
  const r = await t.call('GET', '/donors?limit=50');
  assert.ok(r.body.data.length > 0);
  for (const d of r.body.data) { assert.equal(d.isDemo, true); for (const k of PRIVATE_KEYS) assert.ok(!(k in d), `leaked ${k}`); }
  const one = await t.call('GET', `/donors/${r.body.data[0].id}`);
  for (const k of PRIVATE_KEYS) assert.ok(!(k in one.body.data), `leaked ${k} on detail`);
  assert.ok(!JSON.stringify(r.body).includes('@demo.donatelife'));
});

test('doctor search: district, specialty, name, availability, day, sort, no private data', async () => {
  const byD = await t.call('GET', '/doctors?district=Theni&limit=50');
  assert.equal(byD.body.pagination.total, 20);
  assert.ok(byD.body.data.every((d) => d.district === 'Theni' && d.isDemo === true));
  const bySpec = await t.call('GET', '/doctors?district=Theni&specialty=Hematologist&limit=50');
  assert.ok(bySpec.body.data.length === 2 && bySpec.body.data.every((d) => d.specialty === 'Hematologist'));
  const nm = byD.body.data[0].name.replace('Dr. ', '').split(' ')[0];
  const byName = await t.call('GET', `/doctors?q=${encodeURIComponent(nm)}&limit=50`);
  assert.ok(byName.body.data.length > 0);
  const av = await t.call('GET', '/doctors?district=Salem&available=true&limit=50');
  assert.ok(av.body.data.length > 0 && av.body.data.every((d) => d.isAvailable));
  const day = await t.call('GET', '/doctors?district=Salem&day=Sun&limit=50');
  assert.ok(day.body.data.every((d) => d.availableDays.includes('Sun')));
  const fee = await t.call('GET', '/doctors?district=Salem&sort=fee&limit=50');
  const fees = fee.body.data.map((d) => d.consultationFee);
  assert.deepEqual(fees, [...fees].sort((a, b) => a - b));
  const filters = await t.call('GET', '/doctors/filters');
  assert.equal(filters.body.data.specialties.length, 12);
  for (const d of byD.body.data) for (const k of ['email', 'phone', 'user', 'seedKey', 'passwordHash']) assert.ok(!(k in d), `leaked ${k}`);
  const bad = await t.call('GET', '/doctors?district=Atlantis');
  assert.equal(bad.body.data.length, 0);
});

test('authentication and role-based access control', async () => {
  assert.equal((await t.call('GET', '/admin/dashboard')).status, 401);
  assert.equal((await t.call('GET', '/admin/dashboard', { token: tokens.donor })).status, 403);
  assert.equal((await t.call('GET', '/admin/dashboard', { token: tokens.patient })).status, 403);
  assert.equal((await t.call('GET', '/admin/dashboard', { token: tokens.doctor })).status, 403);
  assert.equal((await t.call('GET', '/admin/dashboard', { token: tokens.admin })).status, 200);
  assert.equal((await t.call('GET', '/doctors/profile', { token: tokens.patient })).status, 403);
  assert.equal((await t.call('GET', '/donors/profile', { token: tokens.doctor })).status, 403);
  assert.equal((await t.call('POST', '/requests', { token: tokens.doctor, body: {} })).status, 403);
  assert.equal((await t.call('GET', '/auth/me', { token: 'garbage' })).status, 401);
  assert.equal((await t.call('POST', '/admin/doctors', { token: tokens.donor, body: {} })).status, 403);
});

test('registration validation, duplicate protection and password hashing', async () => {
  const base = { name: 'E2E Donor', email: `${E2E_PREFIX}donor@example.com`, phone: '9876501234', password: 'Passw0rdTest', role: 'donor', donor: { bloodGroup: 'A+', city: 'Salem', district: 'Salem', state: 'Tamil Nadu', gender: 'female', dateOfBirth: '1995-05-05', consentToContact: true } };
  assert.equal((await t.call('POST', '/auth/register', { body: { ...base, password: 'short' } })).status, 400);
  assert.equal((await t.call('POST', '/auth/register', { body: { ...base, donor: { ...base.donor, district: 'Atlantis' } } })).status, 400);
  const young = new Date(); young.setFullYear(young.getFullYear() - 16);
  assert.equal((await t.call('POST', '/auth/register', { body: { ...base, donor: { ...base.donor, dateOfBirth: young.toISOString().slice(0, 10) } } })).status, 400);
  const ok = await t.call('POST', '/auth/register', { body: base });
  assert.equal(ok.status, 201);
  assert.equal(ok.body.data.user.isDemo, false);
  assert.equal((await t.call('POST', '/auth/register', { body: base })).status, 409);
  const me = await t.call('GET', '/auth/me', { token: ok.body.data.token });
  assert.equal(me.body.data.donor.district, 'Salem');
  const { default: User } = await import('../src/models/User.js');
  const u = await User.findOne({ email: base.email }).select('+passwordHash');
  assert.ok(u.passwordHash.startsWith('$2') && !u.passwordHash.includes('Passw0rd'));
  const prof = await t.call('PUT', '/donors/profile', { token: ok.body.data.token, body: { isAvailable: false, city: 'Attur' } });
  assert.equal(prof.status, 200); assert.equal(prof.body.data.city, 'Attur');
});

test('doctor role: register, edit own profile and availability; cannot self-verify', async () => {
  const reg = await t.call('POST', '/auth/register', { body: { name: 'E2E Rao', email: `${E2E_PREFIX}doctor@example.com`, phone: '9876505555', password: 'Passw0rdTest', role: 'doctor', doctor: { specialty: 'Cardiologist', hospitalName: 'E2E Test Clinic', district: 'Karur', city: 'Karur', address: '1 Test Street, Karur', experienceYears: 7, consultationFee: 500, availableDays: ['Mon', 'Tue'], timings: '10 AM - 1 PM' } } });
  assert.equal(reg.status, 201);
  const tok = reg.body.data.token;
  const me = await t.call('GET', '/doctors/profile', { token: tok });
  assert.equal(me.body.data.name, 'Dr. E2E Rao'); assert.equal(me.body.data.isVerified, false); assert.equal(me.body.data.isDemo, false);
  const upd = await t.call('PUT', '/doctors/profile', { token: tok, body: { consultationFee: 650, isVerified: true, isDemo: true, isActive: false } });
  assert.equal(upd.body.data.consultationFee, 650); assert.equal(upd.body.data.isVerified, false); assert.equal(upd.body.data.isDemo, false); assert.equal(upd.body.data.isActive, true);
  const av = await t.call('PATCH', '/doctors/availability', { token: tok, body: { isAvailable: false, availableDays: ['Sat'], timings: '9 AM - 11 AM' } });
  assert.equal(av.body.data.isAvailable, false); assert.deepEqual(av.body.data.availableDays, ['Sat']);
  const pub = await t.call('GET', '/doctors?q=E2E%20Test%20Clinic');
  assert.equal(pub.body.data.length, 1); assert.equal(pub.body.data[0].isDemo, false);
  assert.equal((await t.call('GET', '/doctors?q=E2E%20Test%20Clinic&available=true')).body.data.length, 0);
  assert.equal((await t.call('PUT', '/doctors/profile', { token: tokens.donor, body: { consultationFee: 1 } })).status, 403);
});

test('blood request lifecycle: create, moderate, notify, respond, contact, cancel', async () => {
  const body = { bloodGroup: 'O+', hospitalName: 'E2E Hospital', city: 'Coimbatore', district: 'Coimbatore', unitsRequested: 2, requiredDate: future(3), urgency: 'Urgent', contactPhone: '9876500000', patientRef: 'E2E' };
  assert.equal((await t.call('POST', '/requests', { token: tokens.patient, body: { ...body, district: 'Atlantis' } })).status, 400);
  assert.equal((await t.call('POST', '/requests', { token: tokens.patient, body: { ...body, requiredDate: '2020-01-01' } })).status, 400);
  assert.equal((await t.call('POST', '/requests', { body })).status, 401);
  const created = await t.call('POST', '/requests', { token: tokens.patient, body });
  assert.equal(created.status, 201); assert.equal(created.body.data.status, 'Pending');
  const id = created.body.data._id;

  // not public until approved; patient cannot self-approve
  const hidden = await t.call('GET', '/requests?district=Coimbatore&limit=50');
  assert.ok(!hidden.body.data.some((r) => r._id === id));
  assert.equal((await t.call('PATCH', `/requests/${id}/status`, { token: tokens.patient, body: { status: 'Active' } })).status, 400);
  assert.equal((await t.call('PATCH', `/requests/${id}/status`, { token: tokens.donor, body: { status: 'Active' } })).status, 403);

  // another user cannot edit it; owner can edit while pending
  const other = await t.call('POST', '/auth/register', { body: { name: 'E2E Other', email: `${E2E_PREFIX}other@example.com`, phone: '9876509999', password: 'Passw0rdTest', role: 'seeker' } });
  assert.equal((await t.call('PUT', `/requests/${id}`, { token: other.body.data.token, body: { unitsRequested: 5 } })).status, 403);
  assert.equal((await t.call('PUT', `/requests/${id}`, { token: tokens.patient, body: { unitsRequested: 3 } })).body.data.unitsRequested, 3);

  // admin approves -> public + notifies matching donors (demo donor is O+, verified, available, consenting, Coimbatore)
  assert.equal((await t.call('PATCH', `/requests/${id}/status`, { token: tokens.admin, body: { status: 'Active' } })).status, 200);
  const pubList = await t.call('GET', '/requests?district=Coimbatore&bloodGroup=O%2B&limit=50');
  const row = pubList.body.data.find((r) => r._id === id);
  assert.ok(row); assert.ok(!('contactPhone' in row) && !('patientRef' in row));
  const notes = await t.call('GET', '/notifications?limit=50', { token: tokens.donor });
  assert.ok(notes.body.data.some((n) => n.link === `/requests/${id}`), 'donor was notified');
  assert.equal((await t.call('GET', `/requests/${id}`, { token: tokens.donor })).body.data.contactPhone, undefined);

  // donor responds -> contact revealed to the patient only after that
  const resp = await t.call('POST', `/requests/${id}/respond`, { token: tokens.donor, body: {} });
  assert.equal(resp.status, 201);
  assert.equal((await t.call('POST', `/requests/${id}/respond`, { token: tokens.donor, body: {} })).status, 409);
  assert.equal((await t.call('POST', `/requests/${id}/respond`, { token: tokens.patient, body: {} })).status, 403);
  assert.equal((await t.call('GET', `/requests/${id}`, { token: tokens.donor })).body.data.contactPhone, '9876500000');
  const contacts = await t.call('GET', '/contact-requests', { token: tokens.patient });
  const mine = contacts.body.data.find((c) => String(c.request?._id) === id);
  assert.ok(mine && mine.status === 'accepted' && mine.donor.phone && mine.donor.email);
  assert.ok((await t.call('GET', '/notifications?limit=50', { token: tokens.patient })).body.data.some((n) => n.type === 'donation_response'));

  // matching: verified + available + consenting donors only, no private data
  const match = await t.call('GET', '/matching/donors?bloodGroup=O%2B&district=Coimbatore', { token: tokens.patient });
  assert.equal(match.status, 200); assert.ok(match.body.data.length > 0);
  for (const d of match.body.data) { assert.equal(d.verified, true); assert.equal(d.isAvailable, true); assert.equal(d.bloodGroup, 'O+'); for (const k of PRIVATE_KEYS) assert.ok(!(k in d)); }

  // owner status transitions
  assert.equal((await t.call('PATCH', `/requests/${id}/status`, { token: other.body.data.token, body: { status: 'Cancelled' } })).status, 403);
  const own = await t.call('GET', '/requests?mine=true&limit=50', { token: tokens.patient });
  assert.ok(own.body.data.some((r) => r._id === id && r.contactPhone));
  assert.equal((await t.call('PATCH', `/requests/${id}/status`, { token: tokens.patient, body: { status: 'Cancelled' } })).body.data.status, 'Cancelled');
  assert.ok(!(await t.call('GET', '/requests?district=Coimbatore&limit=50')).body.data.some((r) => r._id === id));
  assert.equal((await t.call('DELETE', `/requests/${id}`, { token: tokens.patient })).status, 200);
  // cleanup side effects on shared demo accounts
  const { default: ContactRequest } = await import('../src/models/ContactRequest.js');
  await ContactRequest.deleteMany({ request: id });
  const { default: Notification } = await import('../src/models/Notification.js');
  await Notification.deleteMany({ link: `/requests/${id}` });
});

test('donor can record a donation; only admin can verify it', async () => {
  const rec = await t.call('POST', '/donations', { token: tokens.donor, body: { hospitalName: 'E2E Blood Bank', donationDate: '2026-11-01' } });
  assert.equal(rec.status, 201); assert.equal(rec.body.data.status, 'pending');
  assert.equal((await t.call('PATCH', `/admin/donations/${rec.body.data._id}/verify`, { token: tokens.donor, body: { status: 'verified' } })).status, 403);
  assert.equal((await t.call('PATCH', `/admin/donations/${rec.body.data._id}/verify`, { token: tokens.admin, body: { status: 'verified' } })).body.data.status, 'verified');
  assert.equal((await t.call('GET', '/donations/history', { token: tokens.donor })).body.data[0].hospitalName, 'E2E Blood Bank');
  const { default: Donation } = await import('../src/models/Donation.js');
  await Donation.deleteMany({ hospitalName: 'E2E Blood Bank' });
});

test('admin: district filters, verify/deactivate donors and doctors, demo data controls', async () => {
  const donors = await t.call('GET', '/admin/donors?district=Tenkasi&demo=true&limit=50', { token: tokens.admin });
  assert.equal(donors.body.pagination.total, 20);
  const target = donors.body.data.find((d) => d.verificationStatus !== 'verified' && d.email.includes('.tenkasi.'));
  assert.ok(target);
  assert.ok(typeof donors.body.data[0].age === 'number' && donors.body.data[0].age >= 18);
  assert.equal((await t.call('PATCH', `/admin/users/${target.userId}/verify`, { token: tokens.admin, body: { status: 'verified' } })).status, 200);
  const after = await t.call('GET', '/admin/donors?district=Tenkasi&verification=verified&limit=50', { token: tokens.admin });
  assert.ok(after.body.data.some((d) => d.userId === target.userId));
  // suspend hides from the public directory; reactivate restores it
  const pubBefore = (await t.call('GET', '/donors?district=Tenkasi&limit=50')).body.pagination.total;
  await t.call('PATCH', `/admin/users/${target.userId}/suspend`, { token: tokens.admin, body: { suspended: true } });
  assert.equal((await t.call('GET', '/donors?district=Tenkasi&limit=50')).body.pagination.total, pubBefore - 1);
  await t.call('PATCH', `/admin/users/${target.userId}/suspend`, { token: tokens.admin, body: { suspended: false } });
  assert.equal((await t.call('GET', '/donors?district=Tenkasi&limit=50')).body.pagination.total, pubBefore);
  await t.call('PATCH', `/admin/users/${target.userId}/verify`, { token: tokens.admin, body: { status: 'rejected' } });

  const docs = await t.call('GET', '/admin/doctors?district=Tenkasi&demo=true&limit=50', { token: tokens.admin });
  assert.equal(docs.body.pagination.total, 20);
  const doc = docs.body.data.find((d) => !d.email && d.isVerified === false) || docs.body.data[docs.body.data.length - 1];
  const wasVerified = doc.isVerified;
  assert.equal((await t.call('PATCH', `/admin/doctors/${doc._id}/verify`, { token: tokens.admin, body: { verified: !wasVerified } })).body.data.isVerified, !wasVerified);
  await t.call('PATCH', `/admin/doctors/${doc._id}/verify`, { token: tokens.admin, body: { verified: wasVerified } });
  const pubDocs = (await t.call('GET', '/doctors?district=Tenkasi&limit=50')).body.pagination.total;
  await t.call('PATCH', `/admin/doctors/${doc._id}/active`, { token: tokens.admin, body: { active: false } });
  assert.equal((await t.call('GET', '/doctors?district=Tenkasi&limit=50')).body.pagination.total, pubDocs - 1);
  await t.call('PATCH', `/admin/doctors/${doc._id}/active`, { token: tokens.admin, body: { active: true } });
  assert.equal((await t.call('GET', '/doctors?district=Tenkasi&limit=50')).body.pagination.total, pubDocs);

  const reqs = await t.call('GET', '/admin/requests?district=Salem&demo=true', { token: tokens.admin });
  assert.ok(reqs.body.data.length >= 1 && reqs.body.data.every((r) => r.district === 'Salem'));
  const sum = await t.call('GET', '/admin/demo', { token: tokens.admin });
  assert.equal(sum.body.data.donors, 760); assert.equal(sum.body.data.doctors, 760);
  const dash = await t.call('GET', '/admin/dashboard', { token: tokens.admin });
  assert.ok(dash.body.data.doctors >= 760 && dash.body.data.donors >= 760);
  // hide all demo profiles, confirm public lists shrink and demo logins survive, then ALWAYS restore
  try {
    await t.call('PATCH', '/admin/demo/active', { token: tokens.admin, body: { active: false } });
    assert.equal((await t.call('GET', '/doctors?district=Theni&limit=50')).body.pagination.total, 0);
    assert.equal((await t.call('GET', '/donors?district=Theni&limit=50')).body.pagination.total, 0);
    // the demo login accounts (Coimbatore donor/doctor) are deliberately kept so the demo button keeps working
    assert.equal((await t.call('GET', '/doctors?district=Coimbatore&limit=50')).body.pagination.total, 1);
    assert.equal((await t.call('POST', '/auth/demo-login', { body: { role: 'donor' } })).status, 200);
  } finally {
    await t.call('PATCH', '/admin/demo/active', { token: tokens.admin, body: { active: true } });
  }
  assert.equal((await t.call('GET', '/doctors?district=Theni&limit=50')).body.pagination.total, 20);
  assert.equal((await t.call('GET', '/donors?district=Theni&limit=50')).body.pagination.total, 20);
});

test('production safety: demo login, demo credentials and demo seeding are blocked', () => {
  const env = { ...process.env, NODE_ENV: 'production', JWT_SECRET: 'x'.repeat(40), PORT: '0' };
  const script = `
    import('./src/app.js').then(async ({ default: app }) => {
      const { once } = await import('node:events'); const mongoose = (await import('mongoose')).default;
      await mongoose.connect(process.env.MONGODB_URI); const s = app.listen(0); await once(s, 'listening');
      const base = 'http://127.0.0.1:' + s.address().port + '/api';
      const j = async (m, p, b) => { const r = await fetch(base + p, { method: m, headers: { 'Content-Type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }); return { s: r.status, b: await r.json() }; };
      const out = { status: (await j('GET', '/auth/demo-status')).b.data, donorLogin: (await j('POST', '/auth/demo-login', { role: 'donor' })).s, adminLogin: (await j('POST', '/auth/demo-login', { role: 'admin' })).s,
        passwordLogin: (await j('POST', '/auth/login', { email: '${DEMO_ACCOUNTS.admin.email}', password: '${DEMO_PASSWORD}' })).s };
      console.log(JSON.stringify(out)); process.exit(0);
    });`;
  const run = spawnSync('node', ['-e', script], { env, encoding: 'utf8', cwd: new URL('..', import.meta.url).pathname });
  const out = JSON.parse(run.stdout.trim().split('\n').pop());
  assert.equal(out.status.enabled, false); assert.deepEqual(out.status.roles, []);
  assert.equal(out.donorLogin, 404); assert.equal(out.adminLogin, 404); assert.equal(out.passwordLogin, 403);
  const seed = spawnSync('node', ['src/utils/seed.js'], { env, encoding: 'utf8', cwd: new URL('..', import.meta.url).pathname });
  assert.equal(seed.status, 1); assert.match(seed.stderr + seed.stdout, /Refusing to seed demo data/);
  // even when explicitly allowed in production, the demo ADMIN stays disabled
  const allowed = spawnSync('node', ['-e', script], { env: { ...env, ALLOW_DEMO_IN_PRODUCTION: 'true' }, encoding: 'utf8', cwd: new URL('..', import.meta.url).pathname });
  const o2 = JSON.parse(allowed.stdout.trim().split('\n').pop());
  assert.equal(o2.status.enabled, true); assert.ok(!o2.status.roles.includes('admin')); assert.equal(o2.adminLogin, 404); assert.equal(o2.donorLogin, 200); assert.equal(o2.passwordLogin, 403);
});
