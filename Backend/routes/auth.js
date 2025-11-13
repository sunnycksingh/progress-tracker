const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { getPool, sql } = require('../config/database');
const { isMock, findUserByUsername, mockAttendance, mockTestResults } = require('../utils/mock');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Login endpoint
router.post('/login', [
  body('username').trim().isLength({ min: 1 }).withMessage('Username is required'),
  body('password').isLength({ min: 1 }).withMessage('Password is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const { username, password } = req.body;

    if (isMock()) {
      // Mock users with simple passwords
      const user = findUserByUsername(username);
      const passwordOk = (username === 'sunny' && password === 'sd123') ||
                         (username === 'diana' && password === 'ds123');
      if (!user || !passwordOk) {
        return res.status(401).json({ message: 'Invalid credentials' });
      }
      const token = jwt.sign(
        { userId: user.id, username: user.username, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );
      return res.json({
        message: 'Login successful',
        token,
        user
      });
    }

    const pool = getPool();

    // Find user
    const result = await pool.request()
      .input('username', sql.NVarChar, username)
      .query('SELECT id, username, password, role, isActive FROM Users WHERE username = @username AND isActive = 1');

    if (result.recordset.length === 0) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const user = result.recordset[0];

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Generate JWT token
    const token = jwt.sign(
      { 
        userId: user.id, 
        username: user.username, 
        role: user.role 
      },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        username: user.username,
        role: user.role
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get current user profile
router.get('/profile', authenticateToken, async (req, res) => {
  try {
    if (isMock()) {
      const totalAttendance = mockAttendance.filter(a => a.userId === req.user.id).length;
      const completedTests = mockTestResults.filter(r => r.userId === req.user.id).length;
      return res.json({
        message: 'Profile retrieved successfully',
        user: {
          id: req.user.id,
          username: req.user.username,
          role: req.user.role,
          createdAt: new Date().toISOString(),
          totalAttendance,
          completedTests,
        }
      });
    }

    const pool = getPool();
    const result = await pool.request()
      .input('userId', sql.Int, req.user.id)
      .query(`
        SELECT 
          u.id, u.username, u.role, u.createdAt,
          COUNT(DISTINCT a.id) as totalAttendance,
          COUNT(DISTINCT tr.id) as completedTests
        FROM Users u
        LEFT JOIN Attendance a ON u.id = a.userId
        LEFT JOIN TestResults tr ON u.id = tr.userId
        WHERE u.id = @userId
        GROUP BY u.id, u.username, u.role, u.createdAt
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      message: 'Profile retrieved successfully',
      user: result.recordset[0]
    });

  } catch (error) {
    console.error('Profile error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Verify token endpoint
router.get('/verify', authenticateToken, (req, res) => {
  res.json({
    message: 'Token is valid',
    user: {
      id: req.user.id,
      username: req.user.username,
      role: req.user.role
    }
  });
});

// Logout endpoint (client-side token removal)
router.post('/logout', authenticateToken, (req, res) => {
  res.json({ message: 'Logout successful' });
});

module.exports = router;