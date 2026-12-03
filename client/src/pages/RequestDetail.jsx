import { useParams, Link } from 'react-router-dom';
import { Hospital, MapPin, CalendarDays, Droplets, Phone } from 'lucide-react';
import { useState } from 'react';
import { useFetch } from '../hooks/useFetch';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api, { errMsg } from '../services/api';
import { Spinner, ErrorState, StatusBadge, Button, Notice, ConfirmDialog } from '../components/common/ui';
import { fmtDate, MEDICAL_DISCLAIMER } from '../utils/constants';

export default function RequestDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const { data: r, loading, error, reload } = useFetch(`/requests/${id}`);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  const respond = async () => {
    setBusy(true);
    try { await api.post(`/requests/${id}/respond`, {}); toast.success('Thank you! The requester can now see your contact details.'); setConfirm(false); reload(); }
    catch (e) { toast.error(errMsg(e)); setConfirm(false); } finally { setBusy(false); }
  };
  if (loading) return <Spinner className="py-32" />;
  if (error) return <div className="container-page py-16"><ErrorState message={error} /></div>;
  return (
    <div className="container-page max-w-3xl space-y-5 py-10">
      <Link to="/requests" className="text-sm text-brand">← All requests</Link>
      <div className="card space-y-4">
        <div className="flex items-start justify-between"><div className="flex gap-2"><StatusBadge status={r.urgency} /><StatusBadge status={r.status} /></div><span className="grid h-14 w-14 place-items-center rounded-xl bg-brand font-display text-xl font-extrabold text-white">{r.bloodGroup}</span></div>
        <h1 className="flex items-center gap-2 text-2xl font-bold"><Hospital className="h-6 w-6 text-slate-400" />{r.hospitalName}</h1>
        <ul className="space-y-2 text-slate-700">
          <li className="flex items-center gap-2"><MapPin className="h-4 w-4" />{r.hospitalLocation ? `${r.hospitalLocation}, ` : ''}{r.city}, {r.district}</li>
          <li className="flex items-center gap-2"><CalendarDays className="h-4 w-4" />Needed by {fmtDate(r.requiredDate)}</li>
          <li className="flex items-center gap-2"><Droplets className="h-4 w-4" />{r.unitsRequested} unit(s)</li>
        </ul>
        {r.description && <p className="text-sm text-slate-600">{r.description}</p>}
        {r.contactPhone ? <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm"><Phone className="h-4 w-4" />Contact: {r.contactName || 'Requester'} · <a className="font-semibold" href={`tel:${r.contactPhone}`}>{r.contactPhone}</a></div> : <Notice>Contact details are hidden to protect privacy and shown only to donors who choose to respond.</Notice>}
        <Notice tone="amber">{MEDICAL_DISCLAIMER}</Notice>
        {r.status === 'Active' && user?.role === 'donor' && !r.contactPhone && <Button onClick={() => setConfirm(true)}>I can help (share my contact)</Button>}
        {r.status === 'Active' && !user && <Link to="/login" className="btn btn-primary">Log in as a donor to respond</Link>}
      </div>
      <ConfirmDialog open={confirm} loading={busy} onConfirm={respond} onClose={() => setConfirm(false)} title="Respond to this request?" message="Your name, phone and email will be shared with the requester. This does not confirm a donation; hospital staff must check your suitability." confirmLabel="Yes, share my contact" />
    </div>
  );
}
