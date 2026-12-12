const router = require('express').Router();
const { auth, allow, tenant } = require('../middleware/auth');

router.use(auth, allow('owner'), tenant);

// GET /api/subscription -> { active, plan }
// Minimal version so the owner screen works. E can extend it: the Polar webhook sets Business.plan = 'paid'.
router.get('/', (req, res) => {
  res.json({ active: req.business.plan === 'paid', plan: req.business.plan });
});

module.exports = router;
