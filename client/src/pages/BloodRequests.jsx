import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useFetch } from '../hooks/useFetch';
import { PageHeader, Spinner, EmptyState, ErrorState, Pagination, Notice } from '../components/common/ui';
import SearchFilters from '../components/forms/SearchFilters';
import RequestCard from '../components/cards/RequestCard';
import MapView from '../components/common/MapView';
import { MEDICAL_DISCLAIMER } from '../utils/constants';

export function RequestsBoard({ emergencyOnly = false, title, subtitle }) {
  const [f, setF] = useState({ page: 1 });
  const { data, pagination, loading, error, reload } = useFetch('/requests', { ...f, limit: 9, emergency: emergencyOnly ? 'true' : undefined });
  return (
    <>
      <PageHeader title={title} subtitle={subtitle} />
      <div className="container-page space-y-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3"><Notice tone={emergencyOnly ? 'amber' : 'blue'}>{emergencyOnly ? 'Emergency requests are reviewed by administrators and expire automatically after their required date.' : MEDICAL_DISCLAIMER}</Notice>
          <Link to="/dashboard" className="btn btn-primary"><Plus className="h-4 w-4" />Submit a request</Link></div>
        <SearchFilters values={f} onChange={setF} />
        {loading ? <Spinner className="py-16" /> : error ? <ErrorState message={error} onRetry={reload} /> : !data?.length ? <EmptyState title={emergencyOnly ? 'No active emergency requests' : 'No active requests'} message="That is good news. New requests appear here once approved." /> : (
          <>
            <MapView height={300} markers={data.filter((r) => r.location).map((r) => ({ id: r._id, ...r.location, color: r.urgency === 'Emergency' ? '#C91F32' : '#172235', title: `${r.bloodGroup} · ${r.hospitalName}`, subtitle: `${r.city} (approximate)` }))} />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{data.map((r) => <RequestCard key={r._id} request={r} />)}</div>
            <Pagination pagination={pagination} onPage={(page) => setF({ ...f, page })} />
          </>
        )}
      </div>
    </>
  );
}
export default function BloodRequests() {
  return <RequestsBoard title="Blood requests" subtitle="Active, admin-approved requests from patients and hospitals." />;
}
