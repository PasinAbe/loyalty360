const { Schema, model } = require('mongoose');

const accountSchema = new Schema({
  businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true },
  customerId: { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
  points: { type: Number, default: 0, min: 0 },
  lifetimePoints: { type: Number, default: 0 },
}, { timestamps: true });

accountSchema.index({ businessId: 1, customerId: 1 }, { unique: true });

module.exports = model('LoyaltyAccount', accountSchema);
