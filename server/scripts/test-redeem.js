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

<<<<<<< HEAD

  await LoyaltyAccount.updateOne({ businessId: abc._id, customerId: cust._id }, { $set: { points: 120 } });

  
=======
  await LoyaltyAccount.updateOne({ businessId: abc._id, customerId: cust._id }, { $set: { points: 120 } });

>>>>>>> 4587977e504ac39d75a90b0d97ce627bbe3abea8
  const k = 'r-' + Date.now();
  const r1 = await redeemReward({ ...base, idempotencyKey: k });
  const r2 = await redeemReward({ ...base, idempotencyKey: k });
  console.log('same key:', r1.balance, r2.balance, 'duplicate:', r2.duplicate); 


<<<<<<< HEAD
 
=======
>>>>>>> 4587977e504ac39d75a90b0d97ce627bbe3abea8
  const results = await Promise.allSettled(
    [1, 2, 3, 4, 5].map((i) => redeemReward({ ...base, idempotencyKey: `c-${Date.now()}-${i}` }))
  );
  const ok = results.filter((r) => r.status === 'fulfilled').length;
  const failed = results.filter((r) => r.status === 'rejected').map((r) => r.reason.message);
  const final = await LoyaltyAccount.findOne({ businessId: abc._id, customerId: cust._id });
  console.log('concurrent: success =', ok, 'failed =', failed.length, 'final balance =', final.points);
<<<<<<< HEAD
 
=======
  
>>>>>>> 4587977e504ac39d75a90b0d97ce627bbe3abea8

  await mongoose.disconnect();
})();
