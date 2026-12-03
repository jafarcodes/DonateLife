import { useState } from 'react';
import { useFetch } from '../../hooks/useFetch';
import api, { errMsg } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Input, Button, Spinner, EmptyState, ErrorState, StatusBadge, Pagination } from '../../components/common/ui';
import { fmtDate, toInputDate } from '../../utils/constants';

export default function DonationsPanel() {
  const toast = useToast();
  const [page, setPage] = useState(1);
  const { data, pagination, loading, error, reload } = useFetch('/donations/history', { page, limit: 5 });
  const [f, setF] = useState({ hospitalName: '', donationDate: '' });
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    try { await api.post('/donations', f); toast.success('Donation recorded. It will show as verified after an administrator reviews it.'); setF({ hospitalName: '', donationDate: '' }); setPage(1); reload(); }
    catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  return (
    <div className="space-y-5">
      <form onSubmit={submit} className="card grid items-end gap-4 sm:grid-cols-3">
        <Input label="Hospital / donation centre" required value={f.hospitalName} onChange={(e) => setF({ ...f, hospitalName: e.target.value })} />
        <Input label="Donation date" type="date" required max={toInputDate(new Date())} value={f.donationDate} onChange={(e) => setF({ ...f, donationDate: e.target.value })} />
        <Button type="submit" loading={busy}>Record donation</Button>
      </form>
      {loading ? <Spinner /> : error ? <ErrorState message={error} onRetry={reload} /> : !data?.length ? <EmptyState title="No donations recorded" message="Responding to a request does not count as a donation. Record it here after you donate." /> : (
        <div className="card overflow-x-auto p-0">
          <table className="w-full"><thead className="bg-slate-50"><tr><th className="th">Date</th><th className="th">Place</th><th className="th">Status</th><th className="th">Note</th></tr></thead>
            <tbody className="divide-y">{data.map((d) => <tr key={d._id}><td className="td">{fmtDate(d.donationDate)}</td><td className="td">{d.hospitalName}</td><td className="td"><StatusBadge status={d.status} /></td><td className="td text-slate-500">{d.verificationNote || '—'}</td></tr>)}</tbody></table>
        </div>
      )}
      <Pagination pagination={pagination} onPage={setPage} />
    </div>
  );
}
