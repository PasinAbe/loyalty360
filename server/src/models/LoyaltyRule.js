const { Schema, model } = require('mongoose');

const ruleSchema = new Schema({
  businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true },
  spendPerPoint: { type: Number, required: true, min: 1 }, // cents. 10000 = රු.100 ට 1 point
  active: { type: Boolean, default: true },
}, { timestamps: true });

ruleSchema.index({ businessId: 1 }, { unique: true });

module.exports = model('LoyaltyRule', ruleSchema);
