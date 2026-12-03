import mongoose from 'mongoose';

const complaintSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    category: { type: String, enum: ['complaint', 'contact', 'abuse', 'other'], default: 'complaint' },
    name: { type: String, trim: true, maxlength: 80 },
    email: { type: String, trim: true, lowercase: true },
    subject: { type: String, required: true, trim: true, maxlength: 120 },
    message: { type: String, required: true, trim: true, maxlength: 1000 },
    status: { type: String, enum: ['open', 'in_progress', 'resolved'], default: 'open', index: true },
    adminResponse: { type: String, trim: true, maxlength: 600 },
  },
  { timestamps: true }
);

export default mongoose.model('Complaint', complaintSchema);
