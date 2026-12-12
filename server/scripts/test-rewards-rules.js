require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../src/db');
const Business = require('../src/models/Business');
const Customer = require('../src/models/Customer');
const rewards = require('../src/services/rewards');
const rules = require('../src/services/rules');
const { earnPoints, redeemReward } = require('../src/services/points');
const { salesByDay } = require('../src/services/analytics');

(async () => {
  await connectDB();
  const abc = await Business.findOne({ name: 'ABC Supermarket' });
  const royal = await Business.findOne({ name: 'Royal Restaurant' });
  const businessId = abc._id;

  // --- rewards CRUD ---
  const created = await rewards.createReward(businessId, { name: 'Test Reward', pointsCost: 5, businessId: royal._id });
  console.log('created:', created.name, '| businessId taken from token, not body:', String(created.businessId) === String(businessId));

  const updated = await rewards.updateReward(businessId, created._id, { pointsCost: 7 });
  console.log('updated cost:', updated.pointsCost);

  const other = await rewards.updateReward(royal._id, created._id, { pointsCost: 1 });
  console.log('other business can update it:', other !== null, '(expected false)');

  console.log('delete unused reward:', await rewards.deleteReward(businessId, created._id));

  // a reward that was already redeemed is only deactivated
  const cust = await Customer.findOne({ businessId });
  const used = await rewards.createReward(businessId, { name: 'Used Reward', pointsCost: 1 });
  await earnPoints({ businessId, customerId: cust._id, amountMinor: 50000, idempotencyKey: 'trr-earn-' + Date.now() });
  await redeemReward({ businessId, customerId: cust._id, rewardId: used._id, idempotencyKey: 'trr-redeem-' + Date.now() });
  console.log('delete used reward:', await rewards.deleteReward(businessId, used._id));

  // --- loyalty rules ---
  console.log('current rule:', (await rules.getRule(businessId)).spendPerPoint);
  console.log('saved rule:', (await rules.saveRule(businessId, { spendPerPoint: 5000 })).spendPerPoint);
  try {
    await rules.saveRule(businessId, { spendPerPoint: -5 });
    console.log('FAIL: invalid rule accepted');
  } catch (e) {
    console.log('OK: invalid rule rejected:', e.message);
  }
  await rules.saveRule(businessId, { spendPerPoint: 10000 }); // restore

  // --- points earned and redeemed per day ---
  const days = await salesByDay(String(businessId), 14);
  console.log('days returned:', days.length, '(expected 14)');
  console.log('today:', days[days.length - 1]);

  await mongoose.disconnect();
})();
