import { useCallback, useEffect, useState } from 'react';
import api, { errMsg } from '../services/api';

/** GET helper with loading/error state. Pass params as an object; refetches when they change. */
export function useFetch(url, params, { enabled = true } = {}) {
  const [state, setState] = useState({ data: null, pagination: null, extra: null, loading: enabled, error: '' });
  const key = JSON.stringify(params || {});
  const load = useCallback(async () => {
    if (!enabled) return;
    setState((s) => ({ ...s, loading: true, error: '' }));
    try {
      const { data } = await api.get(url, { params: JSON.parse(key) });
      setState({ data: data.data, pagination: data.pagination || null, extra: data, loading: false, error: '' });
    } catch (e) {
      setState((s) => ({ ...s, loading: false, error: errMsg(e) }));
    }
  }, [url, key, enabled]);
  useEffect(() => { load(); }, [load]);
  return { ...state, reload: load };
}
