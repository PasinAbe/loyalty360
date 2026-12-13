const router = require('express').Router();
const Customer = require('../models/Customer');
const LoyaltyAccount = require('../models/LoyaltyAccount');
const { auth, allow, tenant } = require('../middleware/auth');
const { AppError, ensureAccount } = require('../services/points');
const { normalizePhone } = require('../utils/phone');
const wrap = require('../utils/wrap');
const { emitEvent } = require('../events/bus');

router.use(auth, allow('owner', 'cashier'), tenant);

const escapeRx = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// shape the frontend expects: { id, name, phone, email, points, consent: { whatsapp } }
const shape = (c, points = 0) => ({
  id: String(c._id),
  name: c.name,
  phone: c.phone,
  email: c.email || undefined,
  points,
  consent: { whatsapp: Boolean(c.consentWhatsApp) },
});

// GET /api/customers?search=  (this business only)
router.get('/', wrap(async (req, res) => {
  const filter = { businessId: req.businessId };
  const search = String(req.query.search || '').trim();
  if (search) {
    const or = [{ name: new RegExp(escapeRx(search), 'i') }, { phone: new RegExp(escapeRx(search)) }];
    // "0771234567" should also find "+94771234567"
    const digits = search.replace(/[\s\-()]/g, '').replace(/^0/, '');
    if (/^\d{3,}$/.test(digits)) or.push({ phone: new RegExp(escapeRx(digits)) });
    filter.$or = or;
  }

  const customers = await Customer.find(filter).sort({ createdAt: -1 }).limit(50);
  const accounts = await LoyaltyAccount.find({
    businessId: req.businessId,
    customerId: { $in: customers.map((c) => c._id) },
  });
  const points = new Map(accounts.map((a) => [String(a.customerId), a.points]));
  res.json(customers.map((c) => shape(c, points.get(String(c._id)) || 0)));
}));

// POST /api/customers  { name, phone, email?, consent: { whatsapp } }
router.post('/', wrap(async (req, res) => {
  const { name, phone, consent } = req.body || {};
  if (!name || !String(name).trim()) throw new AppError(400, 'Name is required');

  let normalized;
  try {
    normalized = normalizePhone(phone);
  } catch (e) {
    throw new AppError(400, 'Enter a valid Sri Lankan phone number, e.g. +94771234567');
  }

  const whatsapp = Boolean(consent && consent.whatsapp);
  let customer;
  try {
    customer = await Customer.create({
      businessId: req.businessId,
      name: String(name).trim(),
      phone: normalized,
      consentWhatsApp: whatsapp,
      consentAt: whatsapp ? new Date() : undefined,
    });
  } catch (err) {
    if (err.code === 11000) throw new AppError(409, 'A customer with this phone number already exists');
    throw err;
  }
  await ensureAccount(req.businessId, customer._id);

  // Event for E's WhatsApp welcome. Consent and paid-plan checks happen in events/bus.js.
  emitEvent('customer.registered', {
    businessId: req.businessId,
    businessName: req.business.name,
    customerId: String(customer._id),
  });
  res.status(201).json(shape(customer, 0));
}));

module.exports = router;
