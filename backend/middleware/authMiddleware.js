const jwt = require('jsonwebtoken');

const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'No token provided. Access denied.' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token.' });
  }
};

const staffOnly = (req, res, next) => {
  if (!req.user || req.user.type !== 'staff') {
    return res.status(403).json({ message: 'Access denied. Staff only.' });
  }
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

module.exports = { authMiddleware, staffOnly, headOnly, citizenOnly };
