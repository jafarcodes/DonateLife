import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useFetch } from '../../hooks/useFetch';
import api, { errMsg } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Spinner, EmptyState, ErrorState, StatusBadge, Button, ConfirmDialog, Pagination } from '../../components/common/ui';
import { fmtDate } from '../../utils/constants';

export default function MyRequests() {
  const toast = useToast();
  const [page, setPage] = useState(1);
  const { data, pagination, loading, error, reload } = useFetch('/requests', { mine: 'true', page, limit: 6 });
  const [pending, setPending] = useState(null); // { id, action }
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    try {
      if (pending.action === 'delete') await api.delete(`/requests/${pending.id}`);
      else await api.patch(`/requests/${pending.id}/status`, { status: pending.action });
      toast.success('Done'); setPending(null); reload();
    } catch (e) { toast.error(errMsg(e)); setPending(null); } finally { setBusy(false); }
  };
  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data.length) return <EmptyState title="No requests yet" message="Requests you submit will be tracked here." />;
  return (
    <>
      <div className="card overflow-x-auto p-0">
        <table className="w-full"><thead className="bg-slate-50"><tr><th className="th">Blood</th><th className="th">Hospital</th><th className="th">Needed by</th><th className="th">Urgency</th><th className="th">Status</th><th className="th">Actions</th></tr></thead>
          <tbody className="divide-y">{data.map((r) => (
            <tr key={r._id}>
              <td className="td font-bold text-brand">{r.bloodGroup}</td><td className="td">{r.hospitalName}<div className="text-xs text-slate-400">{r.city}</div></td><td className="td">{fmtDate(r.requiredDate)}</td>
              <td className="td"><StatusBadge status={r.urgency} /></td><td className="td"><StatusBadge status={r.status} />{r.adminNote && <div className="mt-1 text-xs text-slate-500">Note: {r.adminNote}</div>}</td>
              <td className="td"><div className="flex flex-wrap gap-1">
                <Link className="btn btn-outline btn-sm" to={`/requests/${r._id}`}>View</Link>
                {r.status === 'Active' && <Button size="sm" onClick={() => setPending({ id: r._id, action: 'Fulfilled' })}>Fulfilled</Button>}
                {['Pending', 'Under Review', 'Active'].includes(r.status) && <Button size="sm" variant="danger" onClick={() => setPending({ id: r._id, action: 'Cancelled' })}>Cancel</Button>}
                {['Pending', 'Cancelled', 'Rejected'].includes(r.status) && <Button size="sm" variant="danger" onClick={() => setPending({ id: r._id, action: 'delete' })}>Delete</Button>}
              </div></td>
            </tr>))}</tbody></table>
      </div>
      <Pagination pagination={pagination} onPage={setPage} />
      <ConfirmDialog open={!!pending} loading={busy} danger={pending?.action !== 'Fulfilled'} onConfirm={run} onClose={() => setPending(null)} title="Please confirm" message={pending?.action === 'delete' ? 'Delete this request permanently?' : `Mark this request as ${pending?.action}?`} />
    </>
  );
}
