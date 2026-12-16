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
//  - loyalty rule restored; the three demo rewards are matched by POINTS COST (not by name),
//    so renamed or differently spelled seed rewards are kept as they are, only re-activated.
//    A reward is created only when none with that cost exists.
//  - customers created during rehearsals are removed, together with their accounts,
//    transactions and message logs. A seed customer is recognised by its seed history
//    (a transaction whose idempotencyKey starts with "seed-"), not by phone or name.
//  - webhook_events and message_logs are cleared
// Seed customers, seed history and all users stay untouched.
//
// Usage (from the server folder):
//   node scripts/reset-demo.js          -> preview only, nothing is changed
//   node scripts/reset-demo.js --yes    -> apply

const DEMO = {
  'ABC Supermarket': {
    spendPerPoint: 10000, // Rs.100 = 1 point
    rewards: [
      { name: 'Rs. 200 Discount', pointsCost: 50 },
      { name: 'Free Shopping Bag', pointsCost: 20 },
      { name: 'Rs.1000 Gift Voucher', pointsCost: 200 },
    ],
  },
  'Royal Restaurant': {
    spendPerPoint: 20000, // Rs.200 = 1 point
    rewards: [
      { name: 'Free Dessert', pointsCost: 30 },
      { name: 'Free Soft Drink', pointsCost: 15 },
      { name: 'Rs.1500 Dinner Voucher', pointsCost: 150 },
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
    console.log(`\n${name}: plan=${biz.plan}, status=${biz.status}`);

    // seed customers = customers that have seed history
    const seedIds = await Transaction.distinct('customerId', { businessId, idempotencyKey: /^seed-/ });
    if (seedIds.length === 0) {
      console.log('  No seed customers detected (no "seed-" transactions). Refusing to delete anything here, skipped.');
      continue;
    }
    const extras = await Customer.find({ businessId, _id: { $nin: seedIds } });
    console.log(`  seed customers kept: ${seedIds.length}, extra customers to remove: ${extras.length}`);
    extras.forEach((c) => console.log(`    - ${c.name} (${c.phone})`));

    // rewards matched by points cost
    const existing = await Reward.find({ businessId });
    const rewardPlan = cfg.rewards.map((r) => ({ r, match: existing.find((x) => x.pointsCost === r.pointsCost) }));
    for (const { r, match } of rewardPlan) {
      if (match) {
        console.log(`  reward ${r.pointsCost} pts: keep "${match.name}"${match.active ? '' : ' (will be re-activated)'}`);
      } else {
        console.log(`  reward ${r.pointsCost} pts: missing, will create "${r.name}"`);
      }
    }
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
    for (const { r, match } of rewardPlan) {
      if (match) {
        if (!match.active) await Reward.updateOne({ _id: match._id }, { $set: { active: true } });
      } else {
        await Reward.create({ businessId, name: r.name, pointsCost: r.pointsCost, active: true });
      }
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
