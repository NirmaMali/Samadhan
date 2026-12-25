const jwt = require('jsonwebtoken');

const Staff = require('../models/Staff');
const Citizen = require('../models/Citizen');
const { isObjectIdOrHexString } = require('mongoose');

function staffToken(staff) {
  return jwt.sign({
    id: staff._id, type: 'staff', role: staff.role, officeCode: staff.officeCode,
    sessionVersion: staff.sessionVersion || 0
  }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

async function verifySession(token) {
  const user = jwt.verify(token, process.env.JWT_SECRET);
  if (!isObjectIdOrHexString(user.id)) return null;
  if (user.type === 'citizen') return await Citizen.exists({ _id: user.id }) ? user : null;
  if (user.type !== 'staff') return null;
  const staff = await Staff.findById(user.id).select('role officeCode mustResetPassword sessionVersion');
  if (!staff || staff.sessionVersion !== (user.sessionVersion || 0)) return null;
  return { ...user, role: staff.role, officeCode: staff.officeCode, mustResetPassword: staff.mustResetPassword };
}

async function authMiddleware(req, res, next) {
  try {
    const auth = req.headers.authorization || '';
    req.user = auth.startsWith('Bearer ') && await verifySession(auth.slice(7));
    if (req.user) return next();
  } catch (error) {
    if (!['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'].includes(error.name)) return next(error);
  }
  res.status(401).json({ message: 'Please sign in again.' });
}

const optionalAuth = (req, res, next) => req.headers.authorization ? authMiddleware(req, res, next) : next();

const staffOnly = (req, res, next) => {
  if (!req.user || req.user.type !== 'staff') {
    return res.status(403).json({ message: 'Access denied. Staff only.' });
  }
  if (req.user.mustResetPassword) return res.status(403).json({ message: 'Reset your password first.' });
  next();
};

const headOnly = (req, res, next) => {
  if (!req.user || req.user.type !== 'staff' || req.user.role !== 'head') {
    return res.status(403).json({ message: 'Access denied. Head only.' });
  }
  next();
};

const citizenOnly = (req, res, next) => {
  if (!req.user || req.user.type !== 'citizen') {
    return res.status(403).json({ message: 'Access denied. Citizens only.' });
  }
  next();
};

module.exports = { verifySession, staffToken, optionalAuth, authMiddleware, staffOnly, headOnly, citizenOnly };
