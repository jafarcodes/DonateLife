import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api, { TOKEN_KEY } from '../services/api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [donor, setDonor] = useState(null);
  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));

  const refresh = useCallback(async () => {
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.data.user);
      setDonor(data.data.donor);
      setDoctor(data.data.doctor);
    } catch {
      setUser(null); setDonor(null); setDoctor(null);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { if (localStorage.getItem(TOKEN_KEY)) refresh(); }, [refresh]);
  useEffect(() => {
    const onLogout = () => { setUser(null); setDonor(null); setDoctor(null); };
    window.addEventListener('donatelife:logout', onLogout);
    return () => window.removeEventListener('donatelife:logout', onLogout);
  }, []);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem(TOKEN_KEY, data.data.token);
    await refresh();
    return data.data.user;
  };
  const demoLogin = async (role) => {
    const { data } = await api.post('/auth/demo-login', { role });
    localStorage.setItem(TOKEN_KEY, data.data.token);
    await refresh();
    return data.data.user;
  };
  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem(TOKEN_KEY, data.data.token);
    await refresh();
    return data.data.user;
  };
  const logout = async () => {
    try { await api.post('/auth/logout'); } catch { /* ignore */ }
    localStorage.removeItem(TOKEN_KEY);
    setUser(null); setDonor(null); setDoctor(null);
  };

  const value = useMemo(() => ({ user, donor, doctor, loading, login, demoLogin, register, logout, refresh }), [user, donor, doctor, loading, refresh]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
