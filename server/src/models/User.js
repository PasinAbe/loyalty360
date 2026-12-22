
const { Schema, model } = require('mongoose');

const userSchema = new Schema({
  businessId: { type: Schema.Types.ObjectId, ref: 'Business', default: null },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['admin', 'owner', 'cashier', 'customer'], required: true },
  whatsappPhone: {
    type: String,
    trim: true,
    default: null
  },
  active: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = model('User', userSchema);
