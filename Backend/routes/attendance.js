const express = require('express');
const { body, validationResult } = require('express-validator');
const { getPool, sql } = require('../config/database');
const { isMock, mockAttendance, getTodayStr, getAttendanceByUserAndDate } = require('../utils/mock');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Mark attendance for today
router.post('/mark', [
  authenticateToken,
  body('status').isIn(['present', 'absent', 'late']).withMessage('Invalid status'),
  body('checkInTime').optional().matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Invalid time format'),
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

    const { status, checkInTime, notes } = req.body;
    const userId = req.user.id;
    const today = getTodayStr();

    if (isMock()) {
      const existing = getAttendanceByUserAndDate(userId, today);
      if (existing) {
        existing.status = status;
        existing.checkInTime = checkInTime || null;
        existing.notes = notes || null;
        return res.json({ message: 'Attendance updated successfully' });
      }
      mockAttendance.push({
        id: mockAttendance.length + 1,
        userId,
        date: today,
        status,
        checkInTime: checkInTime || null,
        checkOutTime: null,
        notes: notes || null,
        dayOfWeek: new Date().toLocaleDateString('en-US', { weekday: 'long' }),
      });
      return res.json({ message: 'Attendance marked successfully' });
    }

    const pool = getPool();

    // Check if attendance already marked for today
    const existingResult = await pool.request()
      .input('userId', sql.Int, userId)
      .input('date', sql.Date, today)
      .query('SELECT id FROM Attendance WHERE userId = @userId AND date = @date');

    if (existingResult.recordset.length > 0) {
      // Update existing attendance
      await pool.request()
        .input('userId', sql.Int, userId)
        .input('date', sql.Date, today)
        .input('status', sql.NVarChar, status)
        .input('checkInTime', sql.Time, checkInTime || null)
        .input('notes', sql.NVarChar, notes || null)
        .query(`
          UPDATE Attendance 
          SET status = @status, checkInTime = @checkInTime, notes = @notes
          WHERE userId = @userId AND date = @date
        `);

      res.json({ message: 'Attendance updated successfully' });
    } else {
      // Insert new attendance record
      await pool.request()
        .input('userId', sql.Int, userId)
        .input('date', sql.Date, today)
        .input('status', sql.NVarChar, status)
        .input('checkInTime', sql.Time, checkInTime || null)
        .input('notes', sql.NVarChar, notes || null)
        .query(`
          INSERT INTO Attendance (userId, date, status, checkInTime, notes)
          VALUES (@userId, @date, @status, @checkInTime, @notes)
        `);

      res.json({ message: 'Attendance marked successfully' });
    }

  } catch (error) {
    console.error('Mark attendance error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get attendance for current user
router.get('/my-attendance', authenticateToken, async (req, res) => {
  try {
    const { month, year } = req.query;
    const userId = req.user.id;

    if (isMock()) {
      const list = mockAttendance
        .filter(a => a.userId === userId)
        .filter(a => {
          if (!month || !year) return true;
          const d = new Date(a.date);
          return (d.getMonth() + 1) === parseInt(month) && d.getFullYear() === parseInt(year);
        })
        .sort((a,b) => new Date(b.date) - new Date(a.date));

      const totalDays = list.length;
      const presentDays = list.filter(r => r.status === 'present').length;
      const absentDays = list.filter(r => r.status === 'absent').length;
      const lateDays = list.filter(r => r.status === 'late').length;
      const attendancePercentage = totalDays > 0 ? ((presentDays + lateDays) / totalDays * 100).toFixed(2) : 0;

      return res.json({
        message: 'Attendance retrieved successfully',
        attendance: list,
        statistics: {
          totalDays,
          presentDays,
          absentDays,
          lateDays,
          attendancePercentage: parseFloat(attendancePercentage)
        }
      });
    }

    const pool = getPool();

    let query = `
      SELECT 
        date, status, checkInTime, checkOutTime, notes,
        DATENAME(weekday, date) as dayOfWeek
      FROM Attendance 
      WHERE userId = @userId
    `;

    const request = pool.request().input('userId', sql.Int, userId);

    if (month && year) {
      query += ` AND MONTH(date) = @month AND YEAR(date) = @year`;
      request.input('month', sql.Int, parseInt(month));
      request.input('year', sql.Int, parseInt(year));
    }

    query += ` ORDER BY date DESC`;

    const result = await request.query(query);

    // Calculate statistics
    const totalDays = result.recordset.length;
    const presentDays = result.recordset.filter(r => r.status === 'present').length;
    const absentDays = result.recordset.filter(r => r.status === 'absent').length;
    const lateDays = result.recordset.filter(r => r.status === 'late').length;
    const attendancePercentage = totalDays > 0 ? ((presentDays + lateDays) / totalDays * 100).toFixed(2) : 0;

    res.json({
      message: 'Attendance retrieved successfully',
      attendance: result.recordset,
      statistics: {
        totalDays,
        presentDays,
        absentDays,
        lateDays,
        attendancePercentage: parseFloat(attendancePercentage)
      }
    });

  } catch (error) {
    console.error('Get attendance error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get today's attendance status
router.get('/today', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const today = getTodayStr();

    if (isMock()) {
      const attendance = getAttendanceByUserAndDate(userId, today) || null;
      return res.json({
        message: "Today's attendance status retrieved",
        attendance,
        hasMarkedToday: !!attendance
      });
    }

    const pool = getPool();

    const result = await pool.request()
      .input('userId', sql.Int, userId)
      .input('date', sql.Date, today)
      .query('SELECT * FROM Attendance WHERE userId = @userId AND date = @date');

    res.json({
      message: 'Today\'s attendance status retrieved',
      attendance: result.recordset[0] || null,
      hasMarkedToday: result.recordset.length > 0
    });

  } catch (error) {
    console.error('Get today attendance error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Check out (for admin or self)
router.post('/checkout', [
  authenticateToken,
  body('checkOutTime').matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Invalid time format')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const { checkOutTime } = req.body;
    const userId = req.user.id;
    const today = getTodayStr();

    if (isMock()) {
      const attendance = getAttendanceByUserAndDate(userId, today);
      if (!attendance) {
        return res.status(404).json({ message: 'No attendance record found for today' });
      }
      attendance.checkOutTime = checkOutTime;
      return res.json({ message: 'Check-out time recorded successfully' });
    }

    const pool = getPool();

    const result = await pool.request()
      .input('userId', sql.Int, userId)
      .input('date', sql.Date, today)
      .input('checkOutTime', sql.Time, checkOutTime)
      .query(`
        UPDATE Attendance 
        SET checkOutTime = @checkOutTime
        WHERE userId = @userId AND date = @date
      `);

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ message: 'No attendance record found for today' });
    }

    res.json({ message: 'Check-out time recorded successfully' });

  } catch (error) {
    console.error('Checkout error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

module.exports = router;