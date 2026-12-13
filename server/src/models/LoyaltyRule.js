const { Schema, model } = require('mongoose');

const ruleSchema = new Schema({
  businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true },
  spendPerPoint: { type: Number, required: true, min: 1 }, // minor units (cents). 10000 = 1 point per Rs.100
  active: { type: Boolean, default: true },
}, { timestamps: true });

ruleSchema.index({ businessId: 1 }, { unique: true });

module.exports = model('LoyaltyRule', ruleSchema);
