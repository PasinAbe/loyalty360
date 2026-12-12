const router = require('express').Router();
const { auth, allow, tenant } = require('../middleware/auth');
const { getDashboard } = require('../services/analytics');
const wrap = require('../utils/wrap');

router.use(auth, allow('owner'), tenant);

// GET /api/analytics/dashboard -> { summary, sales, topCustomers, rewards }
router.get('/dashboard', wrap(async (req, res) => {
  res.json(await getDashboard(req.businessId));
}));

module.exports = router;
