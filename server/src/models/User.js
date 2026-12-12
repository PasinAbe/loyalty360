import mongoose from 'mongoose';

export const ROLES = ['admin', 'owner', 'cashier', 'customer'];

const userSchema = new mongoose.Schema(
  {
    // Platform admin has no businessId. Everyone else belongs to exactly one business.
    businessId: { type: String, default: null, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true, unique: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ROLES, required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);
