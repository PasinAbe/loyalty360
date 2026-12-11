const { Schema, model } = require('mongoose');

const userSchema = new Schema({
  businessId: { type: Schema.Types.ObjectId, ref: 'Business', default: null }, // null for the platform admin
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['admin', 'owner', 'cashier', 'customer'], required: true },
  active: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = model('User', userSchema);
