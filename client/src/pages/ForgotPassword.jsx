import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthShell from '../features/auth/AuthShell';
import { Input, Button, Notice } from '../components/common/ui';
import api, { errMsg } from '../services/api';
import { useToast } from '../context/ToastContext';

export default function ForgotPassword() {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    try { await api.post('/auth/forgot-password', { email }); setDone(true); } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  return (
    <AuthShell title="Forgot password" subtitle="We'll email you a reset link" footer={<Link className="font-semibold text-brand" to="/login">Back to login</Link>}>
      {done ? <Notice>If an account exists for that email, a reset link has been sent. It expires in 30 minutes.</Notice> : (
        <form onSubmit={submit} className="space-y-4"><Input label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /><Button type="submit" loading={busy} className="w-full">Send reset link</Button></form>
      )}
    </AuthShell>
  );
}
