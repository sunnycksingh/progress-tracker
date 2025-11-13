const express = require('express');
const { body, validationResult } = require('express-validator');
const { getPool, sql } = require('../config/database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Get curriculum for a specific week
router.get('/week/:weekNumber', authenticateToken, async (req, res) => {
  try {
    const { weekNumber } = req.params;
    const userId = req.user.id;
    const pool = getPool();

    const result = await pool.request()
      .input('weekNumber', sql.Int, parseInt(weekNumber))
      .input('userId', sql.Int, userId)
      .query(`
        SELECT 
          c.*,
          cp.status as progressStatus,
          cp.notes as progressNotes,
          cp.date as progressDate,
          DATENAME(weekday, DATEADD(day, c.dayOfWeek - 1, DATEADD(week, c.weekNumber - 1, '2024-01-01'))) as dayName
        FROM Curriculum c
        LEFT JOIN CurriculumProgress cp ON c.id = cp.curriculumId AND cp.userId = @userId
        WHERE c.weekNumber = @weekNumber AND c.isActive = 1
        ORDER BY c.dayOfWeek, c.startTime
      `);

    res.json({
      message: 'Curriculum retrieved successfully',
      curriculum: result.recordset,
      weekNumber: parseInt(weekNumber)
    });

  } catch (error) {
    console.error('Get curriculum error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get all curriculum (admin only)
router.get('/all', [authenticateToken, requireAdmin], async (req, res) => {
  try {
    const pool = getPool();

    const result = await pool.request().query(`
      SELECT 
        c.*,
        COUNT(cp.id) as totalProgress,
        COUNT(CASE WHEN cp.status = 'completed' THEN 1 END) as completedProgress,
        DATENAME(weekday, DATEADD(day, c.dayOfWeek - 1, DATEADD(week, c.weekNumber - 1, '2024-01-01'))) as dayName
      FROM Curriculum c
      LEFT JOIN CurriculumProgress cp ON c.id = cp.curriculumId
      WHERE c.isActive = 1
      GROUP BY c.id, c.weekNumber, c.dayOfWeek, c.subject, c.topic, c.startTime, c.endTime, c.description, c.isActive, c.createdAt, c.updatedAt
      ORDER BY c.weekNumber, c.dayOfWeek, c.startTime
    `);

    res.json({
      message: 'All curriculum retrieved successfully',
      curriculum: result.recordset
    });

  } catch (error) {
    console.error('Get all curriculum error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Mark curriculum progress
router.post('/progress', [
  authenticateToken,
  body('curriculumId').isInt().withMessage('Valid curriculum ID required'),
  body('status').isIn(['pending', 'attended', 'skipped']).withMessage('Invalid status'),
  body('notes').optional().isLength({ max: 500 }).withMessage('Notes too long')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const { curriculumId, status, notes } = req.body;
    const userId = req.user.id;
    const today = new Date().toISOString().split('T')[0];
    const pool = getPool();

    // Check if progress already exists
    const existingResult = await pool.request()
      .input('userId', sql.Int, userId)
      .input('curriculumId', sql.Int, curriculumId)
      .input('date', sql.Date, today)
      .query('SELECT id FROM CurriculumProgress WHERE userId = @userId AND curriculumId = @curriculumId AND date = @date');

    if (existingResult.recordset.length > 0) {
      // Update existing progress
      await pool.request()
        .input('userId', sql.Int, userId)
        .input('curriculumId', sql.Int, curriculumId)
        .input('date', sql.Date, today)
        .input('status', sql.NVarChar, status)
        .input('notes', sql.NVarChar, notes || null)
        .query(`
          UPDATE CurriculumProgress 
          SET status = @status, notes = @notes
          WHERE userId = @userId AND curriculumId = @curriculumId AND date = @date
        `);
    } else {
      // Insert new progress
      await pool.request()
        .input('userId', sql.Int, userId)
        .input('curriculumId', sql.Int, curriculumId)
        .input('date', sql.Date, today)
        .input('status', sql.NVarChar, status)
        .input('notes', sql.NVarChar, notes || null)
        .query(`
          INSERT INTO CurriculumProgress (userId, curriculumId, date, status, notes)
          VALUES (@userId, @curriculumId, @date, @status, @notes)
        `);
    }

    res.json({ message: 'Progress updated successfully' });

  } catch (error) {
    console.error('Update progress error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Add new curriculum item (admin only)
router.post('/add', [
  authenticateToken,
  requireAdmin,
  body('weekNumber').isInt({ min: 1 }).withMessage('Valid week number required'),
  body('dayOfWeek').isInt({ min: 1, max: 7 }).withMessage('Valid day of week required (1-7)'),
  body('subject').trim().isLength({ min: 1 }).withMessage('Subject is required'),
  body('topic').trim().isLength({ min: 1 }).withMessage('Topic is required'),
  body('startTime').matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Valid start time required'),
  body('endTime').matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Valid end time required'),
  body('description').optional().isLength({ max: 1000 }).withMessage('Description too long')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const { weekNumber, dayOfWeek, subject, topic, startTime, endTime, description } = req.body;
    const pool = getPool();

    await pool.request()
      .input('weekNumber', sql.Int, weekNumber)
      .input('dayOfWeek', sql.Int, dayOfWeek)
      .input('subject', sql.NVarChar, subject)
      .input('topic', sql.NVarChar, topic)
      .input('startTime', sql.Time, startTime)
      .input('endTime', sql.Time, endTime)
      .input('description', sql.NVarChar, description || null)
      .query(`
        INSERT INTO Curriculum (weekNumber, dayOfWeek, subject, topic, startTime, endTime, description)
        VALUES (@weekNumber, @dayOfWeek, @subject, @topic, @startTime, @endTime, @description)
      `);

    res.json({ message: 'Curriculum item added successfully' });

  } catch (error) {
    console.error('Add curriculum error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Submit curriculum request
router.post('/request', [
  authenticateToken,
  body('requestType').isIn(['add', 'modify', 'remove']).withMessage('Invalid request type'),
  body('subject').optional().trim().isLength({ min: 1 }).withMessage('Subject required for add/modify requests'),
  body('topic').optional().trim().isLength({ min: 1 }).withMessage('Topic required for add/modify requests'),
  body('description').trim().isLength({ min: 1 }).withMessage('Description is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const { requestType, subject, topic, description } = req.body;
    const userId = req.user.id;
    const pool = getPool();

    await pool.request()
      .input('userId', sql.Int, userId)
      .input('requestType', sql.NVarChar, requestType)
      .input('subject', sql.NVarChar, subject || null)
      .input('topic', sql.NVarChar, topic || null)
      .input('description', sql.NVarChar, description)
      .query(`
        INSERT INTO CurriculumRequests (userId, requestType, subject, topic, description)
        VALUES (@userId, @requestType, @subject, @topic, @description)
      `);

    res.json({ message: 'Request submitted successfully' });

  } catch (error) {
    console.error('Submit request error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get curriculum requests (admin only)
router.get('/requests', [authenticateToken, requireAdmin], async (req, res) => {
  try {
    const pool = getPool();

    const result = await pool.request().query(`
      SELECT 
        cr.*,
        u.username
      FROM CurriculumRequests cr
      JOIN Users u ON cr.userId = u.id
      ORDER BY cr.createdAt DESC
    `);

    res.json({
      message: 'Requests retrieved successfully',
      requests: result.recordset
    });

  } catch (error) {
    console.error('Get requests error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Respond to curriculum request (admin only)
router.put('/requests/:requestId', [
  authenticateToken,
  requireAdmin,
  body('status').isIn(['approved', 'rejected']).withMessage('Invalid status'),
  body('adminResponse').optional().isLength({ max: 1000 }).withMessage('Response too long')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const { requestId } = req.params;
    const { status, adminResponse } = req.body;
    const pool = getPool();

    await pool.request()
      .input('requestId', sql.Int, parseInt(requestId))
      .input('status', sql.NVarChar, status)
      .input('adminResponse', sql.NVarChar, adminResponse || null)
      .query(`
        UPDATE CurriculumRequests 
        SET status = @status, adminResponse = @adminResponse, updatedAt = GETDATE()
        WHERE id = @requestId
      `);

    res.json({ message: 'Request updated successfully' });

  } catch (error) {
    console.error('Update request error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

module.exports = router;
