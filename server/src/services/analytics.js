const mongoose = require('mongoose');
const Transaction = require('../models/Transaction');
const Customer = require('../models/Customer');
const LoyaltyAccount = require('../models/LoyaltyAccount');
const Business = require('../models/Business');

const oid = (id) => new mongoose.Types.ObjectId(id);
const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);

const DAY_MS = 24 * 60 * 60 * 1000;
const colomboDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Colombo', year: 'numeric', month: '2-digit', day: '2-digit',
});

// ['YYYY-MM-DD', ...] for the last n days in Colombo time, oldest first
function lastDays(n, now = Date.now()) {
  return Array.from({ length: n }, (_, i) => colomboDate.format(new Date(now - (n - 1 - i) * DAY_MS)));
}

// 1) Sales and points per day, zero-filled (line/bar chart)
async function salesByDay(businessId, days = 14) {
  const labels = lastDays(days);
  const from = new Date(`${labels[0]}T00:00:00+05:30`); // start of the first day, Colombo time
  const isType = (t) => ({ $eq: ['$type', t] });
  const rows = await Transaction.aggregate([
    { $match: { businessId: oid(businessId), createdAt: { $gte: from } } },
    { $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'Asia/Colombo' } },
        revenueMinor: { $sum: { $cond: [isType('earn'), '$amountMinor', 0] } },
        purchases: { $sum: { $cond: [isType('earn'), 1, 0] } },
        pointsIssued: { $sum: { $cond: [isType('earn'), '$points', 0] } },
        pointsRedeemed: { $sum: { $cond: [isType('redeem'), { $abs: '$points' }, 0] } },
    } },
  ]);
  const byDate = new Map(rows.map((r) => [r._id, r]));
  return labels.map((date) => {
    const r = byDate.get(date);
    return {
      date,
      revenue: r ? r.revenueMinor / 100 : 0,
      purchases: r ? r.purchases : 0,
      pointsIssued: r ? r.pointsIssued : 0,
      pointsRedeemed: r ? r.pointsRedeemed : 0,
    };
  });
}

// 2) Top 5 customers by spend
async function topCustomers(businessId, limit = 5) {
  return Transaction.aggregate([
    { $match: { businessId: oid(businessId), type: 'earn' } },
    { $group: { _id: '$customerId', spentMinor: { $sum: '$amountMinor' }, visits: { $sum: 1 } } },
    { $sort: { spentMinor: -1 } },
    { $limit: limit },
    { $lookup: { from: 'customers', localField: '_id', foreignField: '_id', as: 'c' } },
    { $unwind: '$c' },
    { $project: { _id: 0, customerId: '$_id', name: '$c.name', phone: '$c.phone', spent: { $divide: ['$spentMinor', 100] }, visits: 1 } },
  ]);
}

// 3) Most popular rewards
async function rewardPopularity(businessId) {
  return Transaction.aggregate([
    { $match: { businessId: oid(businessId), type: 'redeem' } },
    { $group: { _id: '$rewardId', times: { $sum: 1 } } },
    { $sort: { times: -1 } },
    { $lookup: { from: 'rewards', localField: '_id', foreignField: '_id', as: 'r' } },
    { $unwind: '$r' },
    { $project: { _id: 0, rewardId: '$_id', name: '$r.name', times: 1 } },
  ]);
}

// 4) KPI cards
async function kpis(businessId) {
  const id = oid(businessId);
  const [customers, active, money, liability] = await Promise.all([
    Customer.countDocuments({ businessId: id }),
    Transaction.aggregate([
      { $match: { businessId: id, createdAt: { $gte: daysAgo(30) } } },
      { $group: { _id: '$customerId' } },
      { $count: 'n' },
    ]),
    Transaction.aggregate([
      { $match: { businessId: id } },
      { $group: {
          _id: '$type',
          points: { $sum: '$points' },
          revenueMinor: { $sum: '$amountMinor' },
          count: { $sum: 1 },
      } },
    ]),
    LoyaltyAccount.aggregate([
      { $match: { businessId: id } },
      { $group: { _id: null, outstanding: { $sum: '$points' } } },
    ]),
  ]);
  const earn = money.find((m) => m._id === 'earn') || { points: 0, revenueMinor: 0, count: 0 };
  const redeem = money.find((m) => m._id === 'redeem') || { points: 0, count: 0 };
  return {
    totalCustomers: customers,
    activeCustomers30d: active[0] ? active[0].n : 0,
    totalRevenue: earn.revenueMinor / 100,
    pointsIssued: earn.points,
    pointsRedeemed: Math.abs(redeem.points),
    redemptions: redeem.count,
    outstandingPoints: liability[0] ? liability[0].outstanding : 0,
  };
}

// everything the dashboard needs in one call
async function getDashboard(businessId) {
  const [summary, sales, top, rewards] = await Promise.all([
    kpis(businessId), salesByDay(businessId, 14), topCustomers(businessId), rewardPopularity(businessId),
  ]);
  return { summary, sales, topCustomers: top, rewards };
}

// 5) Platform admin overview (no businessId filter, so the route must be admin-only!)
async function adminOverview() {
  const [tenants, perBusiness] = await Promise.all([
    Business.aggregate([{ $group: { _id: { status: '$status', plan: '$plan' }, count: { $sum: 1 } } }]),
    Transaction.aggregate([
      { $group: { _id: '$businessId', transactions: { $sum: 1 }, revenueMinor: { $sum: '$amountMinor' } } },
      { $lookup: { from: 'businesses', localField: '_id', foreignField: '_id', as: 'b' } },
      { $unwind: '$b' },
      { $project: { _id: 0, businessId: '$_id', name: '$b.name', transactions: 1, revenue: { $divide: ['$revenueMinor', 100] } } },
    ]),
  ]);
  return { tenants, perBusiness };
}

module.exports = { lastDays, salesByDay, topCustomers, rewardPopularity, kpis, getDashboard, adminOverview };
