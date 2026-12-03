import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FlaskConical } from 'lucide-react';
import AuthShell from '../features/auth/AuthShell';
import { Input, Button } from '../components/common/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api, { errMsg } from '../services/api';

const ROLE_LABELS = { donor: 'Donor', patient: 'Patient', doctor: 'Doctor', admin: 'Admin' };

export default function Login() {
  const { login, demoLogin } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const loc = useLocation();
  const [f, setF] = useState({ email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [demo, setDemo] = useState({ enabled: false, roles: [] });
  const [demoBusy, setDemoBusy] = useState('');

  useEffect(() => { api.get('/auth/demo-status').then((r) => setDemo(r.data.data)).catch(() => {}); }, []);

  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    try { await login(f.email, f.password); toast.success('Welcome back!'); nav(loc.state?.from || '/dashboard', { replace: true }); }
    catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  const runDemo = async (role) => {
    setDemoBusy(role);
    try { await demoLogin(role); toast.success(`Logged in with the demo ${ROLE_LABELS[role]} account`); nav('/dashboard', { replace: true }); }
    catch (err) { toast.error(errMsg(err)); } finally { setDemoBusy(''); }
  };
  return (
    <AuthShell title="Welcome back" subtitle="Log in to your DonateLife account" footer={<>New here? <Link className="font-semibold text-brand" to="/register">Create an account</Link></>}>
      <form onSubmit={submit} className="space-y-4">
        <Input label="Email" type="email" autoComplete="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <Input label="Password" type="password" autoComplete="current-password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        <div className="text-right"><Link to="/forgot-password" className="text-sm text-brand">Forgot password?</Link></div>
        <Button type="submit" loading={busy} className="w-full">Log in</Button>
      </form>
      {demo.enabled && (
        <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-amber-900"><FlaskConical className="h-4 w-4" />Demo Login</p>
          <p className="mt-1 text-xs text-amber-800">One click, no signup. Uses fictional demo accounts for testing only.</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {demo.roles.map((r) => <Button key={r} variant="outline" size="sm" loading={demoBusy === r} disabled={!!demoBusy} onClick={() => runDemo(r)}>Demo {ROLE_LABELS[r]}</Button>)}
          </div>
        </div>
      )}
    </AuthShell>
  );
}
