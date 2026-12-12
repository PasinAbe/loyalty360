const { Schema, model } = require('mongoose');

const txSchema = new Schema({
  businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true },
  customerId: { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
  cashierId: { type: Schema.Types.ObjectId, ref: 'User' },
  type: { type: String, enum: ['earn', 'redeem'], required: true },
  amountMinor: { type: Number, default: 0 },   // purchase amount in cents (earn)
  points: { type: Number, required: true },    // + earn, - redeem
  balanceAfter: { type: Number, required: true },
  rewardId: { type: Schema.Types.ObjectId, ref: 'Reward' },
  idempotencyKey: { type: String, required: true },
}, { timestamps: true });

txSchema.index({ businessId: 1, idempotencyKey: 1 }, { unique: true });
txSchema.index({ businessId: 1, createdAt: -1 });
txSchema.index({ businessId: 1, customerId: 1, createdAt: -1 });

module.exports = model('Transaction', txSchema);
