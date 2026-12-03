import { BLOOD_GROUPS } from '../../utils/constants';
import { useDistricts } from '../../hooks/useDistricts';
import { Select, Input, Button } from '../common/ui';

/** Shared filter bar. Options: name (show name search), sorts ([value,label]...), extra (extra controls). */
export default function SearchFilters({ values, onChange, name = false, sorts, extra, bloodGroup = true }) {
  const { districts } = useDistricts();
  const set = (k) => (e) => onChange({ ...values, [k]: e.target.value, page: 1 });
  return (
    <div className="card grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
      {name && <Input label="Name" value={values.q || ''} onChange={set('q')} placeholder="Search by name" />}
      <Select label="District" value={values.district || ''} onChange={set('district')} placeholder="All 38 districts" options={districts.map((d) => ({ value: d.name, label: d.name }))} />
      <Input label="City / town" value={values.city || ''} onChange={set('city')} placeholder="e.g. Pollachi" />
      {bloodGroup && <Select label="Blood group" value={values.bloodGroup || ''} onChange={set('bloodGroup')} placeholder="Any" options={BLOOD_GROUPS} />}
      {sorts && <Select label="Sort by" value={values.sort || ''} onChange={set('sort')} options={sorts.map(([value, label]) => ({ value, label }))} placeholder="Default" />}
      <div className="flex flex-wrap items-end gap-3">{extra}<Button variant="outline" onClick={() => onChange({ page: 1 })}>Reset</Button></div>
    </div>
  );
}
