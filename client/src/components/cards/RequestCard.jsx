import { Link } from 'react-router-dom';
import { Hospital, MapPin, CalendarDays, Droplets } from 'lucide-react';
import { motion } from 'motion/react';
import { StatusBadge } from '../common/ui';
import { fmtDate } from '../../utils/constants';

export default function RequestCard({ request }) {
  const emergency = request.urgency === 'Emergency';
  return (
    <motion.div whileHover={{ y: -4 }} className={`card flex flex-col gap-3 p-5 ${emergency ? 'border-red-200' : ''}`}>
      <div className="flex items-start justify-between gap-3">
        <div><StatusBadge status={request.urgency} /><h3 className="mt-2 flex items-center gap-2 font-semibold"><Hospital className="h-4 w-4 text-slate-400" />{request.hospitalName}</h3></div>
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-brand font-display text-lg font-extrabold text-white">{request.bloodGroup}</span>
      </div>
      <ul className="space-y-1 text-sm text-slate-600">
        <li className="flex items-center gap-2"><MapPin className="h-4 w-4" />{request.city}, {request.district}</li>
        <li className="flex items-center gap-2"><CalendarDays className="h-4 w-4" />Needed by {fmtDate(request.requiredDate)}</li>
        <li className="flex items-center gap-2"><Droplets className="h-4 w-4" />{request.unitsRequested} unit(s)</li>
      </ul>
      <Link to={`/requests/${request._id}`} className="btn btn-outline btn-sm mt-1 self-start">View details</Link>
    </motion.div>
  );
}
