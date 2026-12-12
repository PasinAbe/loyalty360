import mongoose from 'mongoose';

const customerSchema = new mongoose.Schema(
  {
    businessId: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, lowercase: true, trim: true },
    // Needed before any WhatsApp / SMS is sent.
    messagingConsent: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// The same phone number may exist in two different businesses, but only once per business.
customerSchema.index({ businessId: 1, phone: 1 }, { unique: true });

export default mongoose.model('Customer', customerSchema);
