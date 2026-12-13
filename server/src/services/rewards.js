const Reward = require('../models/Reward');
const Customer = require('../models/Customer');
const LoyaltyAccount = require('../models/LoyaltyAccount');
const Transaction = require('../models/Transaction');

// accept only whitelisted fields from the body (businessId never comes from the body)
function pick(obj, keys) {
  return keys.reduce((o, k) => (obj[k] !== undefined ? { ...o, [k]: obj[k] } : o), {});
}

const listRewards = (businessId, { onlyActive = false } = {}) =>
  Reward.find({ businessId, ...(onlyActive ? { active: true } : {}) }).sort({ pointsCost: 1 });

const createReward = (businessId, body) =>
  Reward.create({ ...pick(body, ['name', 'pointsCost']), businessId });

const updateReward = (businessId, id, body) =>
  Reward.findOneAndUpdate(
    { _id: id, businessId },
    { $set: pick(body, ['name', 'pointsCost', 'active']) },
    { returnDocument: 'after', runValidators: true }
  );

// Delete a reward. If it has already been redeemed it is only deactivated, so the ledger
// and the reward-popularity chart keep their history; otherwise it is removed completely.
async function deleteReward(businessId, id) {
  const reward = await Reward.findOne({ _id: id, businessId });
  if (!reward) return null;
  const used = await Transaction.exists({ businessId, rewardId: reward._id });
  if (used) {
    reward.active = false;
    await reward.save();
    return { id: reward._id, removed: false, deactivated: true };
  }
  await reward.deleteOne();
  return { id: reward._id, removed: true, deactivated: false };
}

// Customer portal: balance + history + rewards
async function getCustomerSummary(businessId, customerId) {
  const customer = await Customer.findOne({ _id: customerId, businessId });
  if (!customer) return null;
  const [account, history, rewards] = await Promise.all([
    LoyaltyAccount.findOne({ businessId, customerId }),
    Transaction.find({ businessId, customerId }).sort({ createdAt: -1 }).limit(20),
    listRewards(businessId, { onlyActive: true }),
  ]);
  return {
    customer: { id: customer._id, name: customer.name, phone: customer.phone },
    balance: account ? account.points : 0,
    history,
    rewards,
  };
}

module.exports = { listRewards, createReward, updateReward, deleteReward, getCustomerSummary };
