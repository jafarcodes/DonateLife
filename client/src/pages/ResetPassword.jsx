import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AuthShell from '../features/auth/AuthShell';
import { Input, Button, Notice } from '../components/common/ui';
import api, { errMsg } from '../services/api';
import { useToast } from '../context/ToastContext';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const toast = useToast();
  const nav = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (password !== confirm) return toast.error('Passwords do not match');
    setBusy(true);
    try { await api.post('/auth/reset-password', { token, password }); toast.success('Password updated. Please log in.'); nav('/login'); } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  return (
    <AuthShell title="Reset password" footer={<Link className="font-semibold text-brand" to="/login">Back to login</Link>}>
      {!token ? <Notice tone="amber">This reset link is missing its token. Request a new one.</Notice> : (
        <form onSubmit={submit} className="space-y-4">
          <Input label="New password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} hint="At least 8 characters with a letter and a number." />
          <Input label="Confirm password" type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          <Button type="submit" loading={busy} className="w-full">Update password</Button>
        </form>
      )}
    </AuthShell>
  );
}
