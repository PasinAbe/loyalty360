const jwt = require('jsonwebtoken');
const Business = require('../models/Business');

// 1) Verify the JWT and put { userId, role, businessId } on req.user.
//    The frontend logs the user out on any 401.
function auth(req, res, next) {
  const token = (req.headers.authorization || '').split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Login required' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ message: 'Session expired, please log in again' });
  }
}

// 2) Role check, e.g. allow('owner', 'cashier')
const allow = (...roles) => (req, res, next) =>
  roles.includes(req.user.role)
    ? next()
    : res.status(403).json({ message: 'Not allowed for your role' });

// 3) Tenant scope. businessId ALWAYS comes from the token, never from the request.
//    Also blocks users of a deactivated business, even if their token is still valid.
//    After this: req.businessId (string) and req.business (name, plan, status).
async function tenant(req, res, next) {
  try {
    const { businessId } = req.user;
    if (!businessId) return res.status(403).json({ message: 'No business on this account' });

    const business = await Business.findById(businessId).select('name plan status');
    if (!business || business.status !== 'active') {
      return res.status(403).json({ message: 'This business is inactive' });
    }
    req.businessId = String(business._id);
    req.business = business;
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = { auth, allow, tenant };
