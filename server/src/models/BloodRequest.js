import mongoose from 'mongoose';

const bloodRequestSchema = new mongoose.Schema(
  {
    requester: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    patientRef: { type: String, trim: true, maxlength: 60 }, // reference/initials only, not full medical identity
    bloodGroup: { type: String, enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'], required: true },
    hospitalName: { type: String, required: true, trim: true, maxlength: 120 },
    hospitalLocation: { type: String, trim: true, maxlength: 160 },
    hospital: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital' },
    city: { type: String, required: true, trim: true },
    district: { type: String, required: true, trim: true },
    state: { type: String, trim: true },
    location: { lat: Number, lng: Number },
    unitsRequested: { type: Number, required: true, min: 1, max: 20 },
    requiredDate: { type: Date, required: true },
    urgency: { type: String, enum: ['Normal', 'Urgent', 'Emergency'], default: 'Normal' },
    contactName: { type: String, trim: true, maxlength: 80 },
    contactPhone: { type: String, required: true, trim: true, maxlength: 20 },
    description: { type: String, trim: true, maxlength: 600 },
    status: {
      type: String,
      enum: ['Pending', 'Under Review', 'Active', 'Fulfilled', 'Cancelled', 'Rejected'],
      default: 'Pending',
      index: true,
    },
    adminNote: { type: String, trim: true, maxlength: 300 },
    isDemo: { type: Boolean, default: false, index: true },
    seedKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true }
);
bloodRequestSchema.index({ status: 1, bloodGroup: 1, district: 1, requiredDate: 1 });

export default mongoose.model('BloodRequest', bloodRequestSchema);
