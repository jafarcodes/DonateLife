import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { List, Map as MapIcon } from 'lucide-react';
import { useFetch } from '../hooks/useFetch';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api, { errMsg } from '../services/api';
import { PageHeader, Spinner, EmptyState, ErrorState, Pagination, Button, Modal, Textarea, Notice, Checkbox } from '../components/common/ui';
import SearchFilters from '../components/forms/SearchFilters';
import DonorCard from '../components/cards/DonorCard';
import MapView from '../components/common/MapView';
import { MEDICAL_DISCLAIMER } from '../utils/constants';

export default function FindDonors() {
  const { user } = useAuth();
  const toast = useToast();
  const [sp] = useSearchParams();
  const [f, setF] = useState({ page: 1, district: sp.get('district') || undefined });
  const [view, setView] = useState('list');
  const [target, setTarget] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const params = { ...f, limit: view === 'map' ? 50 : 9, available: f.available ? 'true' : undefined, verified: f.verified ? 'true' : undefined };
  const { data, pagination, loading, error, reload } = useFetch('/donors', params);
  const canContact = user && ['seeker', 'hospital', 'admin'].includes(user.role);

  const send = async () => {
    setBusy(true);
    try { await api.post('/contact-requests', { donorId: target.id, message: message || undefined }); toast.success('Contact request sent. The donor will decide whether to accept.'); setTarget(null); setMessage(''); }
    catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Find donors" subtitle="Search donors who have agreed to be contacted. Contact details are shared only after a donor accepts." />
      <div className="container-page space-y-6 py-8">
        <SearchFilters values={f} onChange={setF} name sorts={[['newest', 'Recently updated'], ['name', 'Name (A–Z)'], ['lastDonation', 'Longest since last donation']]} extra={<div className="space-y-2"><Checkbox label="Available" checked={!!f.available} onChange={(e) => setF({ ...f, available: e.target.checked, page: 1 })} /><Checkbox label="Verified only" checked={!!f.verified} onChange={(e) => setF({ ...f, verified: e.target.checked, page: 1 })} /></div>} />
        <div className="flex items-center justify-between">
          <Notice>{MEDICAL_DISCLAIMER}</Notice>
        </div>
        <div className="flex gap-2">
          <Button variant={view === 'list' ? 'secondary' : 'outline'} size="sm" onClick={() => setView('list')}><List className="h-4 w-4" />List</Button>
          <Button variant={view === 'map' ? 'secondary' : 'outline'} size="sm" onClick={() => setView('map')}><MapIcon className="h-4 w-4" />Map</Button>
        </div>
        {pagination && !loading && <p className="text-sm text-slate-500">{pagination.total} donor(s) found{f.district ? ` in ${f.district}` : ' across Tamil Nadu'}</p>}
        {loading ? <Spinner className="py-16" /> : error ? <ErrorState message={error} onRetry={reload} /> : !data?.length ? <EmptyState title="No donors found" message="Try a different blood group or location." /> : view === 'map' ? (
          <>
            <MapView markers={data.filter((d) => d.location).map((d) => ({ id: d.id, ...d.location, title: `${d.bloodGroup} · ${d.name}`, subtitle: `${d.city} (approximate area)` }))} />
            <p className="text-xs text-slate-500">Markers show approximate areas only (about 1 km precision), never exact addresses.</p>
          </>
        ) : (
          <>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{data.map((d) => <DonorCard key={d.id} donor={d} onContact={canContact ? setTarget : user ? () => toast.error('Only blood seekers and hospitals can send contact requests') : () => toast.error('Please log in as a blood seeker to contact donors')} />)}</div>
            <Pagination pagination={pagination} onPage={(page) => setF({ ...f, page })} />
          </>
        )}
        {!user && <p className="text-center text-sm text-slate-500"><Link className="font-semibold text-brand" to="/login">Log in</Link> or <Link className="font-semibold text-brand" to="/register">register as a seeker</Link> to contact donors.</p>}
      </div>
      <Modal open={!!target} onClose={() => setTarget(null)} title={`Contact ${target?.name || 'donor'}`}>
        <p className="mb-3 text-sm text-slate-600">The donor will see your request and may accept or decline. Their phone/email appear to you only if they accept.</p>
        <Textarea label="Message (optional)" value={message} maxLength={400} onChange={(e) => setMessage(e.target.value)} placeholder="Briefly explain what you need (avoid sharing sensitive medical details)." />
        <div className="mt-5 flex justify-end gap-2"><Button variant="outline" onClick={() => setTarget(null)}>Cancel</Button><Button loading={busy} onClick={send}>Send request</Button></div>
      </Modal>
    </>
  );
}
