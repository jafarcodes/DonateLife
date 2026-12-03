import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { useFetch } from '../hooks/useFetch';
import api, { errMsg } from '../services/api';
import { useToast } from '../context/ToastContext';
import { PageHeader, Spinner, EmptyState, ErrorState, Pagination, Button } from '../components/common/ui';

export default function Notifications() {
  const [page, setPage] = useState(1);
  const toast = useToast();
  const { data, pagination, extra, loading, error, reload } = useFetch('/notifications', { page, limit: 10 });
  const read = async (n) => { if (!n.read) { try { await api.patch(`/notifications/${n._id}/read`); reload(); } catch (e) { toast.error(errMsg(e)); } } };
  const readAll = async () => { try { await api.patch('/notifications/read-all'); reload(); } catch (e) { toast.error(errMsg(e)); } };
  return (
    <>
      <PageHeader title="Notifications" subtitle={extra ? `${extra.unread} unread` : ''} />
      <div className="container-page max-w-3xl space-y-4 py-8">
        <div className="flex justify-end"><Button variant="outline" size="sm" onClick={readAll}><CheckCheck className="h-4 w-4" />Mark all read</Button></div>
        {loading ? <Spinner className="py-12" /> : error ? <ErrorState message={error} onRetry={reload} /> : !data?.length ? <EmptyState title="No notifications" message="You're all caught up." /> : (
          <>
            {data.map((n) => (
              <div key={n._id} onClick={() => read(n)} className={`card flex cursor-pointer gap-3 p-4 ${n.read ? 'opacity-70' : 'border-l-4 border-l-brand'}`}>
                <Bell className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
                <div className="flex-1"><p className="font-semibold">{n.title}</p><p className="text-sm text-slate-600">{n.message}</p><p className="mt-1 text-xs text-slate-400">{new Date(n.createdAt).toLocaleString()}</p></div>
                {n.link && <Link to={n.link} className="self-center text-sm font-semibold text-brand">Open</Link>}
              </div>
            ))}
            <Pagination pagination={pagination} onPage={setPage} />
          </>
        )}
      </div>
    </>
  );
}
