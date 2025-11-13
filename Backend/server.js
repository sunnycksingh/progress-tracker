const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const { connectDB } = require('./config/database');
const initDatabase = require('./scripts/initDatabase');
const { isMock } = require('./utils/mock');

const authRoutes = require('./routes/auth');
const attendanceRoutes = require('./routes/attendance');
const curriculumRoutes = require('./routes/curriculum');
const testRoutes = require('./routes/tests');
const performanceRoutes = require('./routes/performance');

const app = express();

// Security middleware
app.use(helmet({
  crossOriginEmbedderPolicy: false,
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
}));

app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? ['https://your-frontend-domain.com'] 
    : ['http://localhost:5173', 'http://127.0.0.1:5173'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: {
    error: 'Too many requests from this IP, please try again later.'
  }
});
app.use('/api/', limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/curriculum', curriculumRoutes);
app.use('/api/tests', testRoutes);
app.use('/api/performance', performanceRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// API documentation endpoint
app.get('/api', (req, res) => {
  res.json({
    message: 'Progress Tracker API',
    version: '1.0.0',
    endpoints: {
      auth: {
        'POST /api/auth/login': 'User login',
        'GET /api/auth/profile': 'Get user profile',
        'GET /api/auth/verify': 'Verify token',
        'POST /api/auth/logout': 'User logout'
      },
      attendance: {
        'POST /api/attendance/mark': 'Mark attendance',
        'GET /api/attendance/my-attendance': 'Get user attendance',
        'GET /api/attendance/today': 'Get today\'s attendance',
        'POST /api/attendance/checkout': 'Mark checkout time'
      },
      curriculum: {
        'GET /api/curriculum/week/:weekNumber': 'Get curriculum for week',
        'POST /api/curriculum/progress': 'Mark curriculum progress',
        'POST /api/curriculum/request': 'Submit curriculum request',
        'GET /api/curriculum/requests': 'Get curriculum requests (admin)',
        'POST /api/curriculum/add': 'Add curriculum item (admin)'
      },
      tests: {
        'GET /api/tests': 'Get all tests',
        'GET /api/tests/upcoming': 'Get upcoming tests',
        'GET /api/tests/:testId': 'Get specific test',
        'POST /api/tests/:testId/result': 'Submit test result',
        'POST /api/tests': 'Create test (admin)'
      },
      performance: {
        'GET /api/performance/dashboard': 'Get performance dashboard',
        'GET /api/performance/attendance-report': 'Get attendance report',
        'GET /api/performance/test-analysis': 'Get test analysis',
        'GET /api/performance/all-users': 'Get all users performance (admin)'
      }
    }
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err.stack);
  
  // Handle specific error types
  if (err.name === 'ValidationError') {
    return res.status(400).json({ 
      message: 'Validation Error',
      errors: err.errors 
    });
  }
  
  if (err.name === 'UnauthorizedError') {
    return res.status(401).json({ 
      message: 'Unauthorized' 
    });
  }

  // Default error response
  res.status(err.status || 500).json({ 
    message: err.message || 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.stack : {}
  });
});

// 404 handler for undefined routes
app.use('*', (req, res) => {
  res.status(404).json({ 
    message: 'Route not found',
    availableRoutes: '/api for documentation'
  });
});

// Graceful shutdown handling
process.on('SIGTERM', () => {
  console.log('SIGTERM received. Shutting down gracefully...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received. Shutting down gracefully...');
  process.exit(0);
});

const PORT = process.env.PORT || 5000;

// Initialize database and start server
const startServer = async () => {
  try {
    if (isMock()) {
      console.log('🧪 MOCK_MODE is enabled. Skipping MS SQL connection and initialization.');
    } else {
      // Connect to database
      await connectDB();
      console.log('📊 Database connected successfully');

      // Initialize database tables and data
      await initDatabase();
      console.log('🗃️ Database initialized successfully');
    }

    // Start the server
    app.listen(PORT, () => {
      console.log('🚀 ================================');
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`🚀 Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`🧪 Mock Mode: ${isMock() ? 'ON' : 'OFF'}`);
      console.log(`🚀 API Documentation: http://localhost:${PORT}/api`);
      console.log(`🚀 Health Check: http://localhost:${PORT}/api/health`);
      console.log('🚀 ================================');
      console.log('📊 Progress Tracker API is ready!');
      console.log('👤 Default Login Credentials:');
      console.log('   📧 Admin: username=sunny, password=sd123');
      console.log('   👨‍🎓 Student: username=diana, password=ds123');
      console.log('🚀 ================================');
    });

  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

// Start the application
startServer();