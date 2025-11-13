# Progress Tracker Application

A comprehensive learning management system built with React.js frontend and Node.js backend with MS SQL database.

## 🚀 Features

### ✅ Completed Features

#### 🔐 Authentication System
- **Two User Roles**: Admin and Student
- **Secure Login**: JWT-based authentication
- **Demo Credentials**:
  - Admin: `username=admin, password=admin123`
  - Student: `username=student, password=user123`

#### 📊 Dashboard
- **Welcome Interface**: Personalized dashboard with user-specific content
- **Quick Actions**: Easy access to main features
- **Statistics Overview**: Key metrics at a glance
- **Recent Activity**: Latest test results and progress
- **Admin Overview**: Special admin section for management

#### 📅 Attendance Tracking
- **Daily Attendance**: Mark present, late, or absent
- **Check-in/Check-out**: Time tracking functionality
- **Calendar View**: Visual monthly attendance calendar
- **Statistics**: Attendance rate, present days, late days
- **History**: Complete attendance records with filtering
- **Notes**: Add notes for each attendance entry

#### 🎨 Modern UI/UX
- **Responsive Design**: Works on desktop, tablet, and mobile
- **Tailwind CSS**: Modern, clean design system
- **Interactive Components**: Smooth animations and transitions
- **Professional Layout**: Sidebar navigation with breadcrumbs
- **Toast Notifications**: Real-time feedback for user actions

### 🚧 Planned Features (Next Phase)

#### 📚 Curriculum Management
- Weekly study plans with daily schedules
- Topic tracking (attended/skipped)
- Admin curriculum modification rights
- Student curriculum change requests
- Progress tracking per topic

#### 📝 Mock Test System
- Weekly assessments based on curriculum
- Google Calendar-style test scheduling
- Test result management
- Reference links for preparation
- Customizable admin test creation

#### 📈 Performance Analytics
- Complete attendance records analysis
- Test performance trends
- Subject-wise performance breakdown
- Comparative analysis (admin view)
- Downloadable reports

## 🛠️ Technology Stack

### Frontend
- **React 19.2.0** - Modern UI library
- **React Router DOM** - Client-side routing
- **Tailwind CSS** - Utility-first CSS framework
- **Lucide React** - Beautiful icons
- **Axios** - HTTP client
- **React Hot Toast** - Notifications
- **Date-fns** - Date manipulation
- **Recharts** - Charts and analytics (ready for performance features)

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MS SQL Server** - Database
- **JWT** - Authentication
- **Bcrypt** - Password hashing
- **CORS** - Cross-origin resource sharing
- **Helmet** - Security middleware
- **Express Rate Limit** - API rate limiting

## 📋 Prerequisites

- **Node.js** (v16 or higher)
- **MS SQL Server** (Local or remote instance)
- **npm** or **yarn** package manager

## 🚀 Quick Start

### 1. Clone and Setup

```bash
# Navigate to the project directory
cd "Progress Tracker"

# Install backend dependencies
cd Backend
npm install

# Install frontend dependencies
cd ../Frontend/tracker
npm install
```

### 2. Database Configuration

1. **Create MS SQL Database**:
   ```sql
   CREATE DATABASE ProgressTracker;
   ```

2. **Update Backend Environment**:
   ```bash
   # Copy .env file in Backend folder
   cp .env.example .env
   ```

3. **Configure Database Connection** in `Backend/.env`:
   ```env
   PORT=5000
   DB_SERVER=localhost
   DB_DATABASE=ProgressTracker
   DB_USER=your_db_user
   DB_PASSWORD=your_db_password
   JWT_SECRET=your_super_secret_jwt_key_here_make_it_long_and_random_123456789
   NODE_ENV=development
   ```

### 3. Initialize Database

```bash
# From Backend directory
cd Backend
node scripts/initDatabase.js
```

This will:
- Create all necessary tables
- Insert sample curriculum data
- Create default users (admin/student)
- Set up sample test data

### 4. Start the Application

**Terminal 1 - Backend Server**:
```bash
cd Backend
npm run dev
# Server will start on http://localhost:5000
```

**Terminal 2 - Frontend Development Server**:
```bash
cd Frontend/tracker
npm run dev
# Frontend will start on http://localhost:5173
```

### 5. Access the Application

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:5000/api
- **API Documentation**: http://localhost:5000/api

## 👤 Default Login Credentials

### Admin User
- **Username**: `admin`
- **Password**: `admin123`
- **Permissions**: Full access to all features + admin panel

### Student User
- **Username**: `student`
- **Password**: `user123`
- **Permissions**: Standard user features

## 📱 Application Structure

### Frontend Structure
```
Frontend/tracker/src/
├── components/
│   ├── Layout/           # Sidebar, Header, Layout components
│   ├── Dashboard/        # Main dashboard
│   ├── Attendance/       # Attendance tracking
│   ├── Login.jsx         # Authentication
│   ├── ProtectedRoute.jsx # Route protection
│   └── LoadingSpinner.jsx # Loading states
├── contexts/
│   └── AuthContext.jsx   # Authentication state management
├── services/
│   └── api.js           # API service layer
└── App.jsx              # Main application component
```

### Backend Structure
```
Backend/
├── config/
│   └── database.js      # Database connection
├── middleware/
│   └── auth.js          # Authentication middleware
├── routes/
│   ├── auth.js          # Authentication endpoints
│   ├── attendance.js    # Attendance management
│   ├── curriculum.js    # Curriculum management
│   ├── tests.js         # Test management
│   └── performance.js   # Analytics endpoints
├── scripts/
│   └── initDatabase.js  # Database initialization
└── server.js            # Main server file
```

## 🔌 API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile
- `GET /api/auth/verify` - Verify JWT token
- `POST /api/auth/logout` - User logout

### Attendance
- `POST /api/attendance/mark` - Mark attendance
- `GET /api/attendance/my-attendance` - Get user attendance
- `GET /api/attendance/today` - Get today's attendance
- `POST /api/attendance/checkout` - Mark checkout time

### Curriculum (Ready for implementation)
- `GET /api/curriculum/week/:weekNumber` - Get curriculum for week
- `POST /api/curriculum/progress` - Mark curriculum progress
- `POST /api/curriculum/request` - Submit curriculum request
- `GET /api/curriculum/requests` - Get curriculum requests (admin)

### Tests (Ready for implementation)
- `GET /api/tests` - Get all tests
- `GET /api/tests/upcoming` - Get upcoming tests
- `POST /api/tests/:testId/result` - Submit test result
- `POST /api/tests` - Create test (admin)

### Performance (Ready for implementation)
- `GET /api/performance/dashboard` - Get performance dashboard
- `GET /api/performance/attendance-report` - Get attendance report
- `GET /api/performance/test-analysis` - Get test analysis

## 🔒 Security Features

- **JWT Authentication** with secure token handling
- **Password Hashing** using bcrypt
- **Rate Limiting** to prevent API abuse
- **CORS Configuration** for secure cross-origin requests
- **Helmet.js** for security headers
- **Input Validation** using express-validator
- **SQL Injection Protection** through parameterized queries

## 📊 Database Schema

### Users Table
- User authentication and role management
- Admin and student role differentiation

### Attendance Table
- Daily attendance tracking
- Check-in/check-out times
- Status tracking (present, late, absent)
- Notes for each entry

### Curriculum Table (Ready)
- Weekly study plans
- Daily schedules with timings
- Subject and topic organization

### Tests Table (Ready)
- Test scheduling and management
- Reference links and descriptions
- Duration and marks configuration

### Performance Tracking (Ready)
- Test results storage
- Curriculum progress tracking
- Statistical analysis data

## 🎯 Current Status

### ✅ Fully Implemented
1. **Backend Infrastructure** - Complete API with MS SQL integration
2. **Authentication System** - JWT-based secure login
3. **Dashboard** - Comprehensive overview with statistics
4. **Attendance Tracking** - Full-featured attendance management
5. **Responsive UI** - Modern, mobile-friendly design
6. **Database Schema** - Complete with sample data

### 🚧 Ready for Next Phase
1. **Curriculum Management** - Backend ready, frontend to be built
2. **Mock Test System** - Backend ready, frontend to be built
3. **Performance Analytics** - Backend ready, frontend to be built
4. **Admin Panel** - Backend ready, frontend to be built

## 🚀 Next Steps

The application foundation is solid and ready for the next phase of development. The backend APIs are fully implemented and tested. The next development cycle should focus on:

1. **Curriculum Management Frontend** - Build React components for curriculum features
2. **Mock Test System Frontend** - Implement test scheduling and result management UI
3. **Performance Analytics Frontend** - Create charts and reports using Recharts
4. **Admin Panel Frontend** - Build comprehensive admin management interface

## 🤝 Contributing

This is a learning management system designed for personal progress tracking. The codebase follows modern best practices and is well-documented for easy extension and maintenance.

## 📄 License

MIT License - Feel free to use this project for learning and development purposes.

---

**Built with ❤️ using React, Node.js, and MS SQL Server**
