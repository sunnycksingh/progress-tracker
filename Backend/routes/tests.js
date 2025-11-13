const express = require('express');
const { body, validationResult } = require('express-validator');
const { getPool, sql } = require('../config/database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const { isMock, mockTests, mockTestResults } = require('../utils/mock');

const router = express.Router();

// Get all tests
router.get('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    if (isMock()) {
      const data = mockTests
        .filter(t => t.isActive)
        .map(t => {
          const r = mockTestResults.find(x => x.userId === userId && x.testId === t.id);
          return {
            ...t,
            score: r?.score || null,
            userTotalMarks: r?.totalMarks || null,
            percentage: r?.percentage || null,
            feedback: r?.feedback || null,
            completedAt: r?.completedAt || null,
            isCompleted: r ? 1 : 0,
          };
        })
        .sort((a,b) => new Date(b.scheduledDate) - new Date(a.scheduledDate));
      return res.json({ message: 'Tests retrieved successfully', tests: data });
    }

    const pool = getPool();

    const result = await pool.request()
      .input('userId', sql.Int, userId)
      .query(`
        SELECT 
          t.*,
          tr.score,
          tr.totalMarks as userTotalMarks,
          tr.percentage,
          tr.feedback,
          tr.completedAt,
          CASE WHEN tr.id IS NOT NULL THEN 1 ELSE 0 END as isCompleted
        FROM Tests t
        LEFT JOIN TestResults tr ON t.id = tr.testId AND tr.userId = @userId
        WHERE t.isActive = 1
        ORDER BY t.scheduledDate DESC
      `);

    res.json({
      message: 'Tests retrieved successfully',
      tests: result.recordset
    });

  } catch (error) {
    console.error('Get tests error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get upcoming tests (next 30 days)
router.get('/upcoming', authenticateToken, async (req, res) => {
  try {
    if (isMock()) {
      const today = new Date();
      const last = new Date();
      last.setDate(last.getDate() + 30);
      const data = mockTests
        .filter(t => t.isActive)
        .filter(t => {
          const d = new Date(t.scheduledDate);
          return d >= new Date(today.toDateString()) && d <= last;
        })
        .sort((a,b) => new Date(a.scheduledDate) - new Date(b.scheduledDate));
      return res.json({ message: 'Upcoming tests retrieved successfully', tests: data });
    }

    const pool = getPool();

    const result = await pool.request().query(`
      SELECT *
      FROM Tests
      WHERE isActive = 1 
        AND scheduledDate >= CAST(GETDATE() AS DATE)
        AND scheduledDate <= DATEADD(day, 30, CAST(GETDATE() AS DATE))
      ORDER BY scheduledDate ASC
    `);

    res.json({
      message: 'Upcoming tests retrieved successfully',
      tests: result.recordset
    });

  } catch (error) {
    console.error('Get upcoming tests error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get test by ID
router.get('/:testId', authenticateToken, async (req, res) => {
  try {
    const { testId } = req.params;
    const userId = req.user.id;

    if (isMock()) {
      const t = mockTests.find(x => x.id === parseInt(testId) && x.isActive);
      if (!t) return res.status(404).json({ message: 'Test not found' });
      const r = mockTestResults.find(x => x.userId === userId && x.testId === t.id);
      return res.json({
        message: 'Test retrieved successfully',
        test: {
          ...t,
          score: r?.score || null,
          userTotalMarks: r?.totalMarks || null,
          percentage: r?.percentage || null,
          feedback: r?.feedback || null,
          completedAt: r?.completedAt || null,
          isCompleted: r ? 1 : 0,
        }
      });
    }

    const pool = getPool();

    const result = await pool.request()
      .input('testId', sql.Int, parseInt(testId))
      .input('userId', sql.Int, userId)
      .query(`
        SELECT 
          t.*,
          tr.score,
          tr.totalMarks as userTotalMarks,
          tr.percentage,
          tr.feedback,
          tr.completedAt,
          CASE WHEN tr.id IS NOT NULL THEN 1 ELSE 0 END as isCompleted
        FROM Tests t
        LEFT JOIN TestResults tr ON t.id = tr.testId AND tr.userId = @userId
        WHERE t.id = @testId AND t.isActive = 1
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ message: 'Test not found' });
    }

    res.json({
      message: 'Test retrieved successfully',
      test: result.recordset[0]
    });

  } catch (error) {
    console.error('Get test error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Submit test result
router.post('/:testId/result', [
  authenticateToken,
  body('score').isInt({ min: 0 }).withMessage('Valid score required'),
  body('feedback').optional().isLength({ max: 1000 }).withMessage('Feedback too long')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const { testId } = req.params;
    const { score, feedback } = req.body;
    const userId = req.user.id;

    if (isMock()) {
      const t = mockTests.find(x => x.id === parseInt(testId) && x.isActive);
      if (!t) return res.status(404).json({ message: 'Test not found' });
      const totalMarks = t.totalMarks || 100;
      const percentage = Number(((score / totalMarks) * 100).toFixed(2));
      const existing = mockTestResults.find(x => x.userId === userId && x.testId === t.id);
      if (existing) {
        existing.score = score;
        existing.totalMarks = totalMarks;
        existing.percentage = percentage;
        existing.feedback = feedback || null;
        existing.completedAt = new Date().toISOString();
      } else {
        mockTestResults.push({
          id: mockTestResults.length + 1,
          userId,
          testId: t.id,
          score,
          totalMarks,
          percentage,
          feedback: feedback || null,
          completedAt: new Date().toISOString(),
        });
      }
      return res.json({
        message: 'Test result submitted successfully',
        result: { score, totalMarks, percentage }
      });
    }

    const pool = getPool();
    
    // Get test details
    const testResult = await pool.request()
      .input('testId', sql.Int, parseInt(testId))
      .query('SELECT totalMarks FROM Tests WHERE id = @testId AND isActive = 1');

    if (testResult.recordset.length === 0) {
      return res.status(404).json({ message: 'Test not found' });
    }

    const totalMarks = testResult.recordset[0].totalMarks;
    const percentage = (score / totalMarks * 100).toFixed(2);

    // Check if result already exists
    const existingResult = await pool.request()
      .input('userId', sql.Int, userId)
      .input('testId', sql.Int, parseInt(testId))
      .query('SELECT id FROM TestResults WHERE userId = @userId AND testId = @testId');

    if (existingResult.recordset.length > 0) {
      // Update existing result
      await pool.request()
        .input('userId', sql.Int, userId)
        .input('testId', sql.Int, parseInt(testId))
        .input('score', sql.Int, score)
        .input('totalMarks', sql.Int, totalMarks)
        .input('percentage', sql.Decimal(5, 2), parseFloat(percentage))
        .input('feedback', sql.NVarChar, feedback || null)
        .query(`
          UPDATE TestResults 
          SET score = @score, totalMarks = @totalMarks, percentage = @percentage, 
              feedback = @feedback, completedAt = GETDATE()
          WHERE userId = @userId AND testId = @testId
        `);
    } else {
      // Insert new result
      await pool.request()
        .input('userId', sql.Int, userId)
        .input('testId', sql.Int, parseInt(testId))
        .input('score', sql.Int, score)
        .input('totalMarks', sql.Int, totalMarks)
        .input('percentage', sql.Decimal(5, 2), parseFloat(percentage))
        .input('feedback', sql.NVarChar, feedback || null)
        .query(`
          INSERT INTO TestResults (userId, testId, score, totalMarks, percentage, feedback)
          VALUES (@userId, @testId, @score, @totalMarks, @percentage, @feedback)
        `);
    }

    res.json({ 
      message: 'Test result submitted successfully',
      result: {
        score,
        totalMarks,
        percentage: parseFloat(percentage)
      }
    });

  } catch (error) {
    console.error('Submit result error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Create new test (admin only)
router.post('/', [
  authenticateToken,
  requireAdmin,
  body('title').trim().isLength({ min: 1 }).withMessage('Title is required'),
  body('weekNumber').isInt({ min: 1 }).withMessage('Valid week number required'),
  body('scheduledDate').isISO8601().withMessage('Valid date required'),
  body('duration').optional().isInt({ min: 1 }).withMessage('Valid duration required'),
  body('totalMarks').optional().isInt({ min: 1 }).withMessage('Valid total marks required'),
  body('description').optional().isLength({ max: 1000 }).withMessage('Description too long'),
  body('referenceLinks').optional().isLength({ max: 2000 }).withMessage('Reference links too long')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const { 
      title, 
      description, 
      weekNumber, 
      scheduledDate, 
      duration = 60, 
      totalMarks = 100, 
      referenceLinks 
    } = req.body;
    const pool = getPool();

    const result = await pool.request()
      .input('title', sql.NVarChar, title)
      .input('description', sql.NVarChar, description || null)
      .input('weekNumber', sql.Int, weekNumber)
      .input('scheduledDate', sql.Date, scheduledDate)
      .input('duration', sql.Int, duration)
      .input('totalMarks', sql.Int, totalMarks)
      .input('referenceLinks', sql.NVarChar, referenceLinks || null)
      .query(`
        INSERT INTO Tests (title, description, weekNumber, scheduledDate, duration, totalMarks, referenceLinks)
        OUTPUT INSERTED.id
        VALUES (@title, @description, @weekNumber, @scheduledDate, @duration, @totalMarks, @referenceLinks)
      `);

    res.json({ 
      message: 'Test created successfully',
      testId: result.recordset[0].id
    });

  } catch (error) {
    console.error('Create test error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Update test (admin only)
router.put('/:testId', [
  authenticateToken,
  requireAdmin,
  body('title').optional().trim().isLength({ min: 1 }).withMessage('Title cannot be empty'),
  body('weekNumber').optional().isInt({ min: 1 }).withMessage('Valid week number required'),
  body('scheduledDate').optional().isISO8601().withMessage('Valid date required'),
  body('duration').optional().isInt({ min: 1 }).withMessage('Valid duration required'),
  body('totalMarks').optional().isInt({ min: 1 }).withMessage('Valid total marks required'),
  body('description').optional().isLength({ max: 1000 }).withMessage('Description too long'),
  body('referenceLinks').optional().isLength({ max: 2000 }).withMessage('Reference links too long')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const { testId } = req.params;
    const updates = req.body;
    const pool = getPool();

    // Build dynamic update query
    const updateFields = [];
    const request = pool.request().input('testId', sql.Int, parseInt(testId));

    Object.keys(updates).forEach(key => {
      if (updates[key] !== undefined) {
        updateFields.push(`${key} = @${key}`);
        request.input(key, updates[key]);
      }
    });

    if (updateFields.length === 0) {
      return res.status(400).json({ message: 'No fields to update' });
    }

    updateFields.push('updatedAt = GETDATE()');

    const query = `UPDATE Tests SET ${updateFields.join(', ')} WHERE id = @testId`;
    const result = await request.query(query);

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ message: 'Test not found' });
    }

    res.json({ message: 'Test updated successfully' });

  } catch (error) {
    console.error('Update test error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Delete test (admin only)
router.delete('/:testId', [authenticateToken, requireAdmin], async (req, res) => {
  try {
    const { testId } = req.params;
    const pool = getPool();

    const result = await pool.request()
      .input('testId', sql.Int, parseInt(testId))
      .query('UPDATE Tests SET isActive = 0 WHERE id = @testId');

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ message: 'Test not found' });
    }

    res.json({ message: 'Test deleted successfully' });

  } catch (error) {
    console.error('Delete test error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

module.exports = router;
