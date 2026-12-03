import { Link } from 'react-router-dom';
import { Droplet, Mail, MapPin } from 'lucide-react';
import { MEDICAL_DISCLAIMER } from '../../utils/constants';

export default function Footer() {
  return (
    <footer className="mt-20 bg-navy text-slate-300">
      <div className="container-page grid gap-10 py-14 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2 font-display text-xl font-extrabold text-white"><Droplet className="h-6 w-6 text-brand" fill="currentColor" />DonateLife</div>
          <p className="mt-3 max-w-md text-sm">A smart network connecting blood donors, patients and hospitals. B.Tech IT final-year project.</p>
          <p className="mt-4 max-w-md text-xs text-slate-400">{MEDICAL_DISCLAIMER}</p>
        </div>
        <div><h4 className="mb-3 font-semibold text-white">Explore</h4><ul className="space-y-2 text-sm">
          {[['/find-donors', 'Find Donors'], ['/doctors', 'Find Doctors'], ['/requests', 'Blood Requests'], ['/emergency', 'Emergency Requests'], ['/how-it-works', 'How It Works'], ['/about', 'About Us']].map(([to, l]) => <li key={to}><Link className="hover:text-white" to={to}>{l}</Link></li>)}
        </ul></div>
        <div><h4 className="mb-3 font-semibold text-white">Contact</h4><ul className="space-y-2 text-sm">
          <li className="flex items-center gap-2"><Mail className="h-4 w-4" /><Link className="hover:text-white" to="/contact">Send us a message</Link></li>
          <li className="flex items-center gap-2"><MapPin className="h-4 w-4" />Tamil Nadu, India</li>
        </ul></div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-slate-400">© {new Date().getFullYear()} DonateLife. In a medical emergency, call your local emergency number.</div>
    </footer>
  );
}
