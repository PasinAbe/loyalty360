const { Schema, model } = require('mongoose');

const customerSchema = new Schema({
  businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true },
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true }, // E.164: +94771234567
  consentWhatsApp: { type: Boolean, default: false },
  consentAt: Date,
  userId: { type: Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

customerSchema.index({ businessId: 1, phone: 1 }, { unique: true });
customerSchema.index({ businessId: 1, name: 1 });

module.exports = model('Customer', customerSchema);
