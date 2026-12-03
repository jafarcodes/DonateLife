import { Link } from 'react-router-dom';
import { PageHeader } from '../components/common/ui';

const donor = ['Register as a donor with your blood group and location.', 'Choose whether you can be contacted and whether your phone is visible.', 'Request verification so administrators can mark your profile as verified.', 'Respond to nearby requests only when you want to.', 'Record your donation; an administrator verifies it.'];
const seeker = ['Register as a blood seeker.', 'Search consenting donors, or submit a blood request.', 'Administrators review requests before they go public (hospitals approved by admins publish instantly).', 'Donors who respond share their contact with you.', 'Mark the request fulfilled or cancel it when done.'];

export default function HowItWorks() {
  return (
    <>
      <PageHeader title="How it works" subtitle="Clear steps for donors and for people looking for blood." />
      <div className="container-page grid gap-8 py-12 md:grid-cols-2">
        {[['For donors', donor], ['For blood seekers', seeker]].map(([title, steps]) => (
          <div key={title} className="card"><h2 className="mb-5 text-xl font-bold">{title}</h2>
            <ol className="space-y-4">{steps.map((s, i) => <li key={s} className="flex gap-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand text-sm font-bold text-white">{i + 1}</span><span className="text-sm text-slate-700">{s}</span></li>)}</ol>
          </div>
        ))}
      </div>
      <div className="pb-6 text-center"><Link to="/register" className="btn btn-primary">Get started</Link></div>
    </>
  );
}
