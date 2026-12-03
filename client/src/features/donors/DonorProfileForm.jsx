import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import api, { errMsg } from '../../services/api';
import { fieldErrors } from '../auth/errors';
import { Input, Select, Button, Checkbox, StatusBadge, Notice } from '../../components/common/ui';
import { BLOOD_GROUPS, GENDERS, toInputDate } from '../../utils/constants';
import { useDistricts } from '../../hooks/useDistricts';

export default function DonorProfileForm() {
  const { donor, refresh, user } = useAuth();
  const toast = useToast();
  const { names } = useDistricts();
  const [f, setF] = useState({
    bloodGroup: donor?.bloodGroup || '', city: donor?.city || '', district: donor?.district || '', state: donor?.state || 'Tamil Nadu',
    dateOfBirth: toInputDate(donor?.dateOfBirth), gender: donor?.gender || '', address: donor?.address || '', lastDonationDate: toInputDate(donor?.lastDonationDate),
    isAvailable: donor?.isAvailable ?? true, consentToContact: donor?.consentToContact ?? false, showPhone: donor?.showPhone ?? false,
  });
  const [prefs, setPrefs] = useState(user.notificationPrefs || { inApp: true, email: true });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const tick = (k) => (e) => setF({ ...f, [k]: e.target.checked });

  const save = async (e) => {
    e.preventDefault(); setBusy(true); setErrors({});
    const body = { ...f, gender: f.gender || undefined, address: f.address || undefined, dateOfBirth: f.dateOfBirth || undefined, lastDonationDate: f.lastDonationDate || undefined };
    try {
      await (donor ? api.put('/donors/profile', body) : api.post('/donors/profile', body));
      await api.put('/users/profile', { notificationPrefs: prefs });
      await refresh(); toast.success('Profile saved');
    } catch (err) { setErrors(fieldErrors(err)); toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  const share = () => {
    if (!navigator.geolocation) return toast.error('Location is not supported by this browser');
    navigator.geolocation.getCurrentPosition(async (p) => {
      try { await api.put('/donors/profile', { ...f, gender: f.gender || undefined, address: f.address || undefined, dateOfBirth: f.dateOfBirth || undefined, lastDonationDate: f.lastDonationDate || undefined, lat: p.coords.latitude, lng: p.coords.longitude }); await refresh(); toast.success('Approximate location saved (rounded to ~1 km)'); }
      catch (err) { toast.error(errMsg(err)); }
    }, () => toast.error('Location permission denied'));
  };
  const askVerify = async () => { try { await api.post('/donors/verification-request'); await refresh(); toast.success('Verification requested'); } catch (e) { toast.error(errMsg(e)); } };

  return (
    <form onSubmit={save} className="card space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-lg font-bold">Donor profile</h3>{donor && <div className="flex items-center gap-2 text-sm">Verification: <StatusBadge status={donor.verificationStatus} />{['unverified', 'rejected'].includes(donor.verificationStatus) && <Button type="button" variant="outline" size="sm" onClick={askVerify}>Request verification</Button>}</div>}</div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label="Blood group" required value={f.bloodGroup} onChange={set('bloodGroup')} placeholder="Select" options={BLOOD_GROUPS} error={errors.bloodGroup} />
        <Input label="Date of birth (private)" type="date" value={f.dateOfBirth} onChange={set('dateOfBirth')} error={errors.dateOfBirth} hint="Never shown publicly." />
        <Select label="District" required value={f.district} onChange={set('district')} placeholder="Select district" options={names} error={errors.district} />
        <Input label="City / town" required value={f.city} onChange={set('city')} error={errors.city} />
        <Select label="Gender" value={f.gender} onChange={set('gender')} placeholder="Select" options={GENDERS} error={errors.gender} />
        <Input label="Address (private)" value={f.address} onChange={set('address')} error={errors.address} hint="Never shown publicly." />
        <Input label="State" required value={f.state} onChange={set('state')} error={errors.state} />
        <Input label="Last donation date (optional)" type="date" max={toInputDate(new Date())} value={f.lastDonationDate} onChange={set('lastDonationDate')} error={errors.lastDonationDate} />
      </div>
      <div className="space-y-3 rounded-xl bg-slate-50 p-4">
        <Checkbox checked={f.isAvailable} onChange={tick('isAvailable')} label="I am currently available to donate" />
        <Checkbox checked={f.consentToContact} onChange={tick('consentToContact')} label="Show me in the donor directory and allow contact requests" />
        <Checkbox checked={f.showPhone} onChange={tick('showPhone')} label="Share my phone number when I accept a contact request" />
        <Checkbox checked={prefs.inApp} onChange={(e) => setPrefs({ ...prefs, inApp: e.target.checked })} label="In-app notifications" />
        <Checkbox checked={prefs.email} onChange={(e) => setPrefs({ ...prefs, email: e.target.checked })} label="Email notifications" />
      </div>
      {donor && <Notice>Map location: {donor.location ? 'approximate area saved' : 'not set'}. <button type="button" onClick={share} className="font-semibold underline">Use my current approximate location</button> (rounded to ~1 km; exact address is never stored).</Notice>}
      <Button type="submit" loading={busy}>{donor ? 'Save changes' : 'Create donor profile'}</Button>
    </form>
  );
}
