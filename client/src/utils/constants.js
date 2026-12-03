export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
export const URGENCY = ['Normal', 'Urgent', 'Emergency'];
export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
export const toInputDate = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');
export const MEDICAL_DISCLAIMER = 'DonateLife only helps you find and coordinate potential donors. It does not decide medical eligibility or blood compatibility. Always confirm with qualified healthcare professionals.';
export const SPECIALTIES = ['General Physician', 'Hematologist', 'Cardiologist', 'Emergency Medicine', 'Pediatrician', 'General Surgeon', 'Orthopedic', 'Gynecologist', 'Dermatologist', 'ENT', 'Dentist', 'Ophthalmologist'];
export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const GENDERS = [{ value: 'male', label: 'Male' }, { value: 'female', label: 'Female' }, { value: 'other', label: 'Other' }, { value: 'prefer_not_to_say', label: 'Prefer not to say' }];
export const initial = (name = '') => name.replace(/^Dr\.?\s+/i, '')[0] || '?';
