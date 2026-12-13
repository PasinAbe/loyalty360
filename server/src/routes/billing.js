const router = require('express').Router();
const { auth, allow, tenant } = require('../middleware/auth');
const { AppError } = require('../services/points');
const wrap = require('../utils/wrap');

router.use(auth, allow('owner'), tenant);

// Created once, reused. The SDK is loaded lazily so the API still starts before @polar-sh/sdk is installed.
let polar;
function getPolar() {
  if (polar) return polar;
  const { POLAR_ACCESS_TOKEN, POLAR_ENV } = process.env;
  if (!POLAR_ACCESS_TOKEN) throw new AppError(501, 'Billing is not configured yet (POLAR_ACCESS_TOKEN missing)');
  let createPolar;
  try {
    ({ createPolar } = require('@polar-sh/sdk/2026-10'));
  } catch {
    throw new AppError(501, 'Billing is not installed yet (npm install @polar-sh/sdk)');
  }
  polar = createPolar({ accessToken: POLAR_ACCESS_TOKEN, environment: POLAR_ENV || 'sandbox' });
  return polar;
}

// POST /api/billing/checkout -> { url }
// The checkout is tagged with the business id taken from the TOKEN. E's webhook reads
// metadata.businessId to know which business to switch to the paid plan.
// (A fixed checkout link has no businessId, so a payment could never unlock the right business.)
router.post('/checkout', wrap(async (req, res) => {
  if (req.business.plan === 'paid') throw new AppError(409, 'This business is already on the paid plan');

  const productId = process.env.POLAR_PRODUCT_ID;
  if (!productId) throw new AppError(501, 'Billing is not configured yet (POLAR_PRODUCT_ID missing)');

  const client = process.env.CLIENT_URL || 'http://localhost:5173';
  const checkout = await getPolar().checkouts.create({
    products: [productId],
    metadata: { businessId: req.businessId },
    external_customer_id: req.businessId,
    success_url: `${client}/owner?subscribed=1`,
    return_url: `${client}/owner`,
  });

  // The success page is NOT proof of payment. The verified webhook flips the plan.
  res.json({ url: checkout.url });
}));

module.exports = router;
