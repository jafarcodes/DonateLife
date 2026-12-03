import { MapPin, Hospital, Clock, CalendarDays, IndianRupee, Briefcase, BadgeCheck } from 'lucide-react';
import { motion } from 'motion/react';
import { Badge } from '../common/ui';
import { initial } from '../../utils/constants';

export default function DoctorCard({ doctor }) {
  return (
    <motion.div whileHover={{ y: -4 }} className="card flex flex-col gap-3 p-5">
      <div className="flex items-start gap-3">
        {doctor.photoUrl ? <img src={doctor.photoUrl} alt="" className="h-14 w-14 rounded-full object-cover" /> : <div className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-blush font-display text-lg font-bold text-brand" aria-hidden="true">{initial(doctor.name)}</div>}
        <div className="min-w-0 flex-1">
          <h3 className="flex items-center gap-1 font-semibold leading-tight">{doctor.name}{doctor.isVerified && <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-600" aria-label="Verified" />}</h3>
          <p className="text-sm font-medium text-brand">{doctor.specialty}</p>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {doctor.isDemo && <Badge tone="amber">Demo profile</Badge>}
            <Badge tone={doctor.isAvailable ? 'green' : 'gray'}>{doctor.isAvailable ? 'Available' : 'Not available'}</Badge>
          </div>
        </div>
      </div>
      <ul className="space-y-1.5 text-sm text-slate-600">
        <li className="flex gap-2"><Hospital className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />{doctor.hospitalName}</li>
        <li className="flex gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />{doctor.address}</li>
        <li className="flex gap-2"><Briefcase className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />{doctor.experienceYears} years experience</li>
        <li className="flex gap-2"><IndianRupee className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />Consultation fee ₹{doctor.consultationFee}</li>
        <li className="flex gap-2"><CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />{doctor.availableDays?.join(', ')}</li>
        <li className="flex gap-2"><Clock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />{doctor.timings}</li>
      </ul>
      {doctor.isDemo && <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">Fictional demo profile and hospital. Not a real doctor or facility.</p>}
    </motion.div>
  );
}
