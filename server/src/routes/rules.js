const router = require('express').Router();
const { auth, allow, tenant } = require('../middleware/auth');
const { getRule, saveRule } = require('../services/rules');
const wrap = require('../utils/wrap');

router.use(auth, allow('owner'), tenant);

const shape = (r) => ({ spendPerPoint: r.spendPerPoint, active: r.active });

// GET /api/rules -> { spendPerPoint (cents), active }. Before an owner saves one, a default is shown.
router.get('/', wrap(async (req, res) => {
  const rule = await getRule(req.businessId);
  res.json(rule ? shape(rule) : { spendPerPoint: 10000, active: true });
}));

// PUT /api/rules  { spendPerPoint, active }
router.put('/', wrap(async (req, res) => {
  const rule = await saveRule(req.businessId, req.body || {});
  res.json(shape(rule));
}));

module.exports = router;
