import { useState } from 'react';
import { PageHeader, Input, Textarea, Button } from '../components/common/ui';
import api, { errMsg } from '../services/api';
import { useToast } from '../context/ToastContext';

export default function Contact() {
  const toast = useToast();
  const [f, setF] = useState({ name: '', email: '', subject: '', message: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErrors({});
    try { await api.post('/contact', f); toast.success('Message sent. Thank you!'); setF({ name: '', email: '', subject: '', message: '' }); }
    catch (err) { const d = err.response?.data?.details; if (d) setErrors(Object.fromEntries(d.map((x) => [x.field, x.message]))); toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  return (
    <>
      <PageHeader title="Contact us" subtitle="Questions, feedback or issues? Send us a message." />
      <form onSubmit={submit} className="container-page max-w-xl space-y-4 py-10">
        <div className="card space-y-4">
          <Input label="Name" value={f.name} onChange={set('name')} error={errors.name} required />
          <Input label="Email" type="email" value={f.email} onChange={set('email')} error={errors.email} required />
          <Input label="Subject" value={f.subject} onChange={set('subject')} error={errors.subject} required />
          <Textarea label="Message" value={f.message} onChange={set('message')} error={errors.message} required />
          <Button loading={busy} type="submit" className="w-full">Send message</Button>
          <p className="text-xs text-slate-500">For medical emergencies call your local emergency number; do not use this form.</p>
        </div>
      </form>
    </>
  );
}
