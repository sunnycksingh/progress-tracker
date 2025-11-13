import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { 
  FileText, 
  Clock, 
  Calendar,
  Award,
  CheckCircle,
  AlertCircle,
  ExternalLink,
  Plus,
  Edit,
  Trash2,
  Target
} from 'lucide-react';
import LoadingSpinner from '../LoadingSpinner';
import toast from 'react-hot-toast';
import { format, addDays, isAfter, isBefore } from 'date-fns';

const Tests = () => {
  const { user } = useAuth();
  const [tests, setTests] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedTab, setSelectedTab] = useState('upcoming');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showResultForm, setShowResultForm] = useState(false);
  const [selectedTest, setSelectedTest] = useState(null);

  // Dummy test data
  const dummyTests = [
    {
      id: 1,
      title: 'Week 1 DSA Assessment',
      description: 'Comprehensive test covering arrays, strings, and linked lists',
      weekNumber: 1,
      scheduledDate: format(addDays(new Date(), 2), 'yyyy-MM-dd'),
      duration: 60,
      totalMarks: 100,
      referenceLinks: 'https://leetcode.com/tag/array/, https://leetcode.com/tag/string/',
      isActive: 1,
      isCompleted: 0,
      score: null,
      percentage: null,
      completedAt: null
    },
    {
      id: 2,
      title: 'System Design Fundamentals',
      description: 'Basic system design concepts and scalability principles',
      weekNumber: 1,
      scheduledDate: format(addDays(new Date(), 5), 'yyyy-MM-dd'),
      duration: 90,
      totalMarks: 100,
      referenceLinks: 'https://github.com/donnemartin/system-design-primer',
      isActive: 1,
      isCompleted: 0,
      score: null,
      percentage: null,
      completedAt: null
    },
    {
      id: 3,
      title: 'React & JavaScript Quiz',
      description: 'Test your knowledge of React hooks, state management, and ES6+',
      weekNumber: 2,
      scheduledDate: format(addDays(new Date(), 9), 'yyyy-MM-dd'),
      duration: 45,
      totalMarks: 50,
      referenceLinks: 'https://reactjs.org/docs/, https://developer.mozilla.org/en-US/docs/Web/JavaScript',
      isActive: 1,
      isCompleted: 0,
      score: null,
      percentage: null,
      completedAt: null
    },
    {
      id: 4,
      title: 'Database Design & SQL',
      description: 'Database normalization, joins, and query optimization',
      weekNumber: 2,
      scheduledDate: format(addDays(new Date(), -3), 'yyyy-MM-dd'),
      duration: 75,
      totalMarks: 100,
      referenceLinks: 'https://www.w3schools.com/sql/, https://sqlbolt.com/',
      isActive: 1,
      isCompleted: 1,
      score: 85,
      percentage: 85,
      completedAt: format(addDays(new Date(), -2), 'yyyy-MM-dd\'T\'HH:mm:ss')
    },
    {
      id: 5,
      title: 'Algorithms & Complexity',
      description: 'Time and space complexity analysis, sorting algorithms',
      weekNumber: 3,
      scheduledDate: format(addDays(new Date(), -10), 'yyyy-MM-dd'),
      duration: 120,
      totalMarks: 150,
      referenceLinks: 'https://www.geeksforgeeks.org/fundamentals-of-algorithms/',
      isActive: 1,
      isCompleted: 1,
      score: 128,
      percentage: 85.33,
      completedAt: format(addDays(new Date(), -9), 'yyyy-MM-dd\'T\'HH:mm:ss')
    }
  ];

  useEffect(() => {
    // Simulate API call
    setTimeout(() => {
      setTests(dummyTests);
      setIsLoading(false);
    }, 500);
  }, []);

  const getFilteredTests = () => {
    const now = new Date();
    switch (selectedTab) {
      case 'upcoming':
        return tests.filter(test => 
          isAfter(new Date(test.scheduledDate), now) && !test.isCompleted
        );
      case 'completed':
        return tests.filter(test => test.isCompleted);
      case 'all':
        return tests;
      default:
        return tests;
    }
  };

  const handleSubmitResult = (testId, score) => {
    const test = tests.find(t => t.id === testId);
    const percentage = ((score / test.totalMarks) * 100).toFixed(2);
    
    setTests(prev => prev.map(t => 
      t.id === testId 
        ? { 
            ...t, 
            isCompleted: 1, 
            score, 
            percentage: parseFloat(percentage),
            completedAt: new Date().toISOString()
          }
        : t
    ));
    
    toast.success(`Test result submitted! Score: ${score}/${test.totalMarks} (${percentage}%)`);
    setShowResultForm(false);
    setSelectedTest(null);
  };

  const getScoreColor = (percentage) => {
    if (percentage >= 90) return 'text-green-600';
    if (percentage >= 75) return 'text-blue-600';
    if (percentage >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreBadge = (percentage) => {
    if (percentage >= 90) return 'bg-green-100 text-green-800';
    if (percentage >= 75) return 'bg-blue-100 text-blue-800';
    if (percentage >= 60) return 'bg-yellow-100 text-yellow-800';
    return 'bg-red-100 text-red-800';
  };

  if (isLoading) {
    return <LoadingSpinner message="Loading tests..." />;
  }

  const filteredTests = getFilteredTests();
  const upcomingCount = tests.filter(t => isAfter(new Date(t.scheduledDate), new Date()) && !t.isCompleted).length;
  const completedCount = tests.filter(t => t.isCompleted).length;
  const averageScore = completedCount > 0 
    ? (tests.filter(t => t.isCompleted).reduce((sum, t) => sum + t.percentage, 0) / completedCount).toFixed(1)
    : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Mock Tests</h1>
          <p className="text-gray-600 mt-1">Schedule and track your assessment progress</p>
        </div>
        
        {user?.role === 'admin' && (
          <div className="mt-4 sm:mt-0">
            <button
              onClick={() => setShowCreateForm(true)}
              className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Create Test</span>
            </button>
          </div>
        )}
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Upcoming Tests</p>
              <p className="text-3xl font-bold text-blue-600">{upcomingCount}</p>
            </div>
            <div className="bg-blue-100 p-3 rounded-lg">
              <Calendar className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Completed</p>
              <p className="text-3xl font-bold text-green-600">{completedCount}</p>
            </div>
            <div className="bg-green-100 p-3 rounded-lg">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Average Score</p>
              <p className={`text-3xl font-bold ${getScoreColor(averageScore)}`}>{averageScore}%</p>
            </div>
            <div className="bg-purple-100 p-3 rounded-lg">
              <Award className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Tests</p>
              <p className="text-3xl font-bold text-gray-900">{tests.length}</p>
            </div>
            <div className="bg-gray-100 p-3 rounded-lg">
              <FileText className="w-6 h-6 text-gray-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Calendar Style Overview */}
      <div className="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-2xl p-6 text-white">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold mb-2">Test Calendar</h2>
            <p className="text-indigo-100">
              Stay on track with your assessment schedule
            </p>
          </div>
          <div className="text-right">
            <div className="text-3xl font-bold">{upcomingCount}</div>
            <div className="text-sm text-indigo-100">Tests This Week</div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {tests
            .filter(test => isAfter(new Date(test.scheduledDate), new Date()))
            .slice(0, 3)
            .map(test => (
              <div key={test.id} className="bg-white bg-opacity-20 rounded-lg p-4">
                <div className="flex items-center space-x-2 mb-2">
                  <FileText className="w-4 h-4" />
                  <span className="font-medium text-sm">{test.title}</span>
                </div>
                <div className="text-sm text-indigo-100">
                  {format(new Date(test.scheduledDate), 'MMM dd, yyyy')}
                </div>
                <div className="text-xs text-indigo-200 mt-1">
                  {test.duration} minutes • {test.totalMarks} marks
                </div>
              </div>
            ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            {[
              { key: 'upcoming', label: 'Upcoming', count: upcomingCount },
              { key: 'completed', label: 'Completed', count: completedCount },
              { key: 'all', label: 'All Tests', count: tests.length }
            ].map(tab => (
              <button
                key={tab.key}
                onClick={() => setSelectedTab(tab.key)}
                className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  selectedTab === tab.key
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </nav>
        </div>

        {/* Test List */}
        <div className="p-6">
          {filteredTests.length > 0 ? (
            <div className="space-y-4">
              {filteredTests.map(test => (
                <div key={test.id} className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-3">
                        <h3 className="text-xl font-semibold text-gray-900">{test.title}</h3>
                        <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded">
                          Week {test.weekNumber}
                        </span>
                        {test.isCompleted && (
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${getScoreBadge(test.percentage)}`}>
                            {test.percentage}% Score
                          </span>
                        )}
                      </div>
                      
                      <p className="text-gray-600 mb-4">{test.description}</p>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                        <div className="flex items-center space-x-2 text-sm text-gray-500">
                          <Calendar className="w-4 h-4" />
                          <span>{format(new Date(test.scheduledDate), 'MMM dd, yyyy')}</span>
                        </div>
                        <div className="flex items-center space-x-2 text-sm text-gray-500">
                          <Clock className="w-4 h-4" />
                          <span>{test.duration} minutes</span>
                        </div>
                        <div className="flex items-center space-x-2 text-sm text-gray-500">
                          <Target className="w-4 h-4" />
                          <span>{test.totalMarks} marks</span>
                        </div>
                      </div>

                      {test.referenceLinks && (
                        <div className="mb-4">
                          <p className="text-sm font-medium text-gray-700 mb-2">Reference Links:</p>
                          <div className="flex flex-wrap gap-2">
                            {test.referenceLinks.split(', ').map((link, index) => (
                              <a
                                key={index}
                                href={link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center space-x-1 text-blue-600 hover:text-blue-800 text-sm"
                              >
                                <ExternalLink className="w-3 h-3" />
                                <span>Reference {index + 1}</span>
                              </a>
                            ))}
                          </div>
                        </div>
                      )}

                      {test.isCompleted && (
                        <div className="bg-gray-50 rounded-lg p-4">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-sm font-medium text-gray-700">Test Result</p>
                              <p className="text-lg font-bold text-gray-900">
                                {test.score}/{test.totalMarks} ({test.percentage}%)
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-sm text-gray-500">Completed on</p>
                              <p className="text-sm font-medium text-gray-700">
                                {format(new Date(test.completedAt), 'MMM dd, yyyy')}
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                    
                    <div className="ml-6 flex flex-col space-y-2">
                      {!test.isCompleted && (
                        <button
                          onClick={() => {
                            setSelectedTest(test);
                            setShowResultForm(true);
                          }}
                          className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors text-sm"
                        >
                          Submit Result
                        </button>
                      )}
                      
                      {user?.role === 'admin' && (
                        <>
                          <button className="bg-blue-100 text-blue-700 px-4 py-2 rounded-lg hover:bg-blue-200 transition-colors text-sm">
                            <Edit className="w-4 h-4 inline mr-1" />
                            Edit
                          </button>
                          <button className="bg-red-100 text-red-700 px-4 py-2 rounded-lg hover:bg-red-200 transition-colors text-sm">
                            <Trash2 className="w-4 h-4 inline mr-1" />
                            Delete
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No tests found</h3>
              <p className="text-gray-500">
                {selectedTab === 'upcoming' && 'No upcoming tests scheduled.'}
                {selectedTab === 'completed' && 'No completed tests yet.'}
                {selectedTab === 'all' && 'No tests available.'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Submit Result Modal */}
      {showResultForm && selectedTest && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Submit Test Result</h3>
            <p className="text-gray-600 mb-4">{selectedTest.title}</p>
            
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.target);
                const score = parseInt(formData.get('score'));
                if (score >= 0 && score <= selectedTest.totalMarks) {
                  handleSubmitResult(selectedTest.id, score);
                } else {
                  toast.error(`Score must be between 0 and ${selectedTest.totalMarks}`);
                }
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Score (out of {selectedTest.totalMarks})
                </label>
                <input
                  type="number"
                  name="score"
                  min="0"
                  max={selectedTest.totalMarks}
                  required
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder={`Enter score (0-${selectedTest.totalMarks})`}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Feedback (Optional)
                </label>
                <textarea
                  name="feedback"
                  rows="3"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Any additional notes about the test..."
                />
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowResultForm(false);
                    setSelectedTest(null);
                  }}
                  className="flex-1 bg-gray-100 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Submit Result
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Tests;
