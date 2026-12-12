
const { Schema, model } = require('mongoose');

const webhookSchema = new Schema({
  provider: {
    type: String,
    required: true
  },
  eventId: {
    type: String,
    required: true
  },
  type: String,
  payload: Schema.Types.Mixed,

  status: {
    type: String,
    enum: ['received', 'processed', 'failed'],
    default: 'received'
  },

  error: String,

  receivedAt: {
    type: Date,
    default: Date.now
  },

  processedAt: Date
});

webhookSchema.index(
  { provider: 1, eventId: 1 },
  { unique: true }
);

module.exports = model(
  'WebhookEvent',
  webhookSchema,
  'webhook_events'
);
