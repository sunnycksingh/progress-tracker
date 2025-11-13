import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { 
  BookOpen, 
  Clock, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  Plus,
  Edit,
  MessageSquare,
  Calendar,
  Target
} from 'lucide-react';
import LoadingSpinner from '../LoadingSpinner';
import toast from 'react-hot-toast';

const Curriculum = () => {
  const { user } = useAuth();
  const [selectedWeek, setSelectedWeek] = useState(1);
  const [curriculumData, setCurriculumData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showRequestForm, setShowRequestForm] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);

  // Dummy curriculum data
  const dummyCurriculum = [
    {
      id: 1,
      weekNumber: 1,
      dayOfWeek: 1,
      dayName: 'Monday',
      subject: 'DSA',
      topic: 'Arrays and Strings',
      startTime: '08:00',
      endTime: '10:00',
      description: 'Introduction to arrays, string manipulation, and basic algorithms',
      progressStatus: 'attended',
      progressNotes: 'Completed all exercises'
    },
    {
      id: 2,
      weekNumber: 1,
      dayOfWeek: 1,
      dayName: 'Monday',
      subject: 'System Design',
      topic: 'Fundamentals',
      startTime: '10:30',
      endTime: '12:00',
      description: 'Basic system design concepts and scalability',
      progressStatus: 'attended',
      progressNotes: 'Good understanding of concepts'
    },
    {
      id: 3,
      weekNumber: 1,
      dayOfWeek: 2,
      dayName: 'Tuesday',
      subject: 'DSA',
      topic: 'Linked Lists',
      startTime: '08:00',
      endTime: '10:00',
      description: 'Singly and doubly linked lists, operations and applications',
      progressStatus: 'skipped',
      progressNotes: 'Missed due to illness'
    },
    {
      id: 4,
      weekNumber: 1,
      dayOfWeek: 2,
      dayName: 'Tuesday',
      subject: 'Web Development',
      topic: 'React Basics',
      startTime: '10:30',
      endTime: '12:00',
      description: 'Component lifecycle, state management, and hooks',
      progressStatus: 'attended',
      progressNotes: 'Built a small project'
    },
    {
      id: 5,
      weekNumber: 1,
      dayOfWeek: 3,
      dayName: 'Wednesday',
      subject: 'DSA',
      topic: 'Stacks and Queues',
      startTime: '08:00',
      endTime: '10:00',
      description: 'Implementation and real-world applications',
      progressStatus: null,
      progressNotes: null
    },
    {
      id: 6,
      weekNumber: 1,
      dayOfWeek: 3,
      dayName: 'Wednesday',
      subject: 'Database',
      topic: 'SQL Fundamentals',
      startTime: '10:30',
      endTime: '12:00',
      description: 'Basic queries, joins, and database design',
      progressStatus: null,
      progressNotes: null
    },
    {
      id: 7,
      weekNumber: 1,
      dayOfWeek: 4,
      dayName: 'Thursday',
      subject: 'DSA',
      topic: 'Trees',
      startTime: '08:00',
      endTime: '10:00',
      description: 'Binary trees, BST, and tree traversals',
      progressStatus: null,
      progressNotes: null
    },
    {
      id: 8,
      weekNumber: 1,
      dayOfWeek: 4,
      dayName: 'Thursday',
      subject: 'System Design',
      topic: 'Load Balancing',
      startTime: '10:30',
      endTime: '12:00',
      description: 'Types of load balancers and their applications',
      progressStatus: null,
      progressNotes: null
    },
    {
      id: 9,
      weekNumber: 1,
      dayOfWeek: 5,
      dayName: 'Friday',
      subject: 'DSA',
      topic: 'Graphs',
      startTime: '08:00',
      endTime: '10:00',
      description: 'Graph representation and basic algorithms',
      progressStatus: null,
      progressNotes: null
    },
    {
      id: 10,
      weekNumber: 1,
      dayOfWeek: 5,
      dayName: 'Friday',
      subject: 'Mock Interview',
      topic: 'Practice Session',
      startTime: '10:30',
      endTime: '12:00',
      description: 'Technical interview practice and feedback',
      progressStatus: null,
      progressNotes: null
    }
  ];

  useEffect(() => {
    // Simulate API call
    setTimeout(() => {
      setCurriculumData(dummyCurriculum.filter(item => item.weekNumber === selectedWeek));
      setIsLoading(false);
    }, 500);
  }, [selectedWeek]);

  const getStatusIcon = (status) => {
    switch (status) {
      case 'attended':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'skipped':
        return <XCircle className="w-5 h-5 text-red-500" />;
      default:
        return <Clock className="w-5 h-5 text-gray-400" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'attended':
        return 'bg-green-100 text-green-800';
      case 'skipped':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const handleMarkProgress = (itemId, status) => {
    setCurriculumData(prev => 
      prev.map(item => 
        item.id === itemId 
          ? { ...item, progressStatus: status, progressNotes: `Marked as ${status}` }
          : item
      )
    );
    toast.success(`Progress marked as ${status}`);
  };

  const groupByDay = (data) => {
    const grouped = {};
    data.forEach(item => {
      if (!grouped[item.dayName]) {
        grouped[item.dayName] = [];
      }
      grouped[item.dayName].push(item);
    });
    return grouped;
  };

  const groupedData = groupByDay(curriculumData);

  if (isLoading) {
    return <LoadingSpinner message="Loading curriculum..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Curriculum Management</h1>
          <p className="text-gray-600 mt-1">Track your weekly study plan and progress</p>
        </div>
        
        <div className="mt-4 sm:mt-0 flex items-center space-x-3">
          <select
            value={selectedWeek}
            onChange={(e) => setSelectedWeek(parseInt(e.target.value))}
            className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                Week {i + 1}
              </option>
            ))}
          </select>
          
          <button
            onClick={() => setShowRequestForm(true)}
            className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            <MessageSquare className="w-4 h-4" />
            <span>Request Change</span>
          </button>

          {user?.role === 'admin' && (
            <button
              onClick={() => setShowAddForm(true)}
              className="flex items-center space-x-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add Topic</span>
            </button>
          )}
        </div>
      </div>

      {/* Week Overview */}
      <div className="bg-gradient-to-r from-purple-500 to-blue-600 rounded-2xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold mb-2">Week {selectedWeek} Overview</h2>
            <p className="text-purple-100">
              {curriculumData.length} topics scheduled this week
            </p>
          </div>
          
          <div className="text-right">
            <div className="text-3xl font-bold">
              {curriculumData.filter(item => item.progressStatus === 'attended').length}
            </div>
            <div className="text-sm text-purple-100">Topics Completed</div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white bg-opacity-20 rounded-lg p-4">
            <div className="flex items-center space-x-2">
              <CheckCircle className="w-5 h-5" />
              <span className="font-medium">Attended</span>
            </div>
            <div className="text-2xl font-bold mt-1">
              {curriculumData.filter(item => item.progressStatus === 'attended').length}
            </div>
          </div>
          
          <div className="bg-white bg-opacity-20 rounded-lg p-4">
            <div className="flex items-center space-x-2">
              <XCircle className="w-5 h-5" />
              <span className="font-medium">Skipped</span>
            </div>
            <div className="text-2xl font-bold mt-1">
              {curriculumData.filter(item => item.progressStatus === 'skipped').length}
            </div>
          </div>
          
          <div className="bg-white bg-opacity-20 rounded-lg p-4">
            <div className="flex items-center space-x-2">
              <Clock className="w-5 h-5" />
              <span className="font-medium">Pending</span>
            </div>
            <div className="text-2xl font-bold mt-1">
              {curriculumData.filter(item => !item.progressStatus).length}
            </div>
          </div>
        </div>
      </div>

      {/* Daily Schedule */}
      <div className="space-y-6">
        {Object.entries(groupedData).map(([day, items]) => (
          <div key={day} className="bg-white rounded-xl shadow-sm border border-gray-200">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900">{day}</h3>
                  <p className="text-gray-500">{items.length} topics scheduled</p>
                </div>
              </div>
            </div>
            
            <div className="p-6">
              <div className="space-y-4">
                {items.map((item) => (
                  <div key={item.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded">
                            {item.subject}
                          </span>
                          <span className="text-sm text-gray-500">
                            {item.startTime} - {item.endTime}
                          </span>
                          {item.progressStatus && (
                            <span className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(item.progressStatus)}`}>
                              {getStatusIcon(item.progressStatus)}
                              <span className="capitalize">{item.progressStatus}</span>
                            </span>
                          )}
                        </div>
                        
                        <h4 className="text-lg font-semibold text-gray-900 mb-2">{item.topic}</h4>
                        <p className="text-gray-600 mb-3">{item.description}</p>
                        
                        {item.progressNotes && (
                          <div className="bg-gray-50 rounded-lg p-3">
                            <p className="text-sm text-gray-700">
                              <span className="font-medium">Notes:</span> {item.progressNotes}
                            </p>
                          </div>
                        )}
                      </div>
                      
                      <div className="ml-4 flex flex-col space-y-2">
                        {!item.progressStatus ? (
                          <>
                            <button
                              onClick={() => handleMarkProgress(item.id, 'attended')}
                              className="bg-green-100 text-green-700 px-3 py-1 rounded text-sm hover:bg-green-200 transition-colors"
                            >
                              Mark Attended
                            </button>
                            <button
                              onClick={() => handleMarkProgress(item.id, 'skipped')}
                              className="bg-red-100 text-red-700 px-3 py-1 rounded text-sm hover:bg-red-200 transition-colors"
                            >
                              Mark Skipped
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => handleMarkProgress(item.id, null)}
                            className="bg-gray-100 text-gray-700 px-3 py-1 rounded text-sm hover:bg-gray-200 transition-colors"
                          >
                            Reset Status
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Request Form Modal */}
      {showRequestForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Request Curriculum Change</h3>
            
            <form className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Request Type
                </label>
                <select className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="add">Add New Topic</option>
                  <option value="modify">Modify Existing Topic</option>
                  <option value="remove">Remove Topic</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Subject
                </label>
                <input
                  type="text"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., DSA, System Design"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Topic
                </label>
                <input
                  type="text"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., Binary Search Trees"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  rows="3"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Explain your request..."
                />
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowRequestForm(false)}
                  className="flex-1 bg-gray-100 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  onClick={(e) => {
                    e.preventDefault();
                    toast.success('Request submitted successfully!');
                    setShowRequestForm(false);
                  }}
                  className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Curriculum;
