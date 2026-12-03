import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useFetch } from '../hooks/useFetch';
import { PageHeader, Spinner, EmptyState, ErrorState, Pagination, Select, Input, Button, Notice, Checkbox } from '../components/common/ui';
import { useDistricts } from '../hooks/useDistricts';
import { DAYS } from '../utils/constants';
import DoctorCard from '../components/cards/DoctorCard';

export default function Doctors() {
  const [sp] = useSearchParams();
  const [f, setF] = useState({ page: 1, district: sp.get('district') || undefined });
  const { districts } = useDistricts();
  const { data: opts } = useFetch('/doctors/filters');
  const { data, pagination, loading, error, reload } = useFetch('/doctors', { ...f, limit: 9, available: f.available ? 'true' : undefined });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value, page: 1 });
  const hasDemo = data?.some((d) => d.isDemo);
  return (
    <>
      <PageHeader title="Find doctors" subtitle="Browse doctors across all 38 Tamil Nadu districts by specialty, name and availability." />
      <div className="container-page space-y-6 py-8">
        <div className="card grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
          <Select label="District" value={f.district || ''} onChange={set('district')} placeholder="All 38 districts" options={districts.map((d) => ({ value: d.name, label: `${d.name} (${d.doctors})` }))} />
          <Select label="Specialty" value={f.specialty || ''} onChange={set('specialty')} placeholder="All specialties" options={opts?.specialties || []} />
          <Input label="Name / hospital / town" value={f.q || ''} onChange={set('q')} placeholder="Search" />
          <Select label="Available on" value={f.day || ''} onChange={set('day')} placeholder="Any day" options={DAYS} />
          <Select label="Sort by" value={f.sort || ''} onChange={set('sort')} placeholder="Name (A–Z)" options={[{ value: 'experience', label: 'Most experienced' }, { value: 'fee', label: 'Lowest fee' }, { value: 'newest', label: 'Newest' }]} />
          <div className="flex items-end"><Checkbox label="Currently available" checked={!!f.available} onChange={(e) => setF({ ...f, available: e.target.checked, page: 1 })} /></div>
          <div className="flex items-end"><Button variant="outline" onClick={() => setF({ page: 1 })}>Reset</Button></div>
        </div>
        {hasDemo && <Notice tone="amber">Profiles marked “Demo profile” are fictional samples with fictional hospitals. They are not real medical professionals or facilities.</Notice>}
        {loading ? <Spinner className="py-16" /> : error ? <ErrorState message={error} onRetry={reload} /> : !data?.length ? <EmptyState title="No doctors found" message="Try another district, specialty or day." /> : (
          <>
            <p className="text-sm text-slate-500">{pagination?.total} doctor(s) found{f.district ? ` in ${f.district}` : ''}</p>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{data.map((d) => <DoctorCard key={d._id} doctor={d} />)}</div>
            <Pagination pagination={pagination} onPage={(page) => setF({ ...f, page })} />
          </>
        )}
      </div>
    </>
  );
}
