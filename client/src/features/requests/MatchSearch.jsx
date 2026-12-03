import { useState } from 'react';
import api, { errMsg } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import DonorCard from '../../components/cards/DonorCard';
import { Select, Input, Button, EmptyState, Notice, Modal, Textarea } from '../../components/common/ui';
import { BLOOD_GROUPS, MEDICAL_DISCLAIMER } from '../../utils/constants';

export default function MatchSearch() {
  const toast = useToast();
  const [f, setF] = useState({ bloodGroup: '', city: '', district: '' });
  const [coords, setCoords] = useState(null);
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const [target, setTarget] = useState(null);
  const [message, setMessage] = useState('');

  const locate = () => navigator.geolocation?.getCurrentPosition((p) => { setCoords({ lat: p.coords.latitude, lng: p.coords.longitude }); toast.success('Location set for distance sorting'); }, () => toast.error('Location permission denied'));
  const search = async (e) => {
    e.preventDefault(); setBusy(true);
    try { const { data } = await api.get('/matching/donors', { params: { ...Object.fromEntries(Object.entries(f).filter(([, v]) => v)), ...(coords || {}) } }); setRes(data.data); }
    catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  const send = async () => {
    try { await api.post('/contact-requests', { donorId: target.id, message: message || undefined }); toast.success('Contact request sent'); setTarget(null); setMessage(''); } catch (e) { toast.error(errMsg(e)); }
  };
  return (
    <div className="space-y-5">
      <Notice tone="amber">{MEDICAL_DISCLAIMER} Only verified, available donors who consented to contact are matched.</Notice>
      <form onSubmit={search} className="card grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Select label="Blood group" required value={f.bloodGroup} onChange={(e) => setF({ ...f, bloodGroup: e.target.value })} placeholder="Select" options={BLOOD_GROUPS} />
        <Input label="City" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} />
        <Input label="District" value={f.district} onChange={(e) => setF({ ...f, district: e.target.value })} />
        <Button type="button" variant="outline" onClick={locate}>{coords ? 'Location set ✓' : 'Sort by distance'}</Button>
        <Button type="submit" loading={busy}>Find matches</Button>
      </form>
      {res && (res.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{res.map((d) => <DonorCard key={d.id} donor={d} onContact={setTarget} />)}</div> : <EmptyState title="No matching donors" message="Try widening the location or check the full donor directory." />)}
      <Modal open={!!target} onClose={() => setTarget(null)} title={`Contact ${target?.name || ''}`}>
        <Textarea label="Message (optional)" value={message} maxLength={400} onChange={(e) => setMessage(e.target.value)} />
        <div className="mt-5 flex justify-end gap-2"><Button variant="outline" onClick={() => setTarget(null)}>Cancel</Button><Button onClick={send}>Send request</Button></div>
      </Modal>
    </div>
  );
}
