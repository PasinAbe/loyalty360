const Reward = require('../models/Reward');
const Customer = require('../models/Customer');
const LoyaltyAccount = require('../models/LoyaltyAccount');
const Transaction = require('../models/Transaction');

// body එකෙන් පිළිගන්නේ අවසර දීපු fields විතරයි (businessId කවදාවත් body එකෙන් නෙවෙයි)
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

module.exports = { listRewards, createReward, updateReward, getCustomerSummary };
