import { useState } from 'react';
import { useFetch } from '../../hooks/useFetch';
import { Spinner, EmptyState, ErrorState, Pagination, Input, Select } from '../../components/common/ui';

/** Generic server-paginated table. columns: [{ header, render(row) }]. filters: [{ key, label, options }]. */
export default function DataTable({ url, columns, filters = [], search = false, refreshKey, reloadRef }) {
  const [p, setP] = useState({ page: 1 });
  const { data, pagination, loading, error, reload } = useFetch(url, { ...p, limit: 8, _k: refreshKey });
  if (reloadRef) reloadRef.current = reload;
  return (
    <div className="space-y-4">
      {(search || filters.length > 0) && (
        <div className="flex flex-wrap items-end gap-3">
          {search && <div className="w-60"><Input placeholder="Search…" value={p.q || ''} onChange={(e) => setP({ ...p, q: e.target.value, page: 1 })} /></div>}
          {filters.map((f) => <div key={f.key} className="w-44"><Select placeholder={f.label} value={p[f.key] || ''} onChange={(e) => setP({ ...p, [f.key]: e.target.value, page: 1 })} options={f.options} /></div>)}
        </div>
      )}
      {loading ? <Spinner className="py-10" /> : error ? <ErrorState message={error} onRetry={reload} /> : !data?.length ? <EmptyState title="No records found" /> : (
        <div className="card overflow-x-auto p-0">
          <table className="w-full"><thead className="bg-slate-50"><tr>{columns.map((c) => <th key={c.header} className="th">{c.header}</th>)}</tr></thead>
            <tbody className="divide-y">{data.map((row) => <tr key={row._id} className="hover:bg-slate-50">{columns.map((c) => <td key={c.header} className="td">{c.render(row, reload)}</td>)}</tr>)}</tbody></table>
        </div>
      )}
      <Pagination pagination={pagination} onPage={(page) => setP({ ...p, page })} />
    </div>
  );
}
