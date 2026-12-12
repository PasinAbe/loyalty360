import jwt from 'jsonwebtoken';
import Business from '../models/Business.js';

// 1. Verify the JWT and attach the payload to req.user
export function auth(req, res, next) {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) throw new Error('missing token');
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Login required' } });
  }
}

// 2. Role check: allow('owner', 'cashier')
export const allow = (...roles) => (req, res, next) =>
  roles.includes(req.user.role)
    ? next()
    : res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Not allowed for your role' } });

// 3. Tenant scope: businessId always comes from the token, never from the request body.
//    Also blocks users of a deactivated business (old tokens keep working otherwise).
export async function tenant(req, res, next) {
  try {
    const { businessId } = req.user;
    if (!businessId) {
      return res.status(403).json({ error: { code: 'NO_TENANT', message: 'No business on this account' } });
    }
    const business = await Business.findOne({ businessId }).select('isActive plan');
    if (!business || !business.isActive) {
      return res.status(403).json({ error: { code: 'TENANT_INACTIVE', message: 'Business is inactive' } });
    }
    req.businessId = businessId;
    req.business = business;
    next();
  } catch (err) {
    next(err);
  }
}
