import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Business from '../models/Business.js';

export async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: { code: 'VALIDATION', message: 'Email and password are required' } });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    const ok = user && user.isActive && (await bcrypt.compare(password, user.passwordHash));
    if (!ok) {
      return res.status(401).json({ error: { code: 'BAD_CREDENTIALS', message: 'Invalid email or password' } });
    }

    if (user.businessId) {
      const business = await Business.findOne({ businessId: user.businessId }).select('isActive');
      if (!business || !business.isActive) {
        return res.status(403).json({ error: { code: 'TENANT_INACTIVE', message: 'Business is inactive' } });
      }
    }

    const token = jwt.sign(
      { userId: user._id.toString(), role: user.role, businessId: user.businessId },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
    );

    res.json({
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role, businessId: user.businessId },
    });
  } catch (err) {
    next(err);
  }
}

export async function me(req, res, next) {
  try {
    const user = await User.findById(req.user.userId).select('-passwordHash');
    if (!user) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'User not found' } });
    res.json({ user });
  } catch (err) {
    next(err);
  }
}
