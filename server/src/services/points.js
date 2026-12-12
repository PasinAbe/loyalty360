const mongoose = require('mongoose');
const Customer = require('../models/Customer');
const LoyaltyRule = require('../models/LoyaltyRule');
const LoyaltyAccount = require('../models/LoyaltyAccount');
const Reward = require('../models/Reward');
const Transaction = require('../models/Transaction');

class AppError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function calcPoints(amountMinor, spendPerPoint) {
  return Math.floor(amountMinor / spendPerPoint);
}

// Call this whenever a customer is created (in the customer CRUD)
async function ensureAccount(businessId, customerId, session) {
  await LoyaltyAccount.updateOne(
    { businessId, customerId },
    { $setOnInsert: { points: 0, lifetimePoints: 0 } },
    { upsert: true, session }
  );
}

async function earnPoints({ businessId, customerId, cashierId, amountMinor, idempotencyKey }) {
  if (!Number.isInteger(amountMinor) || amountMinor <= 0) {
    throw new AppError(400, 'Invalid amount');
  }
  if (!idempotencyKey) throw new AppError(400, 'idempotencyKey required');

  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      // searching with businessId means a customer of another business is never found
      const customer = await Customer.findOne({ _id: customerId, businessId }).session(session);
      if (!customer) throw new AppError(404, 'Customer not found');

      const rule = await LoyaltyRule.findOne({ businessId, active: true }).session(session);
      if (!rule) throw new AppError(400, 'No active loyalty rule');

      const points = calcPoints(amountMinor, rule.spendPerPoint);

      const account = await LoyaltyAccount.findOneAndUpdate(
        { businessId, customerId },
        { $inc: { points, lifetimePoints: points } },
        { upsert: true, returnDocument: 'after', session, setDefaultsOnInsert: true }
      );

      const [tx] = await Transaction.create([{
        businessId, customerId, cashierId,
        type: 'earn', amountMinor, points,
        balanceAfter: account.points,
        idempotencyKey,
      }], { session });

      result = { transaction: tx, balance: account.points, pointsEarned: points, duplicate: false };
    });
    return result;
  } catch (err) {
    // duplicate idempotencyKey: the transaction aborted, so the account update was rolled back too
    if (err.code === 11000) {
      const existing = await Transaction.findOne({ businessId, idempotencyKey });
      if (existing) {
        return { transaction: existing, balance: existing.balanceAfter, pointsEarned: existing.points, duplicate: true };
      }
    }
    throw err;
  } finally {
    session.endSession();
  }
}

async function redeemReward({ businessId, customerId, cashierId, rewardId, idempotencyKey }) {
  if (!idempotencyKey) throw new AppError(400, 'idempotencyKey required');

  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      const customer = await Customer.findOne({ _id: customerId, businessId }).session(session);
      if (!customer) throw new AppError(404, 'Customer not found');

      const reward = await Reward.findOne({ _id: rewardId, businessId, active: true }).session(session);
      if (!reward) throw new AppError(404, 'Reward not found');

      // check and subtract in the same update
      const account = await LoyaltyAccount.findOneAndUpdate(
        { businessId, customerId, points: { $gte: reward.pointsCost } },
        { $inc: { points: -reward.pointsCost } },
        { returnDocument: 'after', session }
      );
      if (!account) throw new AppError(409, 'Insufficient points');

      const [tx] = await Transaction.create([{
        businessId, customerId, cashierId,
        type: 'redeem', points: -reward.pointsCost,
        balanceAfter: account.points, rewardId: reward._id, idempotencyKey,
      }], { session });

      result = {
        transaction: tx, balance: account.points,
        reward: { id: reward._id, name: reward.name, pointsCost: reward.pointsCost },
        duplicate: false,
      };
    });
    return result;
  } catch (err) {
    if (err.code === 11000) {
      const existing = await Transaction.findOne({ businessId, idempotencyKey });
      if (existing) {
        return { transaction: existing, balance: existing.balanceAfter, duplicate: true };
      }
    }
    throw err;
  } finally {
    session.endSession();
  }
}

module.exports = { AppError, calcPoints, ensureAccount, earnPoints, redeemReward };
