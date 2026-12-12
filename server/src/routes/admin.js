const router = require('express').Router();
const Business = require('../models/Business');
const { auth, allow } = require('../middleware/auth');
const { AppError } = require('../services/points');
const { adminOverview } = require('../services/analytics');
const wrap = require('../utils/wrap');

// Platform admin only. No tenant middleware: these routes look across all businesses.
router.use(auth, allow('admin'));

const shape = (b) => ({ id: String(b._id), name: b.name, plan: b.plan, active: b.status === 'active' });

// GET /api/admin/tenants -> [{ id, name, plan, active }]
router.get('/tenants', wrap(async (req, res) => {
  const businesses = await Business.find().sort({ name: 1 });
  res.json(businesses.map(shape));
}));

// PATCH /api/admin/tenants/:id  { active: true|false }
router.patch('/tenants/:id', wrap(async (req, res) => {
  const { active } = req.body || {};
  if (typeof active !== 'boolean') throw new AppError(400, 'active must be true or false');
  const business = await Business.findByIdAndUpdate(
    req.params.id,
    { $set: { status: active ? 'active' : 'inactive' } },
    { returnDocument: 'after' }
  );
  if (!business) throw new AppError(404, 'Business not found');
  res.json(shape(business));
}));

// GET /api/admin/overview -> platform-wide numbers from B's analytics service
router.get('/overview', wrap(async (req, res) => {
  res.json(await adminOverview());
}));

module.exports = router;
