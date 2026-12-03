import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  tokenHash: { type: String, required: true, unique: true }, // only the SHA-256 hash is stored
  expiresAt: { type: Date, required: true, index: { expires: 0 } }, // TTL: Mongo removes it automatically
});

export default mongoose.model('PasswordResetToken', schema);
