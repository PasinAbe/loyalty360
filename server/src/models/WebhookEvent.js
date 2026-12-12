const { Schema, model } = require('mongoose');

const webhookSchema = new Schema({
  provider: { type: String, required: true }, // 'polar' | 'twilio'
  eventId: { type: String, required: true },
  type: String,
  payload: Schema.Types.Mixed,
  receivedAt: { type: Date, default: Date.now },
});

webhookSchema.index({ provider: 1, eventId: 1 }, { unique: true });

module.exports = model('WebhookEvent', webhookSchema, 'webhook_events');