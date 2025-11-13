const isMock = () => process.env.MOCK_MODE === 'true';

// Mock users
const mockUsers = [
  { id: 1, username: 'sunny', role: 'admin' },  // admin
  { id: 2, username: 'diana', role: 'user' },  // Student
];

// In-memory stores
const mockAttendance = [];
const mockCurriculum = [
  { id: 1, weekNumber: 1, dayOfWeek: 1, subject: 'DSA', topic: 'Arrays and Strings', startTime: '08:00', endTime: '10:00', description: 'Intro to arrays and strings', isActive: 1 },
  { id: 2, weekNumber: 1, dayOfWeek: 2, subject: 'Web', topic: 'React Basics', startTime: '10:30', endTime: '12:00', description: 'Components and hooks', isActive: 1 },
];
const mockCurriculumProgress = [];
const mockCurriculumRequests = [];
const mockTests = [
  { id: 1, title: 'Week 1 Assessment', description: 'Arrays, Strings', weekNumber: 1, scheduledDate: new Date(Date.now()+ 5*24*3600*1000).toISOString(), duration: 60, totalMarks: 100, referenceLinks: 'https://leetcode.com' , isActive: 1},
];
const mockTestResults = [];

// Helpers
const findUserByUsername = (username) => mockUsers.find(u => u.username === username);
const getUserById = (id) => mockUsers.find(u => u.id === id);

// Attendance helpers
const getTodayStr = () => new Date().toISOString().split('T')[0];
const getAttendanceByUserAndDate = (userId, dateStr) => mockAttendance.find(a => a.userId === userId && a.date === dateStr);

module.exports = {
  isMock,
  mockUsers,
  mockAttendance,
  mockCurriculum,
  mockCurriculumProgress,
  mockCurriculumRequests,
  mockTests,
  mockTestResults,
  findUserByUsername,
  getUserById,
  getTodayStr,
  getAttendanceByUserAndDate,
};
