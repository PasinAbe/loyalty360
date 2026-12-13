const LoyaltyRule = require('../models/LoyaltyRule');
const { AppError } = require('./points');

// The loyalty rule of one business (null if none has been saved yet)
const getRule = (businessId) => LoyaltyRule.findOne({ businessId });

// Create or update the rule. spendPerPoint is in minor units (cents):
// 10000 means 1 point for every Rs.100 spent.
async function saveRule(businessId, body) {
  const update = {};

  if (body.spendPerPoint !== undefined) {
    if (!Number.isInteger(body.spendPerPoint) || body.spendPerPoint < 1) {
      throw new AppError(400, 'spendPerPoint must be a positive integer (minor units)');
    }
    update.spendPerPoint = body.spendPerPoint;
  }
  if (typeof body.active === 'boolean') update.active = body.active;

  const existing = await getRule(businessId);
  if (!existing && update.spendPerPoint === undefined) {
    throw new AppError(400, 'spendPerPoint is required');
  }

  return LoyaltyRule.findOneAndUpdate(
    { businessId },
    { $set: update },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true, runValidators: true }
  );
}

module.exports = { getRule, saveRule };
