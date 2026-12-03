import { Link } from 'react-router-dom';

export default function NotFound() {
  return <div className="container-page py-32 text-center"><p className="font-display text-7xl font-extrabold text-brand">404</p><p className="mt-3 text-slate-600">This page could not be found.</p><Link to="/" className="btn btn-primary mt-6">Back home</Link></div>;
}
