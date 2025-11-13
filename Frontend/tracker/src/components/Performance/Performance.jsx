import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { 
  BarChart3, 
  TrendingUp, 
  Calendar,
  Award,
  Target,
  Clock,
  CheckCircle,
  AlertCircle,
  Download,
  Filter
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';
import LoadingSpinner from '../LoadingSpinner';
import toast from 'react-hot-toast';

const Performance = () => {
  const { user } = useAuth();
  const [performanceData, setPerformanceData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState('month');

  // Helper function to get week number
  const getWeekNumber = (date) => {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(),0,1));
    return Math.ceil((((d - yearStart) / 86400000) + 1)/7);
  };

  // Dummy performance data
  const dummyPerformanceData = {
    attendance: {
      totalDays: 20,
      presentDays: 18,
      absentDays: 1,
      lateDays: 1,
      attendancePercentage: 95
    },
    tests: {
      totalTests: 5,
      averageScore: 82.5,
      bestScore: 95,
      worstScore: 65
    },
    curriculum: {
      totalTopics: 25,
      attendedTopics: 22,
      skippedTopics: 3,
      completionPercentage: 88
    },
    weeklyTrend: [
      { week: 'Week 1', attendance: 100, testScore: 85 },
      { week: 'Week 2', attendance: 90, testScore: 78 },
      { week: 'Week 3', attendance: 95, testScore: 88 },
      { week: 'Week 4', attendance: 100, testScore: 82 }
    ],
    subjectPerformance: [
      { subject: 'DSA', averageScore: 85, testCount: 3 },
      { subject: 'System Design', averageScore: 78, testCount: 2 },
      { subject: 'Web Development', averageScore: 92, testCount: 2 },
      { subject: 'Database', averageScore: 80, testCount: 1 }
    ],
    monthlyAttendance: [
      { month: 'Jan', present: 22, absent: 1, late: 0 },
      { month: 'Feb', present: 20, absent: 2, late: 1 },
      { month: 'Mar', present: 18, absent: 1, late: 1 },
      { month: 'Apr', present: 21, absent: 0, late: 2 }
    ],
    recentTests: [
      { title: 'React Assessment', score: 85, totalMarks: 100, percentage: 85, completedAt: '2024-01-15' },
      { title: 'DSA Quiz', score: 78, totalMarks: 100, percentage: 78, completedAt: '2024-01-10' },
      { title: 'System Design', score: 88, totalMarks: 100, percentage: 88, completedAt: '2024-01-05' }
    ]
  };

  useEffect(() => {
    // Simulate API call
    setTimeout(() => {
      setPerformanceData(dummyPerformanceData);
      setIsLoading(false);
    }, 500);
  }, [selectedPeriod]);

  const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];

  const pieData = [
    { name: 'Present', value: performanceData?.attendance.presentDays || 0, color: '#10B981' },
    { name: 'Late', value: performanceData?.attendance.lateDays || 0, color: '#F59E0B' },
    { name: 'Absent', value: performanceData?.attendance.absentDays || 0, color: '#EF4444' }
  ];

  if (isLoading) {
    return <LoadingSpinner message="Loading performance data..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Performance Analytics</h1>
          <p className="text-gray-600 mt-1">Track your progress and identify areas for improvement</p>
        </div>
        
        <div className="mt-4 sm:mt-0 flex items-center space-x-3">
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="quarter">This Quarter</option>
            <option value="year">This Year</option>
          </select>
          
          <button className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors">
            <Download className="w-4 h-4" />
            <span>Export Report</span>
          </button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Attendance Rate</p>
              <p className="text-3xl font-bold text-green-600">{performanceData.attendance.attendancePercentage}%</p>
              <div className="flex items-center mt-2">
                <TrendingUp className="w-4 h-4 text-green-500 mr-1" />
                <span className="text-sm text-green-600">+5% from last month</span>
              </div>
            </div>
            <div className="bg-green-100 p-3 rounded-lg">
              <Calendar className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Average Test Score</p>
              <p className="text-3xl font-bold text-blue-600">{performanceData.tests.averageScore}%</p>
              <div className="flex items-center mt-2">
                <TrendingUp className="w-4 h-4 text-blue-500 mr-1" />
                <span className="text-sm text-blue-600">+3.2% from last month</span>
              </div>
            </div>
            <div className="bg-blue-100 p-3 rounded-lg">
              <Award className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Curriculum Progress</p>
              <p className="text-3xl font-bold text-purple-600">{performanceData.curriculum.completionPercentage}%</p>
              <div className="flex items-center mt-2">
                <TrendingUp className="w-4 h-4 text-purple-500 mr-1" />
                <span className="text-sm text-purple-600">+12% from last month</span>
              </div>
            </div>
            <div className="bg-purple-100 p-3 rounded-lg">
              <Target className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Tests Completed</p>
              <p className="text-3xl font-bold text-orange-600">{performanceData.tests.totalTests}</p>
              <div className="flex items-center mt-2">
                <CheckCircle className="w-4 h-4 text-orange-500 mr-1" />
                <span className="text-sm text-orange-600">2 this week</span>
              </div>
            </div>
            <div className="bg-orange-100 p-3 rounded-lg">
              <BarChart3 className="w-6 h-6 text-orange-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weekly Trend Chart */}
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900">Weekly Performance Trend</h3>
            <div className="flex items-center space-x-4 text-sm">
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                <span className="text-gray-600">Attendance</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                <span className="text-gray-600">Test Score</span>
              </div>
            </div>
          </div>
          
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={performanceData.weeklyTrend}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="week" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="attendance" stroke="#3B82F6" strokeWidth={2} />
              <Line type="monotone" dataKey="testScore" stroke="#10B981" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Attendance Distribution */}
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-6">Attendance Distribution</h3>
          
          <div className="flex items-center justify-center">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          
          <div className="flex justify-center space-x-6 mt-4">
            {pieData.map((entry, index) => (
              <div key={index} className="text-center">
                <div className="flex items-center space-x-2 mb-1">
                  <div className={`w-3 h-3 rounded-full`} style={{ backgroundColor: entry.color }}></div>
                  <span className="text-sm font-medium text-gray-700">{entry.name}</span>
                </div>
                <div className="text-lg font-bold text-gray-900">{entry.value}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Subject Performance & Monthly Attendance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Subject Performance */}
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-6">Subject-wise Performance</h3>
          
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={performanceData.subjectPerformance}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="subject" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="averageScore" fill="#3B82F6" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Monthly Attendance */}
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-6">Monthly Attendance Trend</h3>
          
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={performanceData.monthlyAttendance}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="present" fill="#10B981" />
              <Bar dataKey="late" fill="#F59E0B" />
              <Bar dataKey="absent" fill="#EF4444" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Performance & Goals */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Test Results */}
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900">Recent Test Results</h3>
            <button className="text-blue-600 hover:text-blue-700 text-sm font-medium">
              View All
            </button>
          </div>
          
          <div className="space-y-4">
            {performanceData.recentTests.map((test, index) => (
              <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Award className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900">{test.title}</h4>
                    <p className="text-sm text-gray-500">{test.completedAt}</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold text-gray-900">{test.percentage}%</div>
                  <div className="text-sm text-gray-500">{test.score}/{test.totalMarks}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Performance Goals */}
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-6">Performance Goals</h3>
          
          <div className="space-y-6">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700">Attendance Target</span>
                <span className="text-sm text-gray-500">95% / 95%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-green-500 h-2 rounded-full" style={{ width: '100%' }}></div>
              </div>
              <p className="text-xs text-green-600 mt-1">✓ Goal achieved!</p>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700">Average Test Score</span>
                <span className="text-sm text-gray-500">82.5% / 85%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-blue-500 h-2 rounded-full" style={{ width: '97%' }}></div>
              </div>
              <p className="text-xs text-blue-600 mt-1">2.5% more to reach goal</p>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700">Curriculum Completion</span>
                <span className="text-sm text-gray-500">88% / 90%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-purple-500 h-2 rounded-full" style={{ width: '98%' }}></div>
              </div>
              <p className="text-xs text-purple-600 mt-1">2% more to reach goal</p>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700">Weekly Tests</span>
                <span className="text-sm text-gray-500">2 / 2</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-green-500 h-2 rounded-full" style={{ width: '100%' }}></div>
              </div>
              <p className="text-xs text-green-600 mt-1">✓ Goal achieved!</p>
            </div>
          </div>
        </div>
      </div>

      {/* Insights & Recommendations */}
      <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-6 border border-blue-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">📊 Performance Insights</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="font-medium text-gray-900 mb-3">🎯 Strengths</h4>
            <ul className="space-y-2 text-sm text-gray-700">
              <li className="flex items-center space-x-2">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <span>Excellent attendance rate (95%)</span>
              </li>
              <li className="flex items-center space-x-2">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <span>Strong performance in Web Development (92%)</span>
              </li>
              <li className="flex items-center space-x-2">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <span>Consistent improvement trend</span>
              </li>
            </ul>
          </div>
          
          <div>
            <h4 className="font-medium text-gray-900 mb-3">🚀 Recommendations</h4>
            <ul className="space-y-2 text-sm text-gray-700">
              <li className="flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 text-yellow-500" />
                <span>Focus more on System Design concepts</span>
              </li>
              <li className="flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 text-yellow-500" />
                <span>Complete remaining 3 curriculum topics</span>
              </li>
              <li className="flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 text-yellow-500" />
                <span>Aim for 85%+ average test score</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Performance;
