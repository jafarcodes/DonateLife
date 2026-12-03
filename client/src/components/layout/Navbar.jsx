import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Droplet, Menu, X, Bell, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

const links = [
  { to: '/', label: 'Home' }, { to: '/about', label: 'About' }, { to: '/how-it-works', label: 'How It Works' },
  { to: '/find-donors', label: 'Find Donors' }, { to: '/doctors', label: 'Doctors' }, { to: '/requests', label: 'Requests' }, { to: '/emergency', label: 'Emergency' }, { to: '/contact', label: 'Contact' },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const nav = useNavigate();

  useEffect(() => {
    if (!user) return setUnread(0);
    api.get('/notifications', { params: { limit: 1 } }).then((r) => setUnread(r.data.unread || 0)).catch(() => {});
  }, [user]);

  const cls = ({ isActive }) => `rounded-lg px-3 py-2 text-sm font-medium transition ${isActive ? 'bg-blush text-brand' : 'text-slate-600 hover:text-brand'}`;
  return (
    <header className="sticky top-0 z-50 border-b border-slate-100 bg-white/90 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between">
        <Link to="/" className="flex items-center gap-2 font-display text-xl font-extrabold">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand to-brand-light text-white shadow-glow"><Droplet className="h-5 w-5" fill="currentColor" /></span>Donate<span className="text-brand">Life</span>
        </Link>
        <nav className="hidden items-center gap-1 lg:flex">{links.map((l) => <NavLink key={l.to} to={l.to} end={l.to === '/'} className={cls}>{l.label}</NavLink>)}</nav>
        <div className="hidden items-center gap-2 lg:flex">
          {user ? (
            <>
              <Link to="/notifications" className="relative rounded-lg p-2 text-slate-600 hover:text-brand" aria-label="Notifications"><Bell className="h-5 w-5" />{unread > 0 && <span className="absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-brand px-1 text-[10px] font-bold text-white">{unread}</span>}</Link>
              {user.isDemo && <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800" title="You are using a demo account">Demo account</span>}
              <Link to="/dashboard" className="btn btn-outline btn-sm">Dashboard</Link>
              <button className="btn btn-sm text-slate-500 hover:text-brand" onClick={async () => { await logout(); nav('/'); }}><LogOut className="h-4 w-4" />Logout</button>
            </>
          ) : (
            <><Link to="/login" className="btn btn-outline btn-sm">Login</Link><Link to="/register" className="btn btn-primary btn-sm">Become a Donor</Link></>
          )}
        </div>
        <button className="rounded-lg p-2 lg:hidden" onClick={() => setOpen(!open)} aria-label="Toggle menu">{open ? <X /> : <Menu />}</button>
      </div>
      {open && (
        <div className="border-t border-slate-100 bg-white p-4 lg:hidden">
          <div className="flex flex-col gap-1">{links.map((l) => <NavLink key={l.to} to={l.to} end={l.to === '/'} className={cls} onClick={() => setOpen(false)}>{l.label}</NavLink>)}</div>
          <div className="mt-3 flex flex-wrap gap-2 border-t pt-3">
            {user ? (<>
              <Link to="/dashboard" className="btn btn-outline btn-sm" onClick={() => setOpen(false)}>Dashboard</Link>
              <Link to="/notifications" className="btn btn-outline btn-sm" onClick={() => setOpen(false)}>Notifications {unread > 0 && `(${unread})`}</Link>
              <button className="btn btn-secondary btn-sm" onClick={async () => { await logout(); setOpen(false); nav('/'); }}>Logout</button>
            </>) : (<><Link to="/login" className="btn btn-outline btn-sm" onClick={() => setOpen(false)}>Login</Link><Link to="/register" className="btn btn-primary btn-sm" onClick={() => setOpen(false)}>Register</Link></>)}
          </div>
        </div>
      )}
    </header>
  );
}
