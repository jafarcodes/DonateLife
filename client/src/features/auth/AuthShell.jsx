import { Link } from 'react-router-dom';
import { Droplet } from 'lucide-react';

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-[calc(100vh-4rem)] place-items-center bg-gradient-to-br from-blush via-white to-white px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center"><span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-brand to-brand-light text-white shadow-glow"><Droplet fill="currentColor" /></span><h1 className="text-2xl font-extrabold">{title}</h1>{subtitle && <p className="mt-1 text-sm text-slate-600">{subtitle}</p>}</div>
        <div className="card">{children}</div>
        {footer && <p className="mt-4 text-center text-sm text-slate-600">{footer}</p>}
        <p className="mt-2 text-center text-xs text-slate-400"><Link to="/">← Back to home</Link></p>
      </div>
    </div>
  );
}
