import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Loader2, Inbox, AlertTriangle, ChevronLeft, ChevronRight } from 'lucide-react';

export const Spinner = ({ className = '' }) => (
  <div className={`flex items-center justify-center ${className}`} role="status" aria-label="Loading"><Loader2 className="h-7 w-7 animate-spin text-brand" /></div>
);

export function Button({ variant = 'primary', size, loading, children, className = '', ...props }) {
  return (
    <motion.button whileTap={{ scale: 0.97 }} className={`btn btn-${variant} ${size === 'sm' ? 'btn-sm' : ''} ${className}`} disabled={loading || props.disabled} {...props}>
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}{children}
    </motion.button>
  );
}

const TONES = {
  green: 'bg-emerald-50 text-emerald-700', red: 'bg-red-50 text-red-700', amber: 'bg-amber-50 text-amber-700',
  blue: 'bg-sky-50 text-sky-700', gray: 'bg-slate-100 text-slate-600', brand: 'bg-blush text-brand-dark',
};
export const Badge = ({ tone = 'gray', children }) => <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONES[tone]}`}>{children}</span>;

const STATUS_TONE = { Active: 'green', Pending: 'amber', 'Under Review': 'blue', Fulfilled: 'green', Cancelled: 'gray', Rejected: 'red', verified: 'green', pending: 'amber', rejected: 'red', unverified: 'gray', active: 'green', suspended: 'red', open: 'amber', in_progress: 'blue', resolved: 'green', accepted: 'green', declined: 'red', Emergency: 'red', Urgent: 'amber', Normal: 'gray' };
export const StatusBadge = ({ status }) => <Badge tone={STATUS_TONE[status] || 'gray'}>{String(status).replace('_', ' ')}</Badge>;

export function Field({ label, error, children, hint }) {
  return (
    <div>
      {label && <label className="label">{label}</label>}
      {children}
      {hint && !error && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      {error && <p className="mt-1 text-xs text-red-600" role="alert">{error}</p>}
    </div>
  );
}
export const Input = ({ label, error, hint, ...props }) => <Field label={label} error={error} hint={hint}><input className="input" {...props} /></Field>;
export const Select = ({ label, error, options, placeholder, ...props }) => (
  <Field label={label} error={error}>
    <select className="input" {...props}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((o) => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>)}
    </select>
  </Field>
);
export const Textarea = ({ label, error, ...props }) => <Field label={label} error={error}><textarea rows={3} className="input" {...props} /></Field>;
export const Checkbox = ({ label, ...props }) => (
  <label className="flex cursor-pointer items-start gap-2.5 text-sm text-slate-700"><input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#C91F32]" {...props} />{label}</label>
);

export const EmptyState = ({ title = 'Nothing here yet', message, action }) => (
  <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
    <Inbox className="mb-3 h-10 w-10 text-slate-300" /><h3 className="font-semibold">{title}</h3>
    {message && <p className="mt-1 max-w-sm text-sm text-slate-500">{message}</p>}{action && <div className="mt-4">{action}</div>}
  </div>
);
export const ErrorState = ({ message, onRetry }) => (
  <div className="flex flex-col items-center rounded-2xl border border-red-100 bg-red-50 px-6 py-10 text-center">
    <AlertTriangle className="mb-2 h-8 w-8 text-red-500" /><p className="text-sm text-red-700">{message}</p>
    {onRetry && <Button variant="outline" size="sm" className="mt-3" onClick={onRetry}>Try again</Button>}
  </div>
);
export const Notice = ({ tone = 'blue', children }) => (
  <div className={`rounded-xl border px-4 py-3 text-sm ${tone === 'amber' ? 'border-amber-200 bg-amber-50 text-amber-800' : 'border-sky-200 bg-sky-50 text-sky-800'}`}>{children}</div>
);

export function Modal({ open, onClose, title, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    if (open) document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[900] flex items-center justify-center bg-navy/50 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div role="dialog" aria-modal="true" aria-label={title} className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl" initial={{ scale: 0.95, y: 10 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95 }} onClick={(e) => e.stopPropagation()}>
            <h3 className="mb-4 text-lg font-bold">{title}</h3>{children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
export function ConfirmDialog({ open, title, message, confirmLabel = 'Confirm', danger, onConfirm, onClose, loading }) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="text-sm text-slate-600">{message}</p>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button variant={danger ? 'secondary' : 'primary'} loading={loading} onClick={onConfirm}>{confirmLabel}</Button>
      </div>
    </Modal>
  );
}

export function Pagination({ pagination, onPage }) {
  if (!pagination || pagination.pages <= 1) return null;
  const { page, pages, total } = pagination;
  return (
    <div className="mt-4 flex items-center justify-between text-sm text-slate-600">
      <span>Page {page} of {pages} · {total} results</span>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}><ChevronLeft className="h-4 w-4" />Prev</Button>
        <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next<ChevronRight className="h-4 w-4" /></Button>
      </div>
    </div>
  );
}

export const SectionHeading = ({ eyebrow, title, subtitle, center }) => (
  <div className={center ? 'mx-auto max-w-2xl text-center' : ''}>
    {eyebrow && <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-brand">{eyebrow}</p>}
    <h2 className="text-3xl font-extrabold sm:text-4xl">{title}</h2>
    {subtitle && <p className="mt-3 text-slate-600">{subtitle}</p>}
  </div>
);

export const PageHeader = ({ title, subtitle }) => (
  <div className="bg-gradient-to-br from-navy to-navy-light py-12 text-white">
    <div className="container-page"><h1 className="text-3xl font-extrabold sm:text-4xl">{title}</h1>{subtitle && <p className="mt-2 max-w-2xl text-slate-300">{subtitle}</p>}</div>
  </div>
);
