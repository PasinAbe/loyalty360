require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../src/db');
const Business = require('../src/models/Business');
const Customer = require('../src/models/Customer');
const Reward = require('../src/models/Reward');
const LoyaltyAccount = require('../src/models/LoyaltyAccount');
const { redeemReward } = require('../src/services/points');

(async () => {
  await connectDB();
  const abc = await Business.findOne({ name: 'ABC Supermarket' });
  const cust = await Customer.findOne({ businessId: abc._id });
  const reward = await Reward.findOne({ businessId: abc._id, pointsCost: 50 });
  const base = { businessId: abc._id, customerId: cust._id, rewardId: reward._id };

  // 1) balance එක හරියටම points 120 කරන්න (reward = 50, ඒ නිසා 2ක් විතරයි ගන්න පුළුවන්)
  await LoyaltyAccount.updateOne({ businessId: abc._id, customerId: cust._id }, { $set: { points: 120 } });

  // 2) එකම key දෙපාරක්: එක සැරයයි අඩු වෙන්න ඕනේ
  const k = 'r-' + Date.now();
  const r1 = await redeemReward({ ...base, idempotencyKey: k });
  const r2 = await redeemReward({ ...base, idempotencyKey: k });
  console.log('same key:', r1.balance, r2.balance, 'duplicate:', r2.duplicate); // 70 70 true

  // 3) එකවර redeem 5ක් (ඉතුරු වෙන්නේ 70, ඒ නිසා 1ක් විතරයි සාර්ථක වෙන්න ඕනේ)
  const results = await Promise.allSettled(
    [1, 2, 3, 4, 5].map((i) => redeemReward({ ...base, idempotencyKey: `c-${Date.now()}-${i}` }))
  );
  const ok = results.filter((r) => r.status === 'fulfilled').length;
  const failed = results.filter((r) => r.status === 'rejected').map((r) => r.reason.message);
  const final = await LoyaltyAccount.findOne({ businessId: abc._id, customerId: cust._id });
  console.log('concurrent: success =', ok, 'failed =', failed.length, 'final balance =', final.points);
  // success = 1, final balance = 20 (කවදාවත් negative නෑ)

  await mongoose.disconnect();
})();
