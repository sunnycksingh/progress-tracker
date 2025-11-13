const jwt = require('jsonwebtoken');
const { getPool, sql } = require('../config/database');
const { isMock, getUserById } = require('../utils/mock');

const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Access token required' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (isMock()) {
      const user = getUserById(decoded.userId);
      if (!user) {
        return res.status(401).json({ message: 'Invalid token - user not found' });
      }
      req.user = { ...user, isActive: 1 };
      return next();
    }

    // Verify user still exists in database
    const pool = getPool();
    const result = await pool.request()
      .input('userId', sql.Int, decoded.userId)
      .query('SELECT id, username, role, isActive FROM Users WHERE id = @userId AND isActive = 1');

    if (result.recordset.length === 0) {
      return res.status(401).json({ message: 'Invalid token - user not found' });
    }

    req.user = result.recordset[0];
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(403).json({ message: 'Invalid or expired token' });
  }
};

const requireAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  next();
};

module.exports = {
  authenticateToken,
  requireAdmin
};