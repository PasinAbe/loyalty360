require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../src/db');
const Business = require('../src/models/Business');
const User = require('../src/models/User');
const Customer = require('../src/models/Customer');
const LoyaltyRule = require('../src/models/LoyaltyRule');
const LoyaltyAccount = require('../src/models/LoyaltyAccount');
const Reward = require('../src/models/Reward');
const Transaction = require('../src/models/Transaction');
const WebhookEvent = require('../src/models/WebhookEvent');
const MessageLog = require('../src/models/MessageLog');

// Resets the DEMO STATE without wiping the database (unlike seed.js):
//  - plan back to "free" and status "active", Polar subscription id removed
//  - loyalty rule and the three seed rewards restored
//  - customers created during rehearsals (anything that is not a seed customer) removed,
//    together with their accounts, transactions and message logs
//  - webhook_events and message_logs cleared
// Seed customers, seed history and all users stay untouched.
//
// Usage (from the server folder):
//   node scripts/reset-demo.js          -> preview only, nothing is changed
//   node scripts/reset-demo.js --yes    -> apply

const DEMO = {
  'ABC Supermarket': {
    spendPerPoint: 10000, // Rs.100 = 1 point
    seedPhones: ['+94771000001', '+94771000002', '+94771000003', '+94771000004'],
    rewards: [
      { name: 'Rs.200 Discount', pointsCost: 50 },
      { name: 'Free Shopping Bag', pointsCost: 20 },
      { name: 'Rs.1,000 Gift Voucher', pointsCost: 200 },
    ],
  },
  'Royal Restaurant': {
    spendPerPoint: 20000, // Rs.200 = 1 point
    seedPhones: ['+94772000001', '+94772000002', '+94772000003'],
    rewards: [
      { name: 'Free Dessert', pointsCost: 30 },
      { name: 'Free Soft Drink', pointsCost: 15 },
      { name: 'Rs.1,500 Dinner Voucher', pointsCost: 150 },
    ],
  },
};

(async () => {
  await connectDB();
  const apply = process.argv.includes('--yes');
  console.log(`Target database: ${mongoose.connection.host} / ${mongoose.connection.name}`);
  console.log(apply ? 'Mode: APPLY' : 'Mode: preview only (add --yes to apply)');

  for (const [name, cfg] of Object.entries(DEMO)) {
    const biz = await Business.findOne({ name });
    if (!biz) { console.log(`\n${name}: business not found, skipped`); continue; }
    const businessId = biz._id;

    const extras = await Customer.find({ businessId, phone: { $nin: cfg.seedPhones } });
    console.log(`\n${name}: plan=${biz.plan}, status=${biz.status}, extra customers to remove: ${extras.length}`);
    extras.forEach((c) => console.log(`  - ${c.name} (${c.phone})`));
    if (!apply) continue;

    const ids = extras.map((c) => c._id);
    const userIds = extras.map((c) => c.userId).filter(Boolean);
    await LoyaltyAccount.deleteMany({ businessId, customerId: { $in: ids } });
    await Transaction.deleteMany({ businessId, customerId: { $in: ids } });
    await MessageLog.deleteMany({ businessId, customerId: { $in: ids } });
    await Customer.deleteMany({ businessId, _id: { $in: ids } });
    if (userIds.length) await User.deleteMany({ _id: { $in: userIds }, role: 'customer' });

    await Business.updateOne(
      { _id: businessId },
      { $set: { plan: 'free', status: 'active' }, $unset: { polarSubscriptionId: '' } }
    );
    await User.updateMany({ businessId }, { $set: { active: true } });
    await LoyaltyRule.updateOne(
      { businessId },
      { $set: { spendPerPoint: cfg.spendPerPoint, active: true } },
      { upsert: true }
    );
    for (const r of cfg.rewards) {
      await Reward.updateOne(
        { businessId, name: r.name },
        { $set: { pointsCost: r.pointsCost, active: true } },
        { upsert: true }
      );
    }
    console.log('  reset done');
  }

  if (apply) {
    const w = await WebhookEvent.deleteMany({});
    const m = await MessageLog.deleteMany({});
    console.log(`\nCleared ${w.deletedCount} webhook events and ${m.deletedCount} message logs`);
    console.log('Run "node scripts/reconcile.js" to confirm ledger and balances still match.');
  }

  await mongoose.disconnect();
})();
