import axios from 'axios';
import toast from 'react-hot-toast';

const API_BASE_URL = 'http://localhost:5000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
      toast.error('Session expired. Please login again.');
    } else if (error.response?.data?.message) {
      toast.error(error.response.data.message);
    } else {
      toast.error('An error occurred. Please try again.');
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  logout: () => api.post('/auth/logout'),
  getProfile: () => api.get('/auth/profile'),
  verifyToken: () => api.get('/auth/verify'),
};

// Attendance API
export const attendanceAPI = {
  markAttendance: (data) => api.post('/attendance/mark', data),
  getMyAttendance: (params) => api.get('/attendance/my-attendance', { params }),
  getTodayAttendance: () => api.get('/attendance/today'),
  checkout: (data) => api.post('/attendance/checkout', data),
};

// Curriculum API
export const curriculumAPI = {
  getWeekCurriculum: (weekNumber) => api.get(`/curriculum/week/${weekNumber}`),
  getAllCurriculum: () => api.get('/curriculum/all'),
  markProgress: (data) => api.post('/curriculum/progress', data),
  submitRequest: (data) => api.post('/curriculum/request', data),
  getRequests: () => api.get('/curriculum/requests'),
  respondToRequest: (requestId, data) => api.put(`/curriculum/requests/${requestId}`, data),
  addCurriculumItem: (data) => api.post('/curriculum/add', data),
};

// Tests API
export const testsAPI = {
  getAllTests: () => api.get('/tests'),
  getUpcomingTests: () => api.get('/tests/upcoming'),
  getTest: (testId) => api.get(`/tests/${testId}`),
  submitResult: (testId, data) => api.post(`/tests/${testId}/result`, data),
  createTest: (data) => api.post('/tests', data),
  updateTest: (testId, data) => api.put(`/tests/${testId}`, data),
  deleteTest: (testId) => api.delete(`/tests/${testId}`),
};

// Performance API
export const performanceAPI = {
  getDashboard: () => api.get('/performance/dashboard'),
  getAttendanceReport: (params) => api.get('/performance/attendance-report', { params }),
  getTestAnalysis: () => api.get('/performance/test-analysis'),
  getAllUsersPerformance: () => api.get('/performance/all-users'),
  getPerformanceComparison: () => api.get('/performance/comparison'),
};

export default api;
