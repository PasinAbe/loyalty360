const mongoose = require('mongoose');
const Transaction = require('../models/Transaction');
const Customer = require('../models/Customer');
const LoyaltyAccount = require('../models/LoyaltyAccount');
const Business = require('../models/Business');

const oid = (id) => new mongoose.Types.ObjectId(id);
const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);

// 1) දවසින් දවස sales (line/bar chart)
async function salesByDay(businessId, days = 14) {
  const rows = await Transaction.aggregate([
    { $match: { businessId: oid(businessId), type: 'earn', createdAt: { $gte: daysAgo(days) } } },
    { $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'Asia/Colombo' } },
        revenueMinor: { $sum: '$amountMinor' },
        purchases: { $sum: 1 },
        pointsIssued: { $sum: '$points' },
    } },
    { $sort: { _id: 1 } },
  ]);
  return rows.map((r) => ({
    date: r._id, revenue: r.revenueMinor / 100, purchases: r.purchases, pointsIssued: r.pointsIssued,
  }));
}

// 2) වැඩිපුරම වියදම් කරපු customers 5දෙනා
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

// 3) ජනප්‍රිය rewards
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

// 4) KPI කාඩ්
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

// D ට එකම call එකකින්
async function getDashboard(businessId) {
  const [summary, sales, top, rewards] = await Promise.all([
    kpis(businessId), salesByDay(businessId, 14), topCustomers(businessId), rewardPopularity(businessId),
  ]);
  return { summary, sales, topCustomers: top, rewards };
}

// 5) Platform admin ට (businessId filter එක නෑ, ඒ නිසා route එක admin role එකට විතරක්!)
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

module.exports = { salesByDay, topCustomers, rewardPopularity, kpis, getDashboard, adminOverview };
