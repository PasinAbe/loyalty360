const { Schema, model } = require('mongoose');

const msgSchema = new Schema({
  businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true },
  customerId: { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
  channel: { type: String, enum: ['whatsapp', 'sms'], required: true },
  template: String,
  status: { type: String, default: 'queued' },
  providerMessageId: String,
}, { timestamps: true });

msgSchema.index({ businessId: 1, createdAt: -1 });

module.exports = model('MessageLog', msgSchema);
