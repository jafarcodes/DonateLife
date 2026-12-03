import { Link } from 'react-router-dom';
import { PageHeader, Notice } from '../components/common/ui';
import { MEDICAL_DISCLAIMER } from '../utils/constants';

export default function About() {
  return (
    <>
      <PageHeader title="About DonateLife" subtitle="A community platform built to make finding and coordinating blood donors faster and safer." />
      <div className="container-page max-w-3xl space-y-6 py-12">
        <p className="text-slate-700">DonateLife is a B.Tech Information Technology final-year project. It connects four groups: donors, blood seekers, hospitals and administrators. Donors choose what is visible, seekers search or post requests, hospitals coordinate, and administrators review requests and verify records.</p>
        <h2 className="text-2xl font-bold">Our principles</h2>
        <ul className="list-disc space-y-2 pl-6 text-slate-700">
          <li><strong>Consent first:</strong> donors are never contacted without their agreement.</li>
          <li><strong>Privacy by design:</strong> no exact addresses, no public phone numbers.</li>
          <li><strong>No false urgency:</strong> emergency requests are reviewed by administrators and expire automatically.</li>
          <li><strong>Medical decisions stay with professionals.</strong></li>
        </ul>
        <Notice tone="amber">{MEDICAL_DISCLAIMER}</Notice>
        <Link to="/register" className="btn btn-primary">Join DonateLife</Link>
      </div>
    </>
  );
}
