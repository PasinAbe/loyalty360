const { Schema, model } = require('mongoose');

const rewardSchema = new Schema({
  businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true },
  name: { type: String, required: true, trim: true },
  pointsCost: { type: Number, required: true, min: 1 },
  active: { type: Boolean, default: true },
}, { timestamps: true });

rewardSchema.index({ businessId: 1, active: 1 });

module.exports = model('Reward', rewardSchema);
