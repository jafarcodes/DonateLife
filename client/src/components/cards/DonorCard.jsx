import { MapPin, BadgeCheck } from 'lucide-react';
import { motion } from 'motion/react';
import { Badge, Button } from '../common/ui';

export default function DonorCard({ donor, onContact }) {
  return (
    <motion.div whileHover={{ y: -4 }} className="card flex flex-col gap-4 p-5">
      <div className="flex items-start gap-3">
        {donor.photoUrl ? <img src={donor.photoUrl} alt="" className="h-12 w-12 rounded-full object-cover" /> : <div className="grid h-12 w-12 place-items-center rounded-full bg-blush font-bold text-brand">{donor.name?.[0]}</div>}
        <div className="min-w-0 flex-1">
          <h3 className="flex items-center gap-1 truncate font-semibold">{donor.name}{donor.verified && <BadgeCheck className="h-4 w-4 text-emerald-600" aria-label="Verified" />}</h3>
          <p className="flex items-center gap-1 text-sm text-slate-500"><MapPin className="h-3.5 w-3.5" />{donor.city}, {donor.district}</p>
        </div>
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand font-display text-lg font-extrabold text-white">{donor.bloodGroup}</span>
      </div>
      <div className="flex items-center justify-between">
        <div className="flex gap-2"><Badge tone={donor.isAvailable ? 'green' : 'gray'}>{donor.isAvailable ? 'Available' : 'Unavailable'}</Badge>{donor.distanceKm != null && <Badge tone="blue">{donor.distanceKm} km</Badge>}{donor.isDemo && <Badge tone="amber">Demo profile</Badge>}</div>
        {onContact && <Button size="sm" onClick={() => onContact(donor)}>Request contact</Button>}
      </div>
    </motion.div>
  );
}
