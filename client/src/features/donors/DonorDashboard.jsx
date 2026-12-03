import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import api, { errMsg } from '../../services/api';
import { useFetch } from '../../hooks/useFetch';
import DonorProfileForm from './DonorProfileForm';
import DonationsPanel from '../donations/DonationsPanel';
import ContactRequestsPanel from '../notifications/ContactRequestsPanel';
import RequestCard from '../../components/cards/RequestCard';
import { Spinner, EmptyState, Notice } from '../../components/common/ui';
import { MEDICAL_DISCLAIMER } from '../../utils/constants';
import Tabs from '../../components/common/Tabs';

function NearbyRequests() {
  const { donor } = useAuth();
  const { data, loading } = useFetch('/requests', { bloodGroup: donor?.bloodGroup, district: donor?.district, limit: 6 }, { enabled: !!donor });
  if (!donor) return <EmptyState title="Create your donor profile first" />;
  if (loading) return <Spinner />;
  return !data?.length ? <EmptyState title="No matching requests in your district" message="We'll notify you when a matching request becomes active." action={<Link to="/requests" className="btn btn-outline btn-sm">Browse all requests</Link>} /> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{data.map((r) => <RequestCard key={r._id} request={r} />)}</div>;
}

export default function DonorDashboard() {
  const { donor, refresh } = useAuth();
  const toast = useToast();
  const toggle = async () => { try { await api.patch('/donors/availability', { isAvailable: !donor.isAvailable }); await refresh(); toast.success(donor.isAvailable ? 'You are now unavailable' : 'You are now available'); } catch (e) { toast.error(errMsg(e)); } };
  return (
    <div className="space-y-5">
      {donor && <div className="card flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm text-slate-500">Blood group</p><p className="font-display text-3xl font-extrabold text-brand">{donor.bloodGroup}</p></div>
        <button onClick={toggle} className={`btn ${donor.isAvailable ? 'btn-primary' : 'btn-outline'}`}>{donor.isAvailable ? 'Available · tap to pause' : 'Unavailable · tap to resume'}</button></div>}
      <Notice tone="amber">{MEDICAL_DISCLAIMER}</Notice>
      <Tabs tabs={[
        ['Requests for you', <NearbyRequests key="n" />], ['Contact requests', <ContactRequestsPanel key="c" role="donor" />],
        ['Donation history', <DonationsPanel key="d" />], ['My profile', <DonorProfileForm key="p" />],
      ]} />
    </div>
  );
}
