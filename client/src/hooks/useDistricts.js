import { useEffect, useState } from 'react';
import api from '../services/api';

let cache = null;
let inflight = null;

/** The 38 Tamil Nadu districts with live donor/doctor counts, fetched from the backend (not hardcoded). */
export function useDistricts() {
  const [districts, setDistricts] = useState(cache || []);
  const [loading, setLoading] = useState(!cache);
  useEffect(() => {
    if (cache) return;
    inflight = inflight || api.get('/districts').then((r) => { cache = r.data.data; return cache; }).finally(() => { inflight = null; });
    inflight.then((d) => { setDistricts(d); setLoading(false); }).catch(() => setLoading(false));
  }, []);
  return { districts, loading, names: districts.map((d) => d.name) };
}
export const clearDistrictCache = () => { cache = null; };
