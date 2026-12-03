import { useFetch } from '../../hooks/useFetch';
import api, { errMsg } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Spinner, EmptyState, ErrorState, StatusBadge, Button } from '../../components/common/ui';
import { fmtDate } from '../../utils/constants';

export default function ContactRequestsPanel({ role }) {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch('/contact-requests');
  const decide = async (id, status) => { try { await api.patch(`/contact-requests/${id}`, { status }); toast.success(`Request ${status}`); reload(); } catch (e) { toast.error(errMsg(e)); } };
  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data.length) return <EmptyState title="No contact requests" message={role === 'donor' ? 'When someone wants to contact you, it appears here.' : 'Contact requests you send, and donor responses, appear here.'} />;
  return (
    <div className="space-y-3">
      {data.map((c) => (
        <div key={c._id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="text-sm">
            {role === 'donor' ? <p><strong>{c.seeker?.name}</strong> {c.initiatedBy === 'donor' ? 'received your response' : 'wants to contact you'}{c.request ? ` about a ${c.request.bloodGroup} request at ${c.request.hospitalName}` : ''}.</p>
              : <p><strong>{c.donor?.name}</strong> ({c.donor?.bloodGroup}) {c.initiatedBy === 'donor' ? 'responded to your request' : 'received your contact request'}.</p>}
            {c.message && <p className="mt-1 text-slate-500">“{c.message}”</p>}
            {role !== 'donor' && c.status === 'accepted' && <p className="mt-1 font-medium text-emerald-700">Contact: {c.donor?.phone || 'phone not shared'} · {c.donor?.email}</p>}
            <p className="mt-1 text-xs text-slate-400">{fmtDate(c.createdAt)}</p>
          </div>
          <div className="flex items-center gap-2"><StatusBadge status={c.status} />
            {role === 'donor' && c.status === 'pending' && <><Button size="sm" onClick={() => decide(c._id, 'accepted')}>Accept</Button><Button size="sm" variant="outline" onClick={() => decide(c._id, 'declined')}>Decline</Button></>}
          </div>
        </div>
      ))}
    </div>
  );
}
