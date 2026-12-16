const router = require('express').Router();
const Customer = require('../models/Customer');
const Business = require('../models/Business');
const LoyaltyAccount = require('../models/LoyaltyAccount');
const Reward = require('../models/Reward');
const Transaction = require('../models/Transaction');
const { auth, allow } = require('../middleware/auth');
const wrap = require('../utils/wrap');

// Customer portal. A logged-in customer may have a Customer record in several businesses
// (Customer.userId links them), so these routes are scoped by userId, not by one businessId.
router.use(auth, allow('customer'));

async function myContext(userId) {
  const customers = await Customer.find({ userId });
  const businessIds = customers.map((c) => c.businessId);
  const businesses = await Business.find({ _id: { $in: businessIds } }).select('name');
  const names = new Map(businesses.map((b) => [String(b._id), b.name]));
  return { customers, businessIds, names };
}

// GET /api/me/accounts -> [{ businessId, businessName, points }]
router.get('/accounts', wrap(async (req, res) => {
  const { customers, names } = await myContext(req.user.userId);
  const accounts = await LoyaltyAccount.find({ customerId: { $in: customers.map((c) => c._id) } });
  const points = new Map(accounts.map((a) => [String(a.customerId), a.points]));
  res.json(customers.map((c) => ({
    businessId: String(c.businessId),
    businessName: names.get(String(c.businessId)),
    points: points.get(String(c._id)) || 0,
  })));
}));

// GET /api/me/history -> [{ type, businessName, amount?, rewardName?, points, createdAt }]
router.get('/history', wrap(async (req, res) => {
  const { customers, businessIds, names } = await myContext(req.user.userId);
  const txs = await Transaction.find({
    businessId: { $in: businessIds },
    customerId: { $in: customers.map((c) => c._id) },
  }).sort({ createdAt: -1 }).limit(50);

  const rewards = await Reward.find({ _id: { $in: txs.map((t) => t.rewardId).filter(Boolean) } }).select('name');
  const rewardNames = new Map(rewards.map((r) => [String(r._id), r.name]));

  res.json(txs.map((t) => ({
    type: t.type === 'earn' ? 'purchase' : 'redemption',
    businessName: names.get(String(t.businessId)),
    amount: t.type === 'earn' ? t.amountMinor / 100 : undefined, // cents -> rupees
    rewardName: t.rewardId ? rewardNames.get(String(t.rewardId)) : undefined,
    points: t.points,
    createdAt: t.createdAt,
  })));
}));

// GET /api/me/rewards -> active rewards of the businesses this customer belongs to
router.get('/rewards', wrap(async (req, res) => {
  const { businessIds, names } = await myContext(req.user.userId);
  const rewards = await Reward.find({ businessId: { $in: businessIds }, active: true }).sort({ pointsCost: 1 });
  res.json(rewards.map((r) => ({
    id: String(r._id),
    businessId: String(r.businessId),
    businessName: names.get(String(r.businessId)),
    name: r.name,
    requiredPoints: r.pointsCost,
    status: 'active',
  })));
}));

module.exports = router;
