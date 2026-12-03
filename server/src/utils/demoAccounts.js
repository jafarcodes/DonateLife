// Demo login accounts for LOCAL DEVELOPMENT ONLY. They are disabled in production (see demoAccessOk).
import { env, isProd } from '../config/env.js';

export const DEMO_DOMAIN = 'demo.donatelife.example';
export const DEMO_PASSWORD = 'Demo@12345';
export const DEMO_ACCOUNTS = {
  donor: { email: `demo.donor@${DEMO_DOMAIN}`, role: 'donor', name: 'Demo Donor' },
  patient: { email: `demo.patient@${DEMO_DOMAIN}`, role: 'seeker', name: 'Demo Patient' },
  doctor: { email: `demo.doctor@${DEMO_DOMAIN}`, role: 'doctor', name: 'Dr. Demo Doctor' },
  admin: { email: `demo.admin@${DEMO_DOMAIN}`, role: 'admin', name: 'Demo Admin' },
};
export const DEMO_EMAILS = Object.values(DEMO_ACCOUNTS).map((a) => a.email);

/** Demo data/accounts may exist in production only if explicitly allowed; the demo ADMIN never works in production. */
export const demoEnabled = () => !isProd || env.allowDemoInProduction;
export const demoAccessOk = (user) => !user.isDemo || (!isProd ? true : env.allowDemoInProduction && user.role !== 'admin');
export const demoRolesAvailable = () => Object.keys(DEMO_ACCOUNTS).filter((r) => !(isProd && r === 'admin'));
