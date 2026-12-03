import { useState } from 'react';
import api, { errMsg } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { fieldErrors } from '../auth/errors';
import { Input, Select, Textarea, Button, Notice } from '../../components/common/ui';
import { BLOOD_GROUPS, URGENCY, toInputDate } from '../../utils/constants';
import { useDistricts } from '../../hooks/useDistricts';

const empty = { patientRef: '', bloodGroup: '', hospitalName: '', hospitalLocation: '', city: '', district: '', state: 'Tamil Nadu', unitsRequested: 1, requiredDate: '', urgency: 'Normal', contactName: '', contactPhone: '', description: '' };

export default function RequestForm({ onDone, autoApproved }) {
  const toast = useToast();
  const { names } = useDistricts();
  const [f, setF] = useState(empty);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErrors({});
    const body = Object.fromEntries(Object.entries(f).filter(([, v]) => v !== ''));
    try {
      await api.post('/requests', { ...body, unitsRequested: Number(f.unitsRequested) });
      toast.success(autoApproved ? 'Request published.' : 'Request submitted for administrator review.');
      setF(empty); onDone?.();
    } catch (err) { setErrors(fieldErrors(err)); toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="card space-y-5">
      <h3 className="text-lg font-bold">Submit a blood request</h3>
      <Notice tone="amber">Only post real needs. Use a reference or initials for the patient, never full medical details. {autoApproved ? '' : 'Requests are reviewed by an administrator before they appear publicly.'}</Notice>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Patient reference (optional)" value={f.patientRef} onChange={set('patientRef')} placeholder="e.g. initials or ward number" error={errors.patientRef} />
        <Select label="Required blood group" required value={f.bloodGroup} onChange={set('bloodGroup')} placeholder="Select" options={BLOOD_GROUPS} error={errors.bloodGroup} />
        <Input label="Hospital name" required value={f.hospitalName} onChange={set('hospitalName')} error={errors.hospitalName} />
        <Input label="Hospital location / area" value={f.hospitalLocation} onChange={set('hospitalLocation')} error={errors.hospitalLocation} />
        <Select label="District" required value={f.district} onChange={set('district')} placeholder="Select district" options={names} error={errors.district} />
        <Input label="City / town" required value={f.city} onChange={set('city')} error={errors.city} />
        <Input label="Units requested" type="number" min="1" max="20" required value={f.unitsRequested} onChange={set('unitsRequested')} error={errors.unitsRequested} />
        <Input label="Required date" type="date" required min={toInputDate(new Date())} value={f.requiredDate} onChange={set('requiredDate')} error={errors.requiredDate} />
        <Select label="Urgency" value={f.urgency} onChange={set('urgency')} options={URGENCY} />
        <Input label="Contact name" value={f.contactName} onChange={set('contactName')} error={errors.contactName} />
        <Input label="Contact phone" required value={f.contactPhone} onChange={set('contactPhone')} error={errors.contactPhone} />
      </div>
      <Textarea label="Description (optional)" value={f.description} maxLength={600} onChange={set('description')} error={errors.description} />
      <Button type="submit" loading={busy}>Submit request</Button>
    </form>
  );
}
