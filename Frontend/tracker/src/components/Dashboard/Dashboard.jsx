import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { performanceAPI, attendanceAPI, testsAPI } from '../../services/api';
import {
  Calendar,
  BookOpen,
  FileText,
  BarChart3,
  CheckCircle,
  Clock,
  TrendingUp,
  Award,
  Target,
  Users
} from 'lucide-react';
import LoadingSpinner from '../LoadingSpinner';
import toast from 'react-hot-toast';

const Dashboard = () => {
  const { user } = useAuth();
  const [dashboardData, setDashboardData] = useState(null);
  const [todayAttendance, setTodayAttendance] = useState(null);
  const [upcomingTests, setUpcomingTests] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setIsLoading(true);
      const [performanceRes, attendanceRes, testsRes] = await Promise.all([
        performanceAPI.getDashboard(),
        attendanceAPI.getTodayAttendance(),
        testsAPI.getUpcomingTests()
      ]);

      setDashboardData(performanceRes.data.performance);
      setTodayAttendance(attendanceRes.data.attendance);
      setUpcomingTests(testsRes.data.tests.slice(0, 3)); // Show only 3 upcoming tests
    } catch (error) {
      console.error('Dashboard data fetch error:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return <LoadingSpinner message="Loading dashboard..." />;
  }

  const quickActions = [
    {
      name: 'Mark Attendance',
      href: '/attendance',
      icon: Calendar,
      color: 'bg-green-500',
      description: 'Mark today\'s attendance',
      disabled: todayAttendance?.hasMarkedToday
    },
    {
      name: 'View Curriculum',
      href: '/curriculum',
      icon: BookOpen,
      color: 'bg-blue-500',
      description: 'Check study schedule'
    },
    {
      name: 'Take Test',
      href: '/tests',
      icon: FileText,
      color: 'bg-purple-500',
      description: 'View available tests'
    },
    {
      name: 'View Performance',
      href: '/performance',
      icon: BarChart3,
      color: 'bg-orange-500',
      description: 'Check your progress'
    }
  ];

  const stats = [
    {
      name: 'Attendance Rate',
      value: `${dashboardData?.attendance?.attendancePercentage || 0}%`,
      icon: Calendar,
      color: 'text-green-600',
      bgColor: 'bg-green-100',
      change: '+2.5%',
      changeType: 'positive'
    },
    {
      name: 'Average Test Score',
      value: `${dashboardData?.tests?.averageScore || 0}%`,
      icon: Award,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
      change: '+5.2%',
      changeType: 'positive'
    },
    {
      name: 'Curriculum Progress',
      value: `${dashboardData?.curriculum?.completionPercentage || 0}%`,
      icon: Target,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100',
      change: '+12.3%',
      changeType: 'positive'
    },
    {
      name: 'Tests Completed',
      value: dashboardData?.tests?.totalTests || 0,
      icon: CheckCircle,
      color: 'text-orange-600',
      bgColor: 'bg-orange-100',
      change: '+1',
      changeType: 'positive'
    }
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">
              Welcome back, {user?.username?.charAt(0).toUpperCase() + user?.username?.slice(1)}! 👋
            </h1>
            <p className="text-blue-100 text-lg">
              {user?.role === 'admin' 
                ? 'Manage your learning platform and track student progress' 
                : 'Continue your learning journey and track your progress'
              }
            </p>
          </div>
          <div className="hidden md:block">
            <div className="w-24 h-24 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
              <BookOpen className="w-12 h-12 text-white" />
            </div>
          </div>
        </div>

        {/* Today's Status */}
        <div className="mt-6 flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <Calendar className="w-5 h-5" />
            <span>Today: {new Date().toLocaleDateString('en-US', { 
              weekday: 'long', 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            })}</span>
          </div>
          {todayAttendance?.hasMarkedToday && (
            <div className="flex items-center space-x-2 bg-green-500 bg-opacity-20 px-3 py-1 rounded-full">
              <CheckCircle className="w-4 h-4" />
              <span className="text-sm">Attendance Marked</span>
            </div>
          )}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => (
          <div key={stat.name} className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">{stat.name}</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{stat.value}</p>
              </div>
              <div className={`${stat.bgColor} p-3 rounded-lg`}>
                <stat.icon className={`w-6 h-6 ${stat.color}`} />
              </div>
            </div>
            <div className="mt-4 flex items-center">
              <TrendingUp className={`w-4 h-4 ${stat.changeType === 'positive' ? 'text-green-500' : 'text-red-500'} mr-1`} />
              <span className={`text-sm font-medium ${stat.changeType === 'positive' ? 'text-green-600' : 'text-red-600'}`}>
                {stat.change}
              </span>
              <span className="text-sm text-gray-500 ml-1">from last week</span>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickActions.map((action) => (
            <Link
              key={action.name}
              to={action.href}
              className={`group p-4 rounded-lg border-2 border-dashed border-gray-300 hover:border-gray-400 transition-all duration-200 ${
                action.disabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-50'
              }`}
              onClick={(e) => action.disabled && e.preventDefault()}
            >
              <div className="flex flex-col items-center text-center space-y-2">
                <div className={`${action.color} p-3 rounded-lg group-hover:scale-110 transition-transform`}>
                  <action.icon className="w-6 h-6 text-white" />
                </div>
                <h3 className="font-medium text-gray-900">{action.name}</h3>
                <p className="text-sm text-gray-500">{action.description}</p>
                {action.disabled && (
                  <span className="text-xs text-green-600 font-medium">✓ Completed</span>
                )}
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Tests */}
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900">Upcoming Tests</h2>
            <Link 
              to="/tests" 
              className="text-blue-600 hover:text-blue-700 text-sm font-medium"
            >
              View All
            </Link>
          </div>
          
          {upcomingTests.length > 0 ? (
            <div className="space-y-3">
              {upcomingTests.map((test) => (
                <div key={test.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                      <FileText className="w-5 h-5 text-purple-600" />
                    </div>
                    <div>
                      <h3 className="font-medium text-gray-900">{test.title}</h3>
                      <p className="text-sm text-gray-500">
                        Week {test.weekNumber} • {new Date(test.scheduledDate).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium text-gray-900">{test.duration} min</div>
                    <div className="text-xs text-gray-500">{test.totalMarks} marks</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No upcoming tests</p>
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Recent Activity</h2>
          
          <div className="space-y-4">
            {dashboardData?.recentTests?.length > 0 ? (
              dashboardData.recentTests.map((test, index) => (
                <div key={index} className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Award className="w-5 h-5 text-blue-600" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-medium text-gray-900">{test.title}</h3>
                    <p className="text-sm text-gray-500">
                      Score: {test.score}/{test.totalMarks} ({test.percentage}%)
                    </p>
                  </div>
                  <div className="text-xs text-gray-400">
                    {new Date(test.completedAt).toLocaleDateString()}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8">
                <Clock className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">No recent activity</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Admin Section */}
      {user?.role === 'admin' && (
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900">Admin Overview</h2>
            <Link 
              to="/admin" 
              className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors"
            >
              Admin Panel
            </Link>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 bg-purple-50 rounded-lg">
              <Users className="w-8 h-8 text-purple-600 mx-auto mb-2" />
              <div className="text-2xl font-bold text-gray-900">2</div>
              <div className="text-sm text-gray-600">Total Users</div>
            </div>
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <BookOpen className="w-8 h-8 text-blue-600 mx-auto mb-2" />
              <div className="text-2xl font-bold text-gray-900">
                {dashboardData?.curriculum?.totalTopics || 0}
              </div>
              <div className="text-sm text-gray-600">Curriculum Items</div>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <FileText className="w-8 h-8 text-green-600 mx-auto mb-2" />
              <div className="text-2xl font-bold text-gray-900">
                {dashboardData?.tests?.totalTests || 0}
              </div>
              <div className="text-sm text-gray-600">Active Tests</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
