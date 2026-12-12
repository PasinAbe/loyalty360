const router = require('express').Router();
const { auth, allow, tenant } = require('../middleware/auth');
const { AppError, earnPoints } = require('../services/points');
const wrap = require('../utils/wrap');

router.use(auth, allow('owner', 'cashier'), tenant);

// POST /api/purchases  { customerId, purchaseAmount (rupees), requestId } -> { pointsEarned, balance, duplicate? }
router.post('/', wrap(async (req, res) => {
  const { customerId, purchaseAmount, requestId } = req.body || {};
  if (!customerId) throw new AppError(400, 'customerId is required');

  const amount = Number(purchaseAmount);
  if (!Number.isFinite(amount) || amount <= 0) throw new AppError(400, 'Enter a purchase amount greater than zero');

  const result = await earnPoints({
    businessId: req.businessId,
    customerId,
    cashierId: req.user.userId,
    amountMinor: Math.round(amount * 100), // rupees -> cents
    idempotencyKey: requestId,
  });

  // E: after a NEW (non-duplicate) purchase, send the purchase WhatsApp here
  res.json({
    pointsEarned: result.pointsEarned,
    balance: result.balance,
    ...(result.duplicate ? { duplicate: true } : {}),
  });
}));

module.exports = router;
