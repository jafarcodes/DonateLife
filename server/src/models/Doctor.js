import mongoose from 'mongoose';

export const SPECIALTIES = ['General Physician', 'Hematologist', 'Cardiologist', 'Emergency Medicine', 'Pediatrician', 'General Surgeon', 'Orthopedic', 'Gynecologist', 'Dermatologist', 'ENT', 'Dentist', 'Ophthalmologist'];
export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const doctorSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', unique: true, sparse: true }, // login account (email/phone live on User)
    name: { type: String, required: true, trim: true, maxlength: 80 },
    specialty: { type: String, enum: SPECIALTIES, required: true, index: true },
    hospitalName: { type: String, required: true, trim: true, maxlength: 120 },
    district: { type: String, required: true, trim: true, index: true },
    city: { type: String, required: true, trim: true, index: true },
    state: { type: String, default: 'Tamil Nadu', trim: true },
    address: { type: String, required: true, trim: true, maxlength: 200 },
    experienceYears: { type: Number, required: true, min: 0, max: 60 },
    consultationFee: { type: Number, required: true, min: 0 }, // INR
    availableDays: [{ type: String, enum: DAYS }],
    timings: { type: String, trim: true, maxlength: 120 },
    photoUrl: { type: String, default: null }, // null => frontend shows a placeholder avatar
    isAvailable: { type: Boolean, default: true }, // currently accepting patients
    isVerified: { type: Boolean, default: false }, // set by an administrator
    isDemo: { type: Boolean, default: false, index: true }, // true = fictional sample profile, never a real professional
    isActive: { type: Boolean, default: true }, // admin can deactivate (hides from public)
    seedKey: { type: String, unique: true, sparse: true }, // makes the seed script idempotent
  },
  { timestamps: true }
);
doctorSchema.index({ district: 1, specialty: 1 });

export default mongoose.model('Doctor', doctorSchema);
