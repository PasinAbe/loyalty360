const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Business = require('../models/Business');
const LoyaltyRule = require('../models/LoyaltyRule');
const { auth } = require('../middleware/auth');
const wrap = require('../utils/wrap');

// POST /api/auth/login  { email, password } -> { token, user }
router.post('/login', wrap(async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ message: 'Email and password are required' });

  const user = await User.findOne({ email: String(email).toLowerCase().trim() });
  const ok = user && user.active && (await bcrypt.compare(String(password), user.passwordHash));
  if (!ok) return res.status(401).json({ message: 'Invalid email or password' });

  if (user.businessId) {
    const business = await Business.findById(user.businessId).select('status');
    if (!business || business.status !== 'active') {
      return res.status(403).json({ message: 'This business is inactive' });
    }
  }

  const businessId = user.businessId ? String(user.businessId) : null;
  const token = jwt.sign(
    { userId: String(user._id), role: user.role, businessId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
  );

  res.json({ token, user: { email: user.email, name: user.name, role: user.role, businessId } });
}));

// GET /api/auth/me -> { ...user, business: { id, name, plan, rules } }
router.get('/me', auth, wrap(async (req, res) => {
  const user = await User.findById(req.user.userId).select('-passwordHash');
  if (!user || !user.active) return res.status(401).json({ message: 'Account not found' });

  let business = null;
  if (user.businessId) {
    const [b, rule] = await Promise.all([
      Business.findById(user.businessId).select('name plan status'),
      LoyaltyRule.findOne({ businessId: user.businessId }),
    ]);
    if (b) {
      business = {
        id: String(b._id),
        name: b.name,
        plan: b.plan,
        // spendPerPoint is in cents: 10000 -> 1 point per Rs.100
        rules: rule
          ? { purchaseUnit: rule.spendPerPoint / 100, pointsPerUnit: 1, active: rule.active }
          : null,
      };
    }
  }

  res.json({
    id: String(user._id),
    email: user.email,
    name: user.name,
    role: user.role,
    businessId: user.businessId ? String(user.businessId) : null,
    business,
  });
}));

module.exports = router;
