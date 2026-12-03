import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Users, Droplet, Activity, CheckCircle2, ShieldQuestion, ClipboardList } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import api, { errMsg } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Tabs from '../../components/common/Tabs';
import DataTable from './DataTable';
import { Spinner, ErrorState, Badge, StatusBadge, Button, ConfirmDialog, Modal, Input, Select, Textarea, EmptyState } from '../../components/common/ui';
import { fmtDate, BLOOD_GROUPS, SPECIALTIES } from '../../utils/constants';
import { useDistricts } from '../../hooks/useDistricts';

const COLORS = ['#C91F32', '#172235', '#E0485A', '#64748b', '#f59e0b', '#10b981', '#0ea5e9', '#a855f7'];

function Overview() {
  const stats = useFetch('/admin/dashboard');
  const an = useFetch('/analytics/overview');
  if (stats.loading || an.loading) return <Spinner className="py-16" />;
  if (stats.error || an.error) return <ErrorState message={stats.error || an.error} onRetry={() => { stats.reload(); an.reload(); }} />;
  const s = stats.data; const a = an.data;
  const cards = [[Users, 'Total users', s.users], [Droplet, 'Donors', s.donors], [Activity, 'Active requests', s.activeRequests], [CheckCircle2, 'Fulfilled', s.fulfilled], [Users, 'Doctors', s.doctors], [ShieldQuestion, 'Pending verification', s.pendingVerification], [ClipboardList, 'Pending donations', s.pendingDonations]];
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 xl:grid-cols-7">{cards.map(([Icon, l, v]) => <div key={l} className="card p-4"><Icon className="mb-2 h-5 w-5 text-brand" /><p className="font-display text-2xl font-extrabold">{v}</p><p className="text-xs text-slate-500">{l}</p></div>)}</div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card"><h4 className="mb-3 font-bold">Donors by blood group</h4>{a.donorsByGroup.length ? <ResponsiveContainer width="100%" height={250}><BarChart data={a.donorsByGroup}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="value" fill="#C91F32" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer> : <EmptyState title="No donor data" />}</div>
        <div className="card"><h4 className="mb-3 font-bold">Requests by status</h4>{a.requestsByStatus.length ? <ResponsiveContainer width="100%" height={250}><PieChart><Pie data={a.requestsByStatus} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3}>{a.requestsByStatus.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip /><Legend /></PieChart></ResponsiveContainer> : <EmptyState title="No requests yet" />}</div>
        <div className="card lg:col-span-2"><h4 className="mb-3 font-bold">Requests per month (last 6 months)</h4>{a.monthlyRequests.length ? <ResponsiveContainer width="100%" height={250}><LineChart data={a.monthlyRequests}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" /><YAxis allowDecimals={false} /><Tooltip /><Line type="monotone" dataKey="requests" stroke="#172235" strokeWidth={3} /></LineChart></ResponsiveContainer> : <EmptyState title="No data yet" />}</div>
      </div>
    </div>
  );
}

function useAction() {
  const toast = useToast();
  return async (fn, ok, after) => { try { await fn(); toast.success(ok); after?.(); } catch (e) { toast.error(errMsg(e)); } };
}

function UsersTab() {
  const run = useAction();
  const [confirm, setConfirm] = useState(null);
  const columns = [
    { header: 'Name', render: (u) => <div><p className="font-medium">{u.name}</p><p className="text-xs text-slate-400">{u.email}</p></div> },
    { header: 'Role', render: (u) => <span className="capitalize">{u.role}</span> },
    { header: 'Account', render: (u) => <StatusBadge status={u.status} /> },
    { header: 'Verification', render: (u) => u.role === 'donor' ? <StatusBadge status={u.donor?.verificationStatus || 'unverified'} /> : u.role === 'hospital' ? <StatusBadge status={u.isApproved ? 'verified' : 'pending'} /> : '—' },
    { header: 'Actions', render: (u, reload) => (
      <div className="flex flex-wrap gap-1">
        {['donor', 'hospital'].includes(u.role) && <Button size="sm" onClick={() => run(() => api.patch(`/admin/users/${u.id || u._id}/verify`, { status: 'verified' }), 'Verified', reload)}>Verify</Button>}
        {u.role !== 'admin' && <Button size="sm" variant="danger" onClick={() => setConfirm({ u, reload })}>{u.status === 'active' ? 'Suspend' : 'Reactivate'}</Button>}
      </div>) },
  ];
  return (
    <>
      <DataTable url="/admin/users" columns={columns} search filters={[{ key: 'role', label: 'All roles', options: ['donor', 'seeker', 'hospital', 'admin'] }, { key: 'status', label: 'Any status', options: ['active', 'suspended'] }]} />
      <ConfirmDialog open={!!confirm} danger onClose={() => setConfirm(null)} title={confirm?.u.status === 'active' ? 'Suspend account?' : 'Reactivate account?'} message={`${confirm?.u.name} will ${confirm?.u.status === 'active' ? 'be unable to log in' : 'regain access'}.`}
        onConfirm={() => run(() => api.patch(`/admin/users/${confirm.u._id}/suspend`, { suspended: confirm.u.status === 'active' }), 'Updated', () => { confirm.reload(); setConfirm(null); })} />
    </>
  );
}

function RequestsTab() {
  const run = useAction();
  const { names } = useDistricts();
  const [note, setNote] = useState(null);
  const [text, setText] = useState('');
  const setStatus = (r, status, reload, adminNote) => run(() => api.patch(`/requests/${r._id}/status`, { status, adminNote }), `Request ${status}`, reload);
  const columns = [
    { header: 'Blood', render: (r) => <span className="font-bold text-brand">{r.bloodGroup}</span> },
    { header: 'Hospital', render: (r) => <div>{r.hospitalName}<p className="text-xs text-slate-400">{r.city}, {r.district}</p></div> },
    { header: 'By', render: (r) => r.requester?.name || '—' },
    { header: 'Needed', render: (r) => fmtDate(r.requiredDate) },
    { header: 'Urgency', render: (r) => <StatusBadge status={r.urgency} /> },
    { header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    { header: 'Actions', render: (r, reload) => (
      <div className="flex flex-wrap gap-1">
        {r.status === 'Pending' && <Button size="sm" variant="outline" onClick={() => setStatus(r, 'Under Review', reload)}>Review</Button>}
        {['Pending', 'Under Review'].includes(r.status) && <Button size="sm" onClick={() => setStatus(r, 'Active', reload)}>Approve</Button>}
        {['Pending', 'Under Review'].includes(r.status) && <Button size="sm" variant="danger" onClick={() => { setNote({ r, reload }); setText(''); }}>Reject</Button>}
        {r.status === 'Active' && <Button size="sm" variant="outline" onClick={() => setStatus(r, 'Fulfilled', reload)}>Fulfilled</Button>}
      </div>) },
  ];
  return (
    <>
      <DataTable url="/admin/requests" columns={columns} search filters={[{ key: 'district', label: 'All districts', options: names }, { key: 'status', label: 'Any status', options: ['Pending', 'Under Review', 'Active', 'Fulfilled', 'Cancelled', 'Rejected'] }, { key: 'urgency', label: 'Any urgency', options: ['Normal', 'Urgent', 'Emergency'] }]} />
      <Modal open={!!note} onClose={() => setNote(null)} title="Reject request"><Textarea label="Reason (shown to requester)" value={text} onChange={(e) => setText(e.target.value)} />
        <div className="mt-4 flex justify-end gap-2"><Button variant="outline" onClick={() => setNote(null)}>Cancel</Button><Button onClick={async () => { await setStatus(note.r, 'Rejected', note.reload, text || undefined); setNote(null); }}>Reject</Button></div></Modal>
    </>
  );
}

function DonationsTab() {
  const run = useAction();
  const columns = [
    { header: 'Donor', render: (d) => <div>{d.donor?.name}<p className="text-xs text-slate-400">{d.donor?.email}</p></div> },
    { header: 'Place', render: (d) => d.hospitalName }, { header: 'Date', render: (d) => fmtDate(d.donationDate) },
    { header: 'Status', render: (d) => <StatusBadge status={d.status} /> },
    { header: 'Actions', render: (d, reload) => d.status === 'pending' ? <div className="flex gap-1"><Button size="sm" onClick={() => run(() => api.patch(`/admin/donations/${d._id}/verify`, { status: 'verified' }), 'Verified', reload)}>Verify</Button><Button size="sm" variant="danger" onClick={() => run(() => api.patch(`/admin/donations/${d._id}/verify`, { status: 'rejected' }), 'Rejected', reload)}>Reject</Button></div> : '—' },
  ];
  return <DataTable url="/admin/donations" columns={columns} filters={[{ key: 'status', label: 'Any status', options: ['pending', 'verified', 'rejected'] }]} />;
}

function ComplaintsTab() {
  const run = useAction();
  const [sel, setSel] = useState(null);
  const [resp, setResp] = useState({ status: 'in_progress', adminResponse: '' });
  const columns = [
    { header: 'From', render: (c) => c.user?.name || c.name || '—' }, { header: 'Type', render: (c) => <span className="capitalize">{c.category}</span> },
    { header: 'Subject', render: (c) => <div><p className="font-medium">{c.subject}</p><p className="max-w-xs truncate text-xs text-slate-400">{c.message}</p></div> },
    { header: 'Status', render: (c) => <StatusBadge status={c.status} /> },
    { header: 'Actions', render: (c, reload) => <Button size="sm" variant="outline" onClick={() => { setSel({ c, reload }); setResp({ status: c.status, adminResponse: c.adminResponse || '' }); }}>Respond</Button> },
  ];
  return (
    <>
      <DataTable url="/admin/complaints" columns={columns} filters={[{ key: 'status', label: 'Any status', options: ['open', 'in_progress', 'resolved'] }]} />
      <Modal open={!!sel} onClose={() => setSel(null)} title="Respond">
        <p className="mb-3 text-sm text-slate-600">{sel?.c.message}</p>
        <Select label="Status" value={resp.status} onChange={(e) => setResp({ ...resp, status: e.target.value })} options={['open', 'in_progress', 'resolved']} />
        <div className="mt-3"><Textarea label="Response" value={resp.adminResponse} onChange={(e) => setResp({ ...resp, adminResponse: e.target.value })} /></div>
        <div className="mt-4 flex justify-end gap-2"><Button variant="outline" onClick={() => setSel(null)}>Cancel</Button><Button onClick={() => run(() => api.patch(`/admin/complaints/${sel.c._id}`, { status: resp.status, adminResponse: resp.adminResponse || undefined }), 'Saved', () => { sel.reload(); setSel(null); })}>Save</Button></div>
      </Modal>
    </>
  );
}

function HospitalsTab() {
  const run = useAction();
  const [key, setKey] = useState(0);
  const [f, setF] = useState({ name: '', city: '', district: '', state: 'Tamil Nadu', phone: '' });
  const [del, setDel] = useState(null);
  const columns = [
    { header: 'Name', render: (h) => h.name }, { header: 'Location', render: (h) => `${h.city}, ${h.district}` }, { header: 'Phone', render: (h) => h.phone || '—' },
    { header: 'Actions', render: (h) => <Button size="sm" variant="danger" onClick={() => setDel(h)}>Delete</Button> },
  ];
  const add = (e) => { e.preventDefault(); run(() => api.post('/admin/hospitals', Object.fromEntries(Object.entries(f).filter(([, v]) => v))), 'Hospital added', () => { setF({ name: '', city: '', district: '', state: 'Tamil Nadu', phone: '' }); setKey((k) => k + 1); }); };
  return (
    <div className="space-y-5">
      <form onSubmit={add} className="card grid items-end gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Input label="Name" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /><Input label="City" required value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} />
        <Input label="District" required value={f.district} onChange={(e) => setF({ ...f, district: e.target.value })} /><Input label="State" required value={f.state} onChange={(e) => setF({ ...f, state: e.target.value })} />
        <Input label="Phone" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /><Button type="submit">Add hospital</Button>
      </form>
      <HospitalList key={key} columns={columns} />
      <ConfirmDialog open={!!del} danger onClose={() => setDel(null)} title="Delete hospital?" message={`${del?.name} will be removed.`} onConfirm={() => run(() => api.delete(`/admin/hospitals/${del._id}`), 'Deleted', () => { setDel(null); setKey((k) => k + 1); })} />
    </div>
  );
}
function HospitalList({ columns }) {
  const { data, loading, error, reload } = useFetch('/admin/hospitals');
  if (loading) return <Spinner />; if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data.length) return <EmptyState title="No hospitals yet" />;
  return <div className="card overflow-x-auto p-0"><table className="w-full"><thead className="bg-slate-50"><tr>{columns.map((c) => <th key={c.header} className="th">{c.header}</th>)}</tr></thead><tbody className="divide-y">{data.map((h) => <tr key={h._id}>{columns.map((c) => <td key={c.header} className="td">{c.render(h)}</td>)}</tr>)}</tbody></table></div>;
}

function NotificationsTab() {
  const columns = [
    { header: 'To', render: (n) => `${n.user?.name || '—'} (${n.user?.role || ''})` }, { header: 'Type', render: (n) => n.type }, { header: 'Title', render: (n) => n.title },
    { header: 'Email', render: (n) => (n.emailSent ? 'sent' : '—') }, { header: 'Read', render: (n) => (n.read ? 'yes' : 'no') }, { header: 'Sent', render: (n) => fmtDate(n.createdAt) },
  ];
  return <DataTable url="/admin/notifications" columns={columns} />;
}

const DEMO_FILTER = { key: 'demo', label: 'Demo + real', options: [{ value: 'true', label: 'Demo only' }, { value: 'false', label: 'Real only' }] };

function DonorsTab() {
  const run = useAction();
  const { names } = useDistricts();
  const columns = [
    { header: 'Donor', render: (d) => <div><p className="font-medium">{d.name} {d.isDemo && <Badge tone="amber">Demo</Badge>}</p><p className="text-xs text-slate-400">{d.email}</p></div> },
    { header: 'Blood', render: (d) => <span className="font-bold text-brand">{d.bloodGroup}</span> },
    { header: 'Location', render: (d) => <div>{d.city}<p className="text-xs text-slate-400">{d.district}</p></div> },
    { header: 'Age / gender', render: (d) => `${d.age ?? '—'} / ${d.gender ? d.gender.replace(/_/g, ' ') : '—'}` },
    { header: 'Available', render: (d) => (d.isAvailable ? 'Yes' : 'No') },
    { header: 'Verification', render: (d) => <StatusBadge status={d.verificationStatus} /> },
    { header: 'Account', render: (d) => <StatusBadge status={d.accountStatus} /> },
    { header: 'Actions', render: (d, reload) => (
      <div className="flex flex-wrap gap-1">
        {d.verificationStatus !== 'verified' && <Button size="sm" onClick={() => run(() => api.patch(`/admin/users/${d.userId}/verify`, { status: 'verified' }), 'Donor verified', reload)}>Verify</Button>}
        <Button size="sm" variant="danger" onClick={() => run(() => api.patch(`/admin/users/${d.userId}/suspend`, { suspended: d.accountStatus === 'active' }), d.accountStatus === 'active' ? 'Deactivated' : 'Reactivated', reload)}>{d.accountStatus === 'active' ? 'Deactivate' : 'Reactivate'}</Button>
      </div>) },
  ];
  return <DataTable url="/admin/donors" columns={columns} search filters={[{ key: 'district', label: 'All districts', options: names }, { key: 'bloodGroup', label: 'Any blood group', options: BLOOD_GROUPS }, { key: 'verification', label: 'Any verification', options: ['verified', 'pending', 'unverified', 'rejected'] }, DEMO_FILTER, { key: 'sort', label: 'Sort', options: [{ value: 'name', label: 'Name (A–Z)' }, { value: 'newest', label: 'Recently updated' }] }]} />;
}

function DoctorsTab() {
  const run = useAction();
  const { names } = useDistricts();
  const columns = [
    { header: 'Doctor', render: (d) => <div><p className="font-medium">{d.name} {d.isDemo && <Badge tone="amber">Demo</Badge>}</p><p className="text-xs text-slate-400">{d.hospitalName}</p></div> },
    { header: 'Specialty', render: (d) => d.specialty },
    { header: 'Location', render: (d) => <div>{d.city}<p className="text-xs text-slate-400">{d.district}</p></div> },
    { header: 'Exp / fee', render: (d) => `${d.experienceYears} yrs / ₹${d.consultationFee}` },
    { header: 'Verified', render: (d) => <StatusBadge status={d.isVerified ? 'verified' : 'pending'} /> },
    { header: 'Listing', render: (d) => <StatusBadge status={d.isActive ? 'active' : 'suspended'} /> },
    { header: 'Actions', render: (d, reload) => (
      <div className="flex flex-wrap gap-1">
        <Button size="sm" variant="outline" onClick={() => run(() => api.patch(`/admin/doctors/${d._id}/verify`, { verified: !d.isVerified }), d.isVerified ? 'Verification removed' : 'Doctor verified', reload)}>{d.isVerified ? 'Unverify' : 'Verify'}</Button>
        <Button size="sm" variant="danger" onClick={() => run(() => api.patch(`/admin/doctors/${d._id}/active`, { active: !d.isActive }), d.isActive ? 'Deactivated' : 'Reactivated', reload)}>{d.isActive ? 'Deactivate' : 'Reactivate'}</Button>
      </div>) },
  ];
  return <DataTable url="/admin/doctors" columns={columns} search filters={[{ key: 'district', label: 'All districts', options: names }, { key: 'specialty', label: 'Any specialty', options: SPECIALTIES }, { key: 'active', label: 'Any listing', options: [{ value: 'true', label: 'Active' }, { value: 'false', label: 'Deactivated' }] }, DEMO_FILTER]} />;
}

function DistrictsTab() {
  const { data, loading, error, reload } = useFetch('/admin/districts');
  if (loading) return <Spinner className="py-10" />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const tot = (k) => data.reduce((a, d) => a + d[k], 0);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[['Districts', data.length], ['Total donors', tot('donors')], ['Total doctors', tot('doctors')], ['Active requests', tot('activeRequests')]].map(([l, v]) => <div key={l} className="card p-4"><p className="font-display text-2xl font-extrabold">{v}</p><p className="text-xs text-slate-500">{l}</p></div>)}
      </div>
      <div className="card overflow-x-auto p-0">
        <table className="w-full"><thead className="bg-slate-50"><tr>{['District', 'Donors', '(demo / real)', 'Doctors', '(demo / real)', 'Active requests'].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
          <tbody className="divide-y">{data.map((d) => <tr key={d.name} className="hover:bg-slate-50"><td className="td font-medium">{d.name}</td><td className="td">{d.donors}</td><td className="td text-slate-500">{d.demoDonors} / {d.realDonors}</td><td className="td">{d.doctors}</td><td className="td text-slate-500">{d.demoDoctors} / {d.realDoctors}</td><td className="td">{d.activeRequests}</td></tr>)}</tbody></table>
      </div>
    </div>
  );
}

function DemoTab() {
  const run = useAction();
  const { data, loading, error, reload } = useFetch('/admin/demo');
  const [confirm, setConfirm] = useState(null);
  if (loading) return <Spinner className="py-10" />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{[['Demo users', data.users], ['Demo donors', data.donors], ['Demo doctors', data.doctors], ['Demo requests', data.requests]].map(([l, v]) => <div key={l} className="card p-4"><p className="font-display text-2xl font-extrabold">{v}</p><p className="text-xs text-slate-500">{l}</p></div>)}</div>
      <div className="card space-y-3">
        <h3 className="font-bold">Manage demo data</h3>
        <p className="text-sm text-slate-600">Hide or show every fictional demo profile at once. Real users are never touched, and the demo login accounts stay active. Currently hidden: {data.hiddenUsers} demo users, {data.hiddenDoctors} demo doctors.</p>
        <div className="flex gap-2"><Button variant="danger" onClick={() => setConfirm(false)}>Hide all demo profiles</Button><Button onClick={() => setConfirm(true)}>Show all demo profiles</Button></div>
        <p className="text-xs text-slate-500">To re-create or refresh demo data, run <code>npm run seed</code> on the server.</p>
      </div>
      <ConfirmDialog open={confirm !== null} onClose={() => setConfirm(null)} title={confirm ? 'Show demo profiles?' : 'Hide demo profiles?'} message={confirm ? 'All demo donors and doctors will appear in public searches again.' : 'All demo donors and doctors will disappear from public searches. You can show them again at any time.'} onConfirm={() => run(() => api.patch('/admin/demo/active', { active: confirm }), 'Demo data updated', () => { setConfirm(null); reload(); })} />
    </div>
  );
}

export default function AdminDashboard() {
  return <Tabs tabs={[['Overview', <Overview key="o" />], ['Districts', <DistrictsTab key="di" />], ['Donors', <DonorsTab key="dn" />], ['Doctors', <DoctorsTab key="dc" />], ['Users', <UsersTab key="u" />], ['Requests', <RequestsTab key="r" />], ['Donations', <DonationsTab key="d" />], ['Complaints', <ComplaintsTab key="c" />], ['Hospitals', <HospitalsTab key="h" />], ['Demo data', <DemoTab key="dm" />], ['Notifications', <NotificationsTab key="n" />]]} />;
}
