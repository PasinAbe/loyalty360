require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../src/db');
const Business = require('../src/models/Business');
const Customer = require('../src/models/Customer');
const { earnPoints } = require('../src/services/points');

(async () => {
  await connectDB();
  const abc = await Business.findOne({ name: 'ABC Supermarket' });
  const royal = await Business.findOne({ name: 'Royal Restaurant' });
  const cust = await Customer.findOne({ businessId: abc._id });
  const royalCust = await Customer.findOne({ businessId: royal._id });

  const args = {
    businessId: abc._id, customerId: cust._id,
    amountMinor: 125000, idempotencyKey: 'test-' + Date.now(),
  };

  const a = await earnPoints(args);
  console.log('1st:', a.pointsEarned, 'points, balance', a.balance, 'duplicate:', a.duplicate);

  const b = await earnPoints(args); // එකම key එක
  console.log('2nd:', 'balance', b.balance, 'duplicate:', b.duplicate); // balance එකම, duplicate: true

  try {
    await earnPoints({ ...args, customerId: royalCust._id, idempotencyKey: 'x-' + Date.now() });
    console.log('FAIL: cross-tenant allowed');
  } catch (e) {
    console.log('OK: cross-tenant blocked:', e.message); // Customer not found
  }

  await mongoose.disconnect();
})();
