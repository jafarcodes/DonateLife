import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Droplet, Search, HeartHandshake, ShieldCheck, MapPin, Bell, UserPlus, Siren, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { useFetch } from '../hooks/useFetch';
import { SectionHeading, Spinner } from '../components/common/ui';
import { useDistricts } from '../hooks/useDistricts';

const fade = { initial: { opacity: 0, y: 24 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true }, transition: { duration: 0.5 } };

const FAQ = [
  ['Does DonateLife decide whether I can donate or receive blood?', 'No. The platform only helps people find and coordinate potential donors. Eligibility and compatibility are always decided by qualified healthcare professionals.'],
  ['Is my phone number public?', 'No. Contact details are shared only after a donor accepts a contact request or voluntarily responds to a request.'],
  ['Is it free?', 'Yes. DonateLife is a non-commercial community project.'],
  ['How do I become a verified donor?', 'Register as a donor, complete your profile and request verification. An administrator reviews the request.'],
];
const TESTIMONIALS = [
  ['Sample User A', 'Donor', 'I control exactly who can contact me, which makes me comfortable being listed.'],
  ['Sample User B', 'Blood seeker', 'The request board made it easy to share what we needed with people nearby.'],
  ['Sample User C', 'Hospital coordinator', 'Verified donor badges help us prioritise outreach quickly.'],
];

export default function Home() {
  const { data: stats } = useFetch('/public/stats');
  const [open, setOpen] = useState(0);
  const { districts, loading: dLoading } = useDistricts();
  const counters = [
    ['Registered donors', stats?.donors], ['Available now', stats?.availableDonors], ['Active requests', stats?.activeRequests], ['Requests fulfilled', stats?.fulfilled],
  ];
  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-br from-blush via-white to-white">
        <div className="container-page grid items-center gap-10 py-16 lg:grid-cols-2 lg:py-24">
          <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }}>
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-semibold text-brand shadow-card"><Droplet className="h-3.5 w-3.5" fill="currentColor" />Smart blood donation network</span>
            <h1 className="mt-5 text-4xl font-extrabold leading-tight sm:text-5xl lg:text-6xl">Every drop can be <span className="bg-gradient-to-r from-brand to-brand-light bg-clip-text text-transparent">someone's tomorrow</span></h1>
            <p className="mt-5 max-w-xl text-lg text-slate-600">DonateLife connects donors, patients and hospitals so help can be found faster, with consent and privacy built in.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/register" className="btn btn-primary px-6 py-3"><UserPlus className="h-4 w-4" />Become a Donor</Link>
              <Link to="/find-donors" className="btn btn-outline px-6 py-3"><Search className="h-4 w-4" />Find Blood</Link>
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, delay: 0.1 }} className="relative mx-auto w-full max-w-md">
            <div className="absolute inset-0 rounded-full bg-brand/10 blur-3xl" />
            <div className="relative grid place-items-center rounded-[2.5rem] bg-gradient-to-br from-navy to-navy-light p-10 shadow-card">
              <motion.div animate={{ y: [0, -10, 0] }} transition={{ repeat: Infinity, duration: 4 }}><Droplet className="h-40 w-40 text-brand drop-shadow-2xl" fill="currentColor" /></motion.div>
              <div className="mt-6 grid w-full grid-cols-4 gap-2">{['A+', 'B+', 'O+', 'AB+'].map((g) => <span key={g} className="rounded-lg bg-white/10 py-2 text-center text-sm font-bold text-white">{g}</span>)}</div>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="container-page -mt-8 relative z-10">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {counters.map(([label, v]) => (
            <motion.div key={label} {...fade} className="card text-center"><p className="font-display text-3xl font-extrabold text-brand">{v ?? '–'}</p><p className="text-sm text-slate-500">{label}</p></motion.div>
          ))}
        </div>
      </section>

      <section className="container-page py-20">
        <SectionHeading center eyebrow="How it works" title="Three simple steps" subtitle="From registration to coordination, in a privacy-respecting way." />
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {[[UserPlus, 'Register', 'Create a donor or seeker account in under a minute.'], [Search, 'Search or request', 'Find consenting donors or post a blood request for admin review.'], [HeartHandshake, 'Coordinate', 'Donors respond voluntarily; hospitals confirm suitability and record donations.']].map(([Icon, t, d], i) => (
            <motion.div key={t} {...fade} transition={{ delay: i * 0.1 }} className="card"><span className="mb-4 grid h-12 w-12 place-items-center rounded-xl bg-blush text-brand"><Icon /></span><h3 className="text-lg font-bold">{i + 1}. {t}</h3><p className="mt-2 text-sm text-slate-600">{d}</p></motion.div>
          ))}
        </div>
      </section>

      <section className="bg-white py-20">
        <div className="container-page">
          <SectionHeading center eyebrow="Features" title="Built for real-world use" />
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[[ShieldCheck, 'Privacy first', 'Contact details stay hidden until a donor consents.'], [MapPin, 'Map search', 'See approximate donor areas on an OpenStreetMap view.'], [Siren, 'Emergency board', 'Admin-reviewed emergency requests with clear urgency labels.'], [Bell, 'Smart notifications', 'In-app and email alerts with preferences and de-duplication.'], [HeartHandshake, 'Verified donors', 'Admins verify donors and donation records.'], [Search, 'Smart matching', 'Match by blood group, location, availability and consent.']].map(([Icon, t, d]) => (
              <motion.div key={t} {...fade} className="rounded-2xl border border-slate-100 p-6 transition hover:shadow-card"><Icon className="mb-3 h-6 w-6 text-brand" /><h3 className="font-bold">{t}</h3><p className="mt-1 text-sm text-slate-600">{d}</p></motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page pb-20">
        <SectionHeading center eyebrow="Tamil Nadu coverage" title="Donors and doctors in all 38 districts" subtitle="Live counts from our database. Select a district to see donors or doctors there." />
        {dLoading ? <Spinner className="py-10" /> : (
          <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
            {districts.map((d) => (
              <motion.div key={d.name} {...fade} className="card p-4">
                <p className="font-semibold">{d.name}</p>
                <p className="mt-1 text-xs text-slate-500">{d.donors} donors · {d.doctors} doctors</p>
                <div className="mt-3 flex gap-2 text-xs font-semibold"><Link className="text-brand hover:underline" to={`/find-donors?district=${encodeURIComponent(d.name)}`}>Donors</Link><span className="text-slate-300">|</span><Link className="text-brand hover:underline" to={`/doctors?district=${encodeURIComponent(d.name)}`}>Doctors</Link></div>
              </motion.div>
            ))}
          </div>
        )}
      </section>

      <section className="container-page py-20">
        <div className="grid items-center gap-10 rounded-3xl bg-navy p-8 text-white md:grid-cols-2 md:p-14">
          <div><p className="text-sm font-semibold uppercase tracking-wider text-brand-light">Awareness</p><h2 className="mt-2 text-3xl font-extrabold">One donation can help save up to three lives</h2><p className="mt-3 text-slate-300">Blood cannot be manufactured, it can only come from donors. Regular voluntary donation keeps hospitals prepared for emergencies, surgeries and chronic care.</p></div>
          <ul className="space-y-3 text-sm text-slate-200">{['A donation itself takes around 10 minutes.', 'Healthcare staff check suitability before every donation.', 'Stay hydrated and rest after donating.', 'Never donate for payment; donation must be voluntary.'].map((t) => <li key={t} className="flex gap-2"><Droplet className="mt-0.5 h-4 w-4 shrink-0 text-brand-light" fill="currentColor" />{t}</li>)}</ul>
        </div>
      </section>

      <section className="container-page pb-20">
        <SectionHeading center eyebrow="Testimonials" title="What people say" subtitle="Sample content for demonstration only." />
        <div className="mt-10 grid gap-6 md:grid-cols-3">{TESTIMONIALS.map(([n, r, q]) => <motion.div key={n} {...fade} className="card"><p className="text-sm text-slate-600">"{q}"</p><p className="mt-4 font-semibold">{n}</p><p className="text-xs text-slate-500">{r} · sample testimonial</p></motion.div>)}</div>
      </section>

      <section className="container-page max-w-3xl pb-10">
        <SectionHeading center eyebrow="FAQ" title="Questions, answered" />
        <div className="mt-8 space-y-3">
          {FAQ.map(([q, a], i) => (
            <div key={q} className="card p-0">
              <button className="flex w-full items-center justify-between gap-3 p-5 text-left font-semibold" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>{q}<ChevronDown className={`h-5 w-5 shrink-0 transition ${open === i ? 'rotate-180' : ''}`} /></button>
              {open === i && <p className="px-5 pb-5 text-sm text-slate-600">{a}</p>}
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
