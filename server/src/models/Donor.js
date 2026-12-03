import mongoose from 'mongoose';

const donorSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    bloodGroup: { type: String, enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'], required: true },
    city: { type: String, required: true, trim: true },
    district: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    // Approximate (rounded) coordinates only - never an exact address
    location: { lat: Number, lng: Number },
    dateOfBirth: { type: Date, select: false }, // private: never returned publicly
    gender: { type: String, enum: ['male', 'female', 'other', 'prefer_not_to_say'], select: false }, // private
    address: { type: String, trim: true, maxlength: 200, select: false }, // private: never returned publicly
    isAvailable: { type: Boolean, default: true },
    consentToContact: { type: Boolean, default: false },
    showPhone: { type: Boolean, default: false },
    lastDonationDate: Date,
    isDemo: { type: Boolean, default: false, index: true },
    seedKey: { type: String, unique: true, sparse: true },
    verificationStatus: { type: String, enum: ['unverified', 'pending', 'verified', 'rejected'], default: 'unverified' },
  },
  { timestamps: true }
);
donorSchema.index({ bloodGroup: 1, district: 1, city: 1 });
donorSchema.index({ isAvailable: 1, verificationStatus: 1, consentToContact: 1 });

export default mongoose.model('Donor', donorSchema);
