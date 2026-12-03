import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthShell from '../features/auth/AuthShell';
import { fieldErrors } from '../features/auth/errors';
import { Input, Select, Button, Checkbox } from '../components/common/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDistricts } from '../hooks/useDistricts';
import { errMsg } from '../services/api';
import { BLOOD_GROUPS, SPECIALTIES, GENDERS, toInputDate } from '../utils/constants';

const maxDob = () => { const d = new Date(); d.setFullYear(d.getFullYear() - 18); return toInputDate(d); };

export default function Register() {
  const { register } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const { names } = useDistricts();
  const [f, setF] = useState({ role: 'donor', name: '', email: '', phone: '', password: '', bloodGroup: '', gender: '', dateOfBirth: '', district: '', city: '', consentToContact: true, specialty: '', hospitalName: '', address: '', experienceYears: '', consultationFee: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const districtOptions = names.map((n) => ({ value: n, label: n }));

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErrors({});
    const { role, name, email, phone, password } = f;
    const payload = { role, name, email, phone, password };
    if (role === 'donor') payload.donor = { bloodGroup: f.bloodGroup, gender: f.gender || undefined, dateOfBirth: f.dateOfBirth, district: f.district, city: f.city, state: 'Tamil Nadu', consentToContact: f.consentToContact, isAvailable: true };
    if (role === 'doctor') payload.doctor = { specialty: f.specialty, hospitalName: f.hospitalName, district: f.district, city: f.city, address: f.address, experienceYears: Number(f.experienceYears), consultationFee: Number(f.consultationFee), availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], timings: '10:00 AM - 1:00 PM' };
    try { await register(payload); toast.success('Account created!'); nav('/dashboard'); }
    catch (err) { setErrors(fieldErrors(err)); toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  return (
    <AuthShell title="Create your account" subtitle="Join the Tamil Nadu donor network" footer={<>Already registered? <Link className="font-semibold text-brand" to="/login">Log in</Link></>}>
      <form onSubmit={submit} className="space-y-4">
        <Select label="I am a" value={f.role} onChange={set('role')} options={[{ value: 'donor', label: 'Blood donor' }, { value: 'seeker', label: 'Patient / blood requester' }, { value: 'doctor', label: 'Doctor' }, { value: 'hospital', label: 'Hospital / organisation (needs admin approval)' }]} />
        <Input label="Full name" value={f.name} onChange={set('name')} error={errors.name} required />
        <Input label="Email" type="email" value={f.email} onChange={set('email')} error={errors.email} required />
        <Input label="Mobile number" value={f.phone} onChange={set('phone')} error={errors.phone} required placeholder="+91 98765 43210" />
        <Input label="Password" type="password" value={f.password} onChange={set('password')} error={errors.password} hint="At least 8 characters with a letter and a number." required />
        {f.role === 'donor' && (
          <div className="space-y-4 rounded-xl bg-slate-50 p-4">
            <div className="grid grid-cols-2 gap-3">
              <Select label="Blood group" value={f.bloodGroup} onChange={set('bloodGroup')} placeholder="Select" options={BLOOD_GROUPS} error={errors.bloodGroup} required />
              <Select label="Gender" value={f.gender} onChange={set('gender')} placeholder="Select" options={GENDERS} error={errors.gender} />
            </div>
            <Input label="Date of birth (private)" type="date" max={maxDob()} value={f.dateOfBirth} onChange={set('dateOfBirth')} error={errors.dateOfBirth} hint="You must be 18 or older. Never shown publicly." required />
            <Select label="District" value={f.district} onChange={set('district')} placeholder="Select district" options={districtOptions} error={errors.district} required />
            <Input label="City / town" value={f.city} onChange={set('city')} error={errors.city} required />
            <Checkbox checked={f.consentToContact} onChange={(e) => setF({ ...f, consentToContact: e.target.checked })} label="List me in the donor directory so patients can send me contact requests. My phone and email stay hidden until I accept." />
          </div>
        )}
        {f.role === 'doctor' && (
          <div className="space-y-4 rounded-xl bg-slate-50 p-4">
            <Select label="Specialty" value={f.specialty} onChange={set('specialty')} placeholder="Select" options={SPECIALTIES} error={errors.specialty} required />
            <Input label="Hospital / clinic" value={f.hospitalName} onChange={set('hospitalName')} error={errors.hospitalName} required />
            <Select label="District" value={f.district} onChange={set('district')} placeholder="Select district" options={districtOptions} error={errors.district} required />
            <Input label="City / town" value={f.city} onChange={set('city')} error={errors.city} required />
            <Input label="Clinic address" value={f.address} onChange={set('address')} error={errors.address} required />
            <div className="grid grid-cols-2 gap-3"><Input label="Experience (years)" type="number" min="0" max="60" value={f.experienceYears} onChange={set('experienceYears')} error={errors.experienceYears} required /><Input label="Consultation fee (₹)" type="number" min="0" value={f.consultationFee} onChange={set('consultationFee')} error={errors.consultationFee} required /></div>
            <p className="text-xs text-slate-500">You can set your available days and time slots from your dashboard. An administrator verifies doctor profiles.</p>
          </div>
        )}
        <Button type="submit" loading={busy} className="w-full">Create account</Button>
      </form>
    </AuthShell>
  );
}
