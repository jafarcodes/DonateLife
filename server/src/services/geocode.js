import { roundCoord } from '../utils/helpers.js';

/** City-level geocoding via OpenStreetMap Nominatim. Fails silently; coordinates are rounded for privacy. */
export async function geocodePlace({ city, district, state }) {
  try {
    const q = [city, district, state, 'India'].filter(Boolean).join(', ');
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`, {
      headers: { 'User-Agent': 'DonateLife-College-Project/1.0' },
      signal: AbortSignal.timeout(4000),
    });
    const [hit] = await res.json();
    if (!hit) return undefined;
    return { lat: roundCoord(Number(hit.lat)), lng: roundCoord(Number(hit.lon)) };
  } catch {
    return undefined;
  }
}
