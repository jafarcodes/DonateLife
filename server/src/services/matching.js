import Donor from '../models/Donor.js';
import { ciExact, distanceKm } from '../utils/helpers.js';

/**
 * Finds POTENTIAL donors only. It filters on exact blood-group match, location, availability,
 * verification and consent. It never decides medical eligibility or transfusion compatibility.
 */
export async function findMatchingDonors({ bloodGroup, city, district, lat, lng, radiusKm, limit = 50 }) {
  const filter = { bloodGroup, isAvailable: true, verificationStatus: 'verified', consentToContact: true };
  if (district) filter.district = ciExact(district);
  if (city) filter.city = ciExact(city);

  const donors = await Donor.find(filter).populate({ path: 'user', match: { status: 'active' }, select: 'name photoUrl' }).limit(300).lean();
  let results = donors.filter((d) => d.user);

  const origin = Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
  if (origin) {
    results = results.map((d) => ({ ...d, distanceKm: d.location?.lat != null ? Math.round(distanceKm(origin, d.location) * 10) / 10 : null }));
    if (radiusKm) results = results.filter((d) => d.distanceKm == null || d.distanceKm <= radiusKm);
    results.sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
  }
  return results.slice(0, limit).map(toPublicDonor);
}

/** Public view: no phone, email, date of birth, age, gender, address or last-donation date. */
export const toPublicDonor = (d) => ({
  id: d._id,
  name: d.user?.name,
  photoUrl: d.user?.photoUrl,
  bloodGroup: d.bloodGroup,
  city: d.city,
  district: d.district,
  state: d.state,
  location: d.location,
  isAvailable: d.isAvailable,
  verified: d.verificationStatus === 'verified',
  isDemo: Boolean(d.isDemo),
  distanceKm: d.distanceKm ?? null,
});
