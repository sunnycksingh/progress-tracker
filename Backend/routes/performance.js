const express = require('express');
const { getPool, sql } = require('../config/database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const { isMock, mockAttendance, mockTestResults, mockCurriculum } = require('../utils/mock');

const router = express.Router();

// Get user performance dashboard
router.get('/dashboard', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    if (isMock()) {
      const userAttendance = mockAttendance.filter(a => a.userId === userId);
      const totalDays = userAttendance.length;
      const presentDays = userAttendance.filter(a => a.status === 'present').length;
      const absentDays = userAttendance.filter(a => a.status === 'absent').length;
      const lateDays = userAttendance.filter(a => a.status === 'late').length;
      const attendancePercentage = totalDays > 0 ? Number(((presentDays + lateDays) / totalDays * 100).toFixed(2)) : 0;

      const userResults = mockTestResults.filter(r => r.userId === userId);
      const totalTests = userResults.length;
      const avg = totalTests > 0 ? Number((userResults.reduce((s, r) => s + r.percentage, 0) / totalTests).toFixed(2)) : 0;
      const best = userResults.length ? Math.max(...userResults.map(r => r.percentage)) : 0;
      const worst = userResults.length ? Math.min(...userResults.map(r => r.percentage)) : 0;

      const totalTopics = mockCurriculum.filter(c => c.isActive).length;
      // For mock, consider attendedTopics as present days ratio for a simple proxy
      const attendedTopics = Math.min(totalTopics, presentDays);
      const completionPercentage = totalTopics > 0 ? Number(((attendedTopics / totalTopics) * 100).toFixed(2)) : 0;

      // Recent tests sorted by completedAt desc
      const recentTests = userResults
        .slice()
        .sort((a,b) => new Date(b.completedAt) - new Date(a.completedAt))
        .slice(0,5)
        .map(r => ({
          title: (mockCurriculum.find(c => c.weekNumber === r.weekNumber)?.topic) || 'Weekly Assessment',
          score: r.score,
          totalMarks: r.totalMarks,
          percentage: r.percentage,
          completedAt: r.completedAt,
        }));

      // Weekly trend (last 4 weeks) based on attendance dates
      const fourWeeksAgo = new Date();
      fourWeeksAgo.setDate(fourWeeksAgo.getDate() - 28);
      const weeklyMap = new Map();
      userAttendance
        .filter(a => new Date(a.date) >= fourWeeksAgo)
        .forEach(a => {
          const week = getWeekNumber(new Date(a.date));
          if (!weeklyMap.has(week)) weeklyMap.set(week, { weekNumber: week, totalDays: 0, attendedDays: 0 });
          const w = weeklyMap.get(week);
          w.totalDays += 1;
          if (a.status === 'present' || a.status === 'late') w.attendedDays += 1;
        });

      const weeklyTrend = Array.from(weeklyMap.values()).sort((a,b) => a.weekNumber - b.weekNumber);

      return res.json({
        message: 'Performance dashboard retrieved successfully',
        performance: {
          attendance: { totalDays, presentDays, absentDays, lateDays, attendancePercentage },
          tests: { totalTests, averageScore: avg, bestScore: best, worstScore: worst },
          curriculum: { totalTopics, attendedTopics, skippedTopics: 0, completionPercentage },
          recentTests,
          weeklyTrend
        }
      });
    }

    const pool = getPool();

    // Get attendance statistics
    const attendanceResult = await pool.request()
      .input('userId', sql.Int, userId)
      .query(`
        SELECT 
          COUNT(*) as totalDays,
          COUNT(CASE WHEN status = 'present' THEN 1 END) as presentDays,
          COUNT(CASE WHEN status = 'absent' THEN 1 END) as absentDays,
          COUNT(CASE WHEN status = 'late' THEN 1 END) as lateDays
        FROM Attendance 
        WHERE userId = @userId
      `);

    // Get test performance
    const testResult = await pool.request()
      .input('userId', sql.Int, userId)
      .query(`
        SELECT 
          COUNT(*) as totalTests,
          AVG(CAST(percentage as FLOAT)) as averageScore,
          MAX(percentage) as bestScore,
          MIN(percentage) as worstScore
        FROM TestResults 
        WHERE userId = @userId
      `);

    // Get curriculum progress
    const curriculumResult = await pool.request()
      .input('userId', sql.Int, userId)
      .query(`
        SELECT 
          COUNT(DISTINCT c.id) as totalTopics,
          COUNT(CASE WHEN cp.status = 'attended' THEN 1 END) as attendedTopics,
          COUNT(CASE WHEN cp.status = 'skipped' THEN 1 END) as skippedTopics
        FROM Curriculum c
        LEFT JOIN CurriculumProgress cp ON c.id = cp.curriculumId AND cp.userId = @userId
        WHERE c.isActive = 1
      `);

    // Get recent test results
    const recentTestsResult = await pool.request()
      .input('userId', sql.Int, userId)
      .query(`
        SELECT TOP 5
          t.title,
          tr.score,
          tr.totalMarks,
          tr.percentage,
          tr.completedAt
        FROM TestResults tr
        JOIN Tests t ON tr.testId = t.id
        WHERE tr.userId = @userId
        ORDER BY tr.completedAt DESC
      `);

    // Get weekly attendance trend (last 4 weeks)
    const weeklyAttendanceResult = await pool.request()
      .input('userId', sql.Int, userId)
      .query(`
        SELECT 
          DATEPART(week, date) as weekNumber,
          COUNT(*) as totalDays,
          COUNT(CASE WHEN status IN ('present', 'late') THEN 1 END) as attendedDays
        FROM Attendance 
        WHERE userId = @userId 
          AND date >= DATEADD(week, -4, GETDATE())
        GROUP BY DATEPART(week, date)
        ORDER BY weekNumber
      `);

    const attendance = attendanceResult.recordset[0];
    const tests = testResult.recordset[0];
    const curriculum = curriculumResult.recordset[0];

    // Calculate percentages
    const attendancePercentage = attendance.totalDays > 0 
      ? ((attendance.presentDays + attendance.lateDays) / attendance.totalDays * 100).toFixed(2)
      : 0;

    const curriculumPercentage = curriculum.totalTopics > 0
      ? (curriculum.attendedTopics / curriculum.totalTopics * 100).toFixed(2)
      : 0;

    res.json({
      message: 'Performance dashboard retrieved successfully',
      performance: {
        attendance: {
          ...attendance,
          attendancePercentage: parseFloat(attendancePercentage)
        },
        tests: {
          ...tests,
          averageScore: tests.averageScore ? parseFloat(tests.averageScore.toFixed(2)) : 0
        },
        curriculum: {
          ...curriculum,
          completionPercentage: parseFloat(curriculumPercentage)
        },
        recentTests: recentTestsResult.recordset,
        weeklyTrend: weeklyAttendanceResult.recordset
      }
    });

  } catch (error) {
    console.error('Get performance error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get detailed attendance report
router.get('/attendance-report', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { startDate, endDate } = req.query;

    if (isMock()) {
      let list = mockAttendance.filter(a => a.userId === userId);
      if (startDate) list = list.filter(a => new Date(a.date) >= new Date(startDate));
      if (endDate) list = list.filter(a => new Date(a.date) <= new Date(endDate));
      list = list
        .slice()
        .sort((a,b) => new Date(b.date) - new Date(a.date))
        .map(a => ({
          ...a,
          dayOfWeek: new Date(a.date).toLocaleDateString('en-US', { weekday: 'long' }),
          hoursWorked: a.checkInTime && a.checkOutTime ? diffMinutes(a.checkInTime, a.checkOutTime) : null
        }));
      return res.json({ message: 'Attendance report retrieved successfully', report: list });
    }

    const pool = getPool();

    let query = `
      SELECT 
        date,
        status,
        checkInTime,
        checkOutTime,
        notes,
        DATENAME(weekday, date) as dayOfWeek,
        DATEDIFF(minute, checkInTime, checkOutTime) as hoursWorked
      FROM Attendance 
      WHERE userId = @userId
    `;

    const request = pool.request().input('userId', sql.Int, userId);

    if (startDate) {
      query += ` AND date >= @startDate`;
      request.input('startDate', sql.Date, startDate);
    }

    if (endDate) {
      query += ` AND date <= @endDate`;
      request.input('endDate', sql.Date, endDate);
    }

    query += ` ORDER BY date DESC`;

    const result = await request.query(query);

    res.json({
      message: 'Attendance report retrieved successfully',
      report: result.recordset
    });

  } catch (error) {
    console.error('Get attendance report error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get test performance analysis
router.get('/test-analysis', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    if (isMock()) {
      const history = mockTestResults
        .filter(r => r.userId === userId)
        .sort((a,b) => new Date(a.completedAt) - new Date(b.completedAt))
        .map((r, idx, arr) => ({
          title: 'Weekly Assessment',
          weekNumber: idx + 1,
          score: r.score,
          totalMarks: r.totalMarks,
          percentage: r.percentage,
          completedAt: r.completedAt,
          scheduledDate: r.completedAt,
          previousScore: idx > 0 ? arr[idx-1].percentage : null,
          improvement: idx > 0 ? Number((r.percentage - arr[idx-1].percentage).toFixed(2)) : null
        }));

      // Simple grouping by subject not available in mock; return general
      const subjectPerformance = [
        { subject: 'General', averageScore: history.length ? Number((history.reduce((s,t)=>s+t.percentage,0)/history.length).toFixed(2)) : 0, testCount: history.length }
      ];

      return res.json({
        message: 'Test analysis retrieved successfully',
        analysis: { testHistory: history, subjectPerformance }
      });
    }

    const pool = getPool();

    // Get test results with trends
    const result = await pool.request()
      .input('userId', sql.Int, userId)
      .query(`
        SELECT 
          t.title,
          t.weekNumber,
          tr.score,
          tr.totalMarks,
          tr.percentage,
          tr.completedAt,
          t.scheduledDate,
          LAG(tr.percentage) OVER (ORDER BY tr.completedAt) as previousScore
        FROM TestResults tr
        JOIN Tests t ON tr.testId = t.id
        WHERE tr.userId = @userId
        ORDER BY tr.completedAt
      `);

    // Calculate improvement trends
    const testsWithTrends = result.recordset.map(test => ({
      ...test,
      improvement: test.previousScore ? (test.percentage - test.previousScore).toFixed(2) : null
    }));

    // Get subject-wise performance
    const subjectResult = await pool.request()
      .input('userId', sql.Int, userId)
      .query(`
        SELECT 
          CASE 
            WHEN t.title LIKE '%DSA%' OR t.title LIKE '%Algorithm%' THEN 'DSA'
            WHEN t.title LIKE '%System%' THEN 'System Design'
            WHEN t.title LIKE '%Web%' OR t.title LIKE '%React%' THEN 'Web Development'
            WHEN t.title LIKE '%Database%' OR t.title LIKE '%SQL%' THEN 'Database'
            ELSE 'General'
          END as subject,
          AVG(CAST(tr.percentage as FLOAT)) as averageScore,
          COUNT(*) as testCount
        FROM TestResults tr
        JOIN Tests t ON tr.testId = t.id
        WHERE tr.userId = @userId
        GROUP BY 
          CASE 
            WHEN t.title LIKE '%DSA%' OR t.title LIKE '%Algorithm%' THEN 'DSA'
            WHEN t.title LIKE '%System%' THEN 'System Design'
            WHEN t.title LIKE '%Web%' OR t.title LIKE '%React%' THEN 'Web Development'
            WHEN t.title LIKE '%Database%' OR t.title LIKE '%SQL%' THEN 'Database'
            ELSE 'General'
          END
      `);

    res.json({
      message: 'Test analysis retrieved successfully',
      analysis: {
        testHistory: testsWithTrends,
        subjectPerformance: subjectResult.recordset.map(subject => ({
          ...subject,
          averageScore: parseFloat(subject.averageScore.toFixed(2))
        }))
      }
    });

  } catch (error) {
    console.error('Get test analysis error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get all users performance (admin only)
router.get('/all-users', [authenticateToken, requireAdmin], async (req, res) => {
  try {
    if (isMock()) {
      // Only two users in mock; return synthetic aggregates
      const users = [
        { id: 2, username: 'student', role: 'user' }
      ];
      const performance = users.map(u => {
        const att = mockAttendance.filter(a => a.userId === u.id);
        const totalAttendance = att.length;
        const presentDays = att.filter(a => a.status === 'present' || a.status === 'late').length;
        const completedTests = mockTestResults.filter(r => r.userId === u.id).length;
        const averageTestScore = completedTests ? Number((mockTestResults.filter(r=>r.userId===u.id).reduce((s,r)=>s+r.percentage,0)/completedTests).toFixed(2)) : 0;
        const totalTopics = mockCurriculum.filter(c => c.isActive).length;
        const attendedTopics = Math.min(totalTopics, presentDays);
        return {
          id: u.id,
          username: u.username,
          role: u.role,
          totalAttendance,
          presentDays,
          completedTests,
          averageTestScore,
          attendedTopics,
          totalTopics,
          attendancePercentage: totalAttendance ? Number(((presentDays/totalAttendance)*100).toFixed(2)) : 0,
          curriculumCompletion: totalTopics ? Number(((attendedTopics/totalTopics)*100).toFixed(2)) : 0,
        };
      });
      return res.json({ message: 'All users performance retrieved successfully', performance });
    }

    const pool = getPool();

    const result = await pool.request().query(`
      SELECT 
        u.id,
        u.username,
        u.role,
        COUNT(DISTINCT a.id) as totalAttendance,
        COUNT(DISTINCT CASE WHEN a.status IN ('present', 'late') THEN a.id END) as presentDays,
        COUNT(DISTINCT tr.id) as completedTests,
        AVG(CAST(tr.percentage as FLOAT)) as averageTestScore,
        COUNT(DISTINCT CASE WHEN cp.status = 'attended' THEN cp.id END) as attendedTopics,
        COUNT(DISTINCT c.id) as totalTopics
      FROM Users u
      LEFT JOIN Attendance a ON u.id = a.userId
      LEFT JOIN TestResults tr ON u.id = tr.userId
      LEFT JOIN CurriculumProgress cp ON u.id = cp.userId
      LEFT JOIN Curriculum c ON c.isActive = 1
      WHERE u.isActive = 1 AND u.role != 'admin'
      GROUP BY u.id, u.username, u.role
      ORDER BY u.username
    `);

    const usersPerformance = result.recordset.map(user => ({
      ...user,
      attendancePercentage: user.totalAttendance > 0 
        ? parseFloat((user.presentDays / user.totalAttendance * 100).toFixed(2))
        : 0,
      averageTestScore: user.averageTestScore 
        ? parseFloat(user.averageTestScore.toFixed(2))
        : 0,
      curriculumCompletion: user.totalTopics > 0
        ? parseFloat((user.attendedTopics / user.totalTopics * 100).toFixed(2))
        : 0
    }));

    res.json({
      message: 'All users performance retrieved successfully',
      performance: usersPerformance
    });

  } catch (error) {
    console.error('Get all users performance error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get performance comparison (admin only)
router.get('/comparison', [authenticateToken, requireAdmin], async (req, res) => {
  try {
    if (isMock()) {
      // Provide simple mock comparison
      const weeklyAttendance = [];
      const testScores = mockTestResults.map(r => ({ weekNumber: 1, username: r.userId === 2 ? 'student' : 'admin', percentage: r.percentage }));
      return res.json({ message: 'Performance comparison retrieved successfully', comparison: { weeklyAttendance, testScores } });
    }

    const pool = getPool();

    // Get weekly performance comparison
    const weeklyResult = await pool.request().query(`
      SELECT 
        DATEPART(week, a.date) as weekNumber,
        u.username,
        COUNT(CASE WHEN a.status IN ('present', 'late') THEN 1 END) as attendedDays,
        COUNT(*) as totalDays
      FROM Users u
      LEFT JOIN Attendance a ON u.id = a.userId AND a.date >= DATEADD(week, -8, GETDATE())
      WHERE u.isActive = 1 AND u.role != 'admin'
      GROUP BY DATEPART(week, a.date), u.username, u.id
      ORDER BY weekNumber, u.username
    `);

    // Get test score comparison
    const testResult = await pool.request().query(`
      SELECT 
        t.weekNumber,
        u.username,
        tr.percentage
      FROM Users u
      JOIN TestResults tr ON u.id = tr.userId
      JOIN Tests t ON tr.testId = t.id
      WHERE u.isActive = 1 AND u.role != 'admin'
      ORDER BY t.weekNumber, u.username
    `);

    res.json({
      message: 'Performance comparison retrieved successfully',
      comparison: {
        weeklyAttendance: weeklyResult.recordset,
        testScores: testResult.recordset
      }
    });

  } catch (error) {
    console.error('Get performance comparison error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

module.exports = router;
