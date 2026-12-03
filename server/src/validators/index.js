import { z } from 'zod';
import { BLOOD_GROUPS } from '../utils/helpers.js';
import { DISTRICTS } from '../utils/districts.js';
import { SPECIALTIES, DAYS } from '../models/Doctor.js';

const bloodGroup = z.enum(BLOOD_GROUPS, { errorMap: () => ({ message: 'Select a valid blood group' }) });
const district = z.enum(DISTRICTS, { errorMap: () => ({ message: 'Select a valid Tamil Nadu district' }) });
const phone = z.string().trim().regex(/^[+]?[0-9\s-]{8,15}$/, 'Enter a valid phone number');
const text = (min, max, label) => z.string().trim().min(min, `${label} is required`).max(max, `${label} is too long`);
const password = z.string().min(8, 'Password must be at least 8 characters').max(72).regex(/[A-Za-z]/, 'Password needs a letter').regex(/[0-9]/, 'Password needs a number');
const optionalNum = z.coerce.number().optional();
const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

export const donorProfileSchema = z.object({
  bloodGroup,
  city: text(2, 60, 'City'),
  district,
  state: text(2, 60, 'State'),
  gender: z.enum(['male', 'female', 'other', 'prefer_not_to_say']).optional(),
  address: z.string().trim().max(200).optional(),
  dateOfBirth: z.coerce.date().optional().refine((d) => !d || (d > new Date('1930-01-01') && d <= new Date(new Date().setFullYear(new Date().getFullYear() - 18))), 'You must be at least 18 years old'),
  isAvailable: z.boolean().optional(),
  consentToContact: z.boolean().optional(),
  showPhone: z.boolean().optional(),
  lastDonationDate: z.coerce.date().optional().refine((d) => !d || d <= new Date(), 'Last donation date cannot be in the future'),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
});

export const doctorProfileSchema = z.object({
  specialty: z.enum(SPECIALTIES, { errorMap: () => ({ message: 'Select a specialty' }) }),
  hospitalName: text(2, 120, 'Hospital or clinic'),
  district,
  city: text(2, 60, 'City or town'),
  address: text(5, 200, 'Address'),
  experienceYears: z.coerce.number().min(0).max(60),
  consultationFee: z.coerce.number().min(0).max(100000),
  availableDays: z.array(z.enum(DAYS)).optional(),
  timings: z.string().trim().max(120).optional(),
});

export const registerSchema = z
  .object({
    name: text(2, 80, 'Name'),
    email: z.string().trim().toLowerCase().email('Enter a valid email'),
    phone,
    password,
    role: z.enum(['donor', 'seeker', 'doctor', 'hospital']),
    donor: donorProfileSchema.extend({ dateOfBirth: z.coerce.date({ errorMap: () => ({ message: 'Date of birth is required' }) }).refine((d) => d <= new Date(new Date().setFullYear(new Date().getFullYear() - 18)) && d > new Date('1930-01-01'), 'You must be at least 18 years old') }).optional(),
    doctor: doctorProfileSchema.optional(),
  })
  .superRefine((v, ctx) => {
    if (v.role === 'donor' && !v.donor) ctx.addIssue({ code: 'custom', path: ['donor'], message: 'Donor details are required' });
    if (v.role === 'doctor' && !v.doctor) ctx.addIssue({ code: 'custom', path: ['doctor'], message: 'Doctor details are required' });
  });

export const doctorUpdateSchema = doctorProfileSchema.partial();
export const doctorAvailabilitySchema = z.object({ isAvailable: z.boolean().optional(), availableDays: z.array(z.enum(DAYS)).optional(), timings: z.string().trim().max(120).optional() });
export const demoLoginSchema = z.object({ role: z.enum(['donor', 'patient', 'doctor', 'admin']) });
export const activeSchema = z.object({ active: z.boolean() });
export const doctorVerifySchema = z.object({ verified: z.boolean() });

export const loginSchema = z.object({ email: z.string().trim().toLowerCase().email('Enter a valid email'), password: z.string().min(1, 'Password is required') });
export const forgotSchema = z.object({ email: z.string().trim().toLowerCase().email('Enter a valid email') });
export const resetSchema = z.object({ token: z.string().min(20), password });

export const profileSchema = z.object({
  name: text(2, 80, 'Name').optional(),
  phone: phone.optional(),
  notificationPrefs: z.object({ inApp: z.boolean(), email: z.boolean() }).partial().optional(),
});

export const availabilitySchema = z.object({ isAvailable: z.boolean() });

export const requestSchema = z.object({
  patientRef: z.string().trim().max(60).optional(),
  bloodGroup,
  hospitalName: text(2, 120, 'Hospital name'),
  hospitalLocation: z.string().trim().max(160).optional(),
  hospital: objectId.optional(),
  city: text(2, 60, 'City'),
  district,
  state: z.string().trim().max(60).optional(),
  unitsRequested: z.coerce.number().int().min(1).max(20),
  requiredDate: z.coerce.date().refine((d) => d >= new Date(Date.now() - 24 * 3600 * 1000), 'Required date cannot be in the past'),
  urgency: z.enum(['Normal', 'Urgent', 'Emergency']).default('Normal'),
  contactName: z.string().trim().max(80).optional(),
  contactPhone: phone,
  description: z.string().trim().max(600).optional(),
});
export const requestUpdateSchema = requestSchema.partial();
export const statusSchema = z.object({
  status: z.enum(['Pending', 'Under Review', 'Active', 'Fulfilled', 'Cancelled', 'Rejected']),
  adminNote: z.string().trim().max(300).optional(),
});

export const matchingQuery = z.object({
  bloodGroup,
  city: z.string().trim().max(60).optional(),
  district: z.string().trim().max(60).optional(),
  lat: optionalNum,
  lng: optionalNum,
  radiusKm: optionalNum,
});

export const contactRequestSchema = z.object({ donorId: objectId, requestId: objectId.optional(), message: z.string().trim().max(400).optional() });
export const contactDecisionSchema = z.object({ status: z.enum(['accepted', 'declined']) });
export const respondSchema = z.object({ message: z.string().trim().max(400).optional() });

export const donationSchema = z.object({
  hospitalName: text(2, 120, 'Hospital or donation center'),
  donationDate: z.coerce.date().refine((d) => d <= new Date(), 'Donation date cannot be in the future'),
  requestId: objectId.optional(),
});
export const verifyDonationSchema = z.object({ status: z.enum(['verified', 'rejected']), note: z.string().trim().max(300).optional() });
export const verifyUserSchema = z.object({ status: z.enum(['verified', 'rejected']).default('verified') });
export const suspendSchema = z.object({ suspended: z.boolean() });

export const hospitalSchema = z.object({
  name: text(2, 120, 'Name'), city: text(2, 60, 'City'), district: text(2, 60, 'District'), state: text(2, 60, 'State'),
  address: z.string().trim().max(200).optional(), phone: z.string().trim().max(20).optional(),
  lat: z.number().min(-90).max(90).optional(), lng: z.number().min(-180).max(180).optional(), isActive: z.boolean().optional(),
});
export const complaintSchema = z.object({ subject: text(3, 120, 'Subject'), message: text(10, 1000, 'Message'), category: z.enum(['complaint', 'abuse', 'other']).default('complaint') });
export const contactFormSchema = z.object({ name: text(2, 80, 'Name'), email: z.string().trim().toLowerCase().email('Enter a valid email'), subject: text(3, 120, 'Subject'), message: text(10, 1000, 'Message') });
export const complaintUpdateSchema = z.object({ status: z.enum(['open', 'in_progress', 'resolved']), adminResponse: z.string().trim().max(600).optional() });

export const doctorSchema = doctorProfileSchema.extend({
  name: text(2, 80, 'Name'),
  state: z.string().trim().max(60).optional(),
  photoUrl: z.string().url().optional(),
  isDemo: z.boolean().optional(),
  isActive: z.boolean().optional(),
  isVerified: z.boolean().optional(),
  isAvailable: z.boolean().optional(),
});
