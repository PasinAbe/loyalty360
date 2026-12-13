const router = require('express').Router();
const { auth, allow, tenant } = require('../middleware/auth');
const { AppError, earnPoints } = require('../services/points');
const wrap = require('../utils/wrap');
const { emitEvent } = require('../events/bus');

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

  // Event for E's WhatsApp message, only for a NEW purchase (a replayed requestId must not message twice)
  if (!result.duplicate) {
    emitEvent('purchase.completed', {
      businessId: req.businessId,
      businessName: req.business.name,
      customerId: String(customerId),
      orderNumber: String(result.transaction._id),
      deliveryDate: new Date().toISOString().slice(0, 10), // E's template expects a date; loyalty has no delivery
      pointsEarned: result.pointsEarned,
      balance: result.balance,
      amount,
    });
  }
  res.json({
    pointsEarned: result.pointsEarned,
    balance: result.balance,
    ...(result.duplicate ? { duplicate: true } : {}),
  });
}));

module.exports = router;
