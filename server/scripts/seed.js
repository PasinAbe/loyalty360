require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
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

const DAY = 24 * 60 * 60 * 1000;

<<<<<<< HEAD
// NOTE: DEMO_PHONE
=======

>>>>>>> 4587977e504ac39d75a90b0d97ce627bbe3abea8
const TENANTS = [
  {
    name: 'ABC Supermarket', slug: 'abc', spendPerPoint: 10000, 
    rewards: [
<<<<<<< HEAD
      { name: 'Rs.200 Discount', pointsCost: 50 },
=======
      { name: 'Rs. 200 Discount', pointsCost: 50 },
>>>>>>> 4587977e504ac39d75a90b0d97ce627bbe3abea8
      { name: 'Free Shopping Bag', pointsCost: 20 },
      { name: 'Rs.1000 Gift Voucher', pointsCost: 200 },
    ],
    customers: [
      { name: 'Nimal Perera', phone: '+94771000001' },
      { name: 'Kumari Silva', phone: '+94771000002' },
      { name: 'Ruwan Fernando', phone: '+94771000003' },
      { name: 'Sanduni Jayasuriya', phone: '+94771000004' },
    ],
  },
  {
<<<<<<< HEAD
    name: 'Royal Restaurant', slug: 'royal', spendPerPoint: 20000, 
    rewards: [
      { name: 'Free Dessert', pointsCost: 30 },
      { name: 'Free Soft Drink', pointsCost: 15 },
      { name: 'Rs..1500 Dinner Voucher', pointsCost: 150 },
=======
    name: 'Royal Restaurant', slug: 'royal', spendPerPoint: 20000,
    rewards: [
      { name: 'Free Dessert', pointsCost: 30 },
      { name: 'Free Soft Drink', pointsCost: 15 },
      { name: 'Rs.1500 Dinner Voucher', pointsCost: 150 },
>>>>>>> 4587977e504ac39d75a90b0d97ce627bbe3abea8
    ],
    customers: [
      { name: 'Dilshan Wickrama', phone: '+94772000001' },
      { name: 'Tharushi Gunasekara', phone: '+94772000002' },
      { name: 'Kasun Bandara', phone: '+94772000003' },
    ],
  },
];

async function seedTenant(t, passwordHash) {
  const biz = await Business.create({ name: t.name, status: 'active', plan: 'free' });
  const businessId = biz._id;

  await User.create([
    { businessId, name: `${t.name} Owner`, email: `owner@${t.slug}.test`, passwordHash, role: 'owner' },
    { businessId, name: `${t.name} Cashier`, email: `cashier@${t.slug}.test`, passwordHash, role: 'cashier' },
  ]);

  await LoyaltyRule.create({ businessId, spendPerPoint: t.spendPerPoint });
  await Reward.insertMany(t.rewards.map((r) => ({ ...r, businessId })));

  for (let i = 0; i < t.customers.length; i++) {
    const c = t.customers[i];
    const customer = await Customer.create({
      businessId, name: c.name, phone: c.phone,
      consentWhatsApp: true, consentAt: new Date(),
    });

<<<<<<< HEAD
   
=======
    
>>>>>>> 4587977e504ac39d75a90b0d97ce627bbe3abea8
    if (i === 0) {
      const u = await User.create({
        businessId, name: c.name, email: `customer@${t.slug}.test`, passwordHash, role: 'customer',
      });
      customer.userId = u._id;
      await customer.save();
    }

<<<<<<< HEAD
   
=======
 
>>>>>>> 4587977e504ac39d75a90b0d97ce627bbe3abea8
    const purchases = Array.from({ length: 8 }, () => ({
      daysAgo: Math.floor(Math.random() * 14),
      amountMinor: (500 + Math.floor(Math.random() * 4500)) * 100, 
    })).sort((a, b) => b.daysAgo - a.daysAgo);

    let balance = 0;
    const docs = purchases.map((p, n) => {
      const points = Math.floor(p.amountMinor / t.spendPerPoint);
      balance += points;
      const when = new Date(Date.now() - p.daysAgo * DAY);
      return {
        businessId, customerId: customer._id, type: 'earn',
        amountMinor: p.amountMinor, points, balanceAfter: balance,
        idempotencyKey: `seed-${customer._id}-${n}`,
        createdAt: when, updatedAt: when,
      };
    });

<<<<<<< HEAD
  
=======

>>>>>>> 4587977e504ac39d75a90b0d97ce627bbe3abea8
    await Transaction.collection.insertMany(docs);
    await LoyaltyAccount.create({
      businessId, customerId: customer._id, points: balance, lifetimePoints: balance,
    });
  }
}

(async () => {
  await connectDB();


  const models = [Business, User, Customer, LoyaltyRule, LoyaltyAccount, Reward, Transaction, WebhookEvent, MessageLog];
  for (const m of models) await m.deleteMany({});

  const passwordHash = await bcrypt.hash('Password123!', 10);
  await User.create({
    businessId: null, name: 'Platform Admin', email: 'admin@loyalty360.test',
    passwordHash, role: 'admin',
  });

  for (const t of TENANTS) await seedTenant(t, passwordHash);

  for (const m of models) await m.syncIndexes();
  console.log('Seed complete');
  await mongoose.disconnect();
})();
