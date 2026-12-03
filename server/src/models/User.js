import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true, maxlength: 20 },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['donor', 'seeker', 'doctor', 'hospital', 'admin'], default: 'seeker', index: true },
    status: { type: String, enum: ['active', 'suspended'], default: 'active', index: true },
    isApproved: { type: Boolean, default: true }, // hospital accounts need admin approval
    photoUrl: String,
    notificationPrefs: {
      inApp: { type: Boolean, default: true },
      email: { type: Boolean, default: true },
    },
    isDemo: { type: Boolean, default: false, index: true }, // fictional demo account/profile
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);
