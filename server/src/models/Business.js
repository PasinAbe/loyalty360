const { Schema, model } = require('mongoose');

const businessSchema = new Schema({
  name: { type: String, required: true, trim: true },
  status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  plan: { type: String, enum: ['free', 'paid'], default: 'free' },
  polarSubscriptionId: String,
}, { timestamps: true });

module.exports = model('Business', businessSchema);
