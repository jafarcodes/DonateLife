import { useState } from 'react';
import api, { errMsg } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Input, Textarea, Select, Button } from '../../components/common/ui';

export default function ComplaintForm() {
  const toast = useToast();
  const [f, setF] = useState({ category: 'complaint', subject: '', message: '' });
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    try { await api.post('/complaints', f); toast.success('Complaint submitted. An administrator will review it.'); setF({ category: 'complaint', subject: '', message: '' }); }
    catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="card max-w-xl space-y-4">
      <h3 className="text-lg font-bold">Report a problem</h3>
      <Select label="Type" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} options={[{ value: 'complaint', label: 'Complaint' }, { value: 'abuse', label: 'Report abuse / misuse' }, { value: 'other', label: 'Other' }]} />
      <Input label="Subject" required value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} />
      <Textarea label="Details" required value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} />
      <Button type="submit" loading={busy}>Submit</Button>
    </form>
  );
}
