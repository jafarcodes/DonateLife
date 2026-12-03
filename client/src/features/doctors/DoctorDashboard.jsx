import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useFetch } from '../../hooks/useFetch';
import { useDistricts } from '../../hooks/useDistricts';
import api, { errMsg } from '../../services/api';
import { fieldErrors } from '../auth/errors';
import Tabs from '../../components/common/Tabs';
import RequestCard from '../../components/cards/RequestCard';
import { Input, Select, Button, Checkbox, Spinner, EmptyState, ErrorState, Notice, Badge } from '../../components/common/ui';
import { SPECIALTIES, DAYS } from '../../utils/constants';

function DistrictRequests() {
  const { doctor } = useAuth();
  const { data, loading, error, reload } = useFetch('/requests', { district: doctor?.district, limit: 9 }, { enabled: !!doctor });
  if (!doctor) return <EmptyState title="Doctor profile not found" />;
  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  return !data?.length ? <EmptyState title={`No active blood requests in ${doctor.district}`} action={<Link to="/requests" className="btn btn-outline btn-sm">Browse all requests</Link>} /> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{data.map((r) => <RequestCard key={r._id} request={r} />)}</div>;
}

function Availability() {
  const { doctor, refresh } = useAuth();
  const toast = useToast();
  const [f, setF] = useState({ isAvailable: doctor.isAvailable, availableDays: doctor.availableDays || [], timings: doctor.timings || '' });
  const [busy, setBusy] = useState(false);
  const toggleDay = (d) => setF({ ...f, availableDays: f.availableDays.includes(d) ? f.availableDays.filter((x) => x !== d) : [...f.availableDays, d] });
  const save = async (e) => {
    e.preventDefault(); setBusy(true);
    try { await api.patch('/doctors/availability', f); await refresh(); toast.success('Availability updated'); } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={save} className="card max-w-xl space-y-5">
      <h3 className="text-lg font-bold">Manage availability</h3>
      <Checkbox checked={f.isAvailable} onChange={(e) => setF({ ...f, isAvailable: e.target.checked })} label="I am currently accepting patients" />
      <div><p className="label">Available days</p><div className="flex flex-wrap gap-3">{DAYS.map((d) => <Checkbox key={d} checked={f.availableDays.includes(d)} onChange={() => toggleDay(d)} label={d} />)}</div></div>
      <Input label="Time slots" value={f.timings} onChange={(e) => setF({ ...f, timings: e.target.value })} placeholder="10:00 AM - 1:00 PM, 5:00 PM - 8:00 PM" />
      <Button type="submit" loading={busy}>Save availability</Button>
    </form>
  );
}

function ProfileForm() {
  const { doctor, refresh } = useAuth();
  const toast = useToast();
  const { names } = useDistricts();
  const [f, setF] = useState({ specialty: doctor.specialty, hospitalName: doctor.hospitalName, district: doctor.district, city: doctor.city, address: doctor.address, experienceYears: doctor.experienceYears, consultationFee: doctor.consultationFee });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = async (e) => {
    e.preventDefault(); setBusy(true); setErrors({});
    try { await api.put('/doctors/profile', { ...f, experienceYears: Number(f.experienceYears), consultationFee: Number(f.consultationFee) }); await refresh(); toast.success('Profile saved'); }
    catch (err) { setErrors(fieldErrors(err)); toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={save} className="card space-y-4">
      <h3 className="text-lg font-bold">Doctor profile</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label="Specialty" value={f.specialty} onChange={set('specialty')} options={SPECIALTIES} error={errors.specialty} />
        <Input label="Hospital / clinic" value={f.hospitalName} onChange={set('hospitalName')} error={errors.hospitalName} required />
        <Select label="District" value={f.district} onChange={set('district')} options={names} error={errors.district} />
        <Input label="City / town" value={f.city} onChange={set('city')} error={errors.city} required />
        <Input label="Clinic address" value={f.address} onChange={set('address')} error={errors.address} required />
        <Input label="Experience (years)" type="number" min="0" value={f.experienceYears} onChange={set('experienceYears')} error={errors.experienceYears} />
        <Input label="Consultation fee (₹)" type="number" min="0" value={f.consultationFee} onChange={set('consultationFee')} error={errors.consultationFee} />
      </div>
      <Button type="submit" loading={busy}>Save changes</Button>
    </form>
  );
}

export default function DoctorDashboard() {
  const { doctor } = useAuth();
  if (!doctor) return <EmptyState title="No doctor profile found for this account" />;
  return (
    <div className="space-y-5">
      <div className="card flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-sm text-slate-500">{doctor.specialty}</p><p className="font-display text-xl font-extrabold">{doctor.name}</p><p className="text-sm text-slate-500">{doctor.hospitalName}, {doctor.city}, {doctor.district}</p></div>
        <div className="flex flex-wrap gap-2">
          <Badge tone={doctor.isVerified ? 'green' : 'amber'}>{doctor.isVerified ? 'Verified' : 'Awaiting admin verification'}</Badge>
          <Badge tone={doctor.isAvailable ? 'green' : 'gray'}>{doctor.isAvailable ? 'Accepting patients' : 'Not accepting patients'}</Badge>
          {doctor.isDemo && <Badge tone="amber">Demo profile</Badge>}
        </div>
      </div>
      {!doctor.isVerified && <Notice>Your profile is listed publicly. A “Verified” badge appears once an administrator verifies it.</Notice>}
      <Tabs tabs={[[`Blood requests in ${doctor.district}`, <DistrictRequests key="r" />], ['Availability', <Availability key="a" />], ['My profile', <ProfileForm key="p" />]]} />
    </div>
  );
}
