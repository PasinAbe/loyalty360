const router = require('express').Router();
const Reward = require('../models/Reward');
const { auth, allow, tenant } = require('../middleware/auth');
const { AppError, redeemReward } = require('../services/points');
const wrap = require('../utils/wrap');
const { emitEvent } = require('../events/bus');

router.use(auth, allow('owner', 'cashier'), tenant);

// POST /api/redemptions  { customerId, rewardId, requestId } -> { balance, pointsUsed, rewardName, duplicate? }
router.post('/', wrap(async (req, res) => {
  const { customerId, rewardId, requestId } = req.body || {};
  if (!customerId || !rewardId) throw new AppError(400, 'customerId and rewardId are required');

  let result;
  try {
    result = await redeemReward({
      businessId: req.businessId,
      customerId,
      cashierId: req.user.userId,
      rewardId,
      idempotencyKey: requestId,
    });
  } catch (err) {
    // the API contract says "Insufficient points" is a 400 (B's service uses 409)
    if (err.status === 409) err.status = 400;
    throw err;
  }

  let rewardName = result.reward && result.reward.name;
  let pointsUsed = result.reward && result.reward.pointsCost;
  if (result.duplicate) {
    // replayed request: rebuild the answer from the stored transaction
    const reward = await Reward.findOne({ _id: result.transaction.rewardId, businessId: req.businessId });
    rewardName = reward ? reward.name : undefined;
    pointsUsed = Math.abs(result.transaction.points);
  }

  // Event for E's WhatsApp message, only for a NEW redemption
  if (!result.duplicate) {
    emitEvent('reward.redeemed', {
      businessId: req.businessId,
      businessName: req.business.name,
      customerId: String(customerId),
      rewardName,
      pointsRedeemed: pointsUsed,
      remainingBalance: result.balance,
    });
  }
  res.json({ balance: result.balance, pointsUsed, rewardName, ...(result.duplicate ? { duplicate: true } : {}) });
}));

module.exports = router;
