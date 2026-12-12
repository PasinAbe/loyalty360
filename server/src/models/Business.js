import mongoose from 'mongoose';

const businessSchema = new mongoose.Schema(
  {
    // Human-readable tenant key, e.g. "biz_abc". Copied into every tenant-owned document.
    businessId: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true },
    isActive: { type: Boolean, default: true },
    // Loyalty rule owned by A, used by B's points engine.
    loyaltyRule: {
      pointsPerCurrencyUnit: { type: Number, default: 1 }, // e.g. 1 point per Rs 100
      currencyUnitSize: { type: Number, default: 100 },
    },
    plan: { type: String, enum: ['free', 'paid'], default: 'free' },
  },
  { timestamps: true }
);

export default mongoose.model('Business', businessSchema);
