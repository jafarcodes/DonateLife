import mongoose from 'mongoose';

const contactRequestSchema = new mongoose.Schema(
  {
    seeker: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    donor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    request: { type: mongoose.Schema.Types.ObjectId, ref: 'BloodRequest' },
    initiatedBy: { type: String, enum: ['seeker', 'donor'], required: true },
    message: { type: String, trim: true, maxlength: 400 },
    // Contact details are shared only once the donor has accepted (or initiated)
    status: { type: String, enum: ['pending', 'accepted', 'declined'], default: 'pending' },
  },
  { timestamps: true }
);
contactRequestSchema.index({ seeker: 1, donor: 1, request: 1 }, { unique: true });

export default mongoose.model('ContactRequest', contactRequestSchema);
