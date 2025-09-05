import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';
import { 
  Users, 
  BookOpen, 
  Building, 
  Calendar,
  Plus,
  Settings,
  BarChart3,
  CheckCircle
} from 'lucide-react';
import api from '../utils/api';
import './AdminDashboard.css';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    departments: 0,
    subjects: 0,
    faculty: 0,
    rooms: 0,
    timetables: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  useEffect(() => {
    const handleBeforeUnload = (e) => {
      // Only warn if navigation is not a refresh
      if (performance.navigation.type !== 1) { // 1 = reload
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, []);

  const fetchStats = async () => {
    try {
      setLoading(true);
      console.log('🔍 Fetching admin statistics...');
      
      const [deptRes, subjRes, facultyRes, roomsRes, timetableRes] = await Promise.all([
        api.get('/admin/departments'),
        api.get('/admin/subjects'),
        api.get('/admin/faculty'),
        api.get('/admin/rooms'),
        api.get('/admin/timetables')
      ]);

      console.log('✅ Statistics fetched successfully');
      console.log('Departments:', deptRes.data.length);
      console.log('Subjects:', subjRes.data.length);
      console.log('Faculty:', facultyRes.data.length);
      console.log('Rooms:', roomsRes.data.length);
      console.log('Timetables:', timetableRes.data.length);

      setStats({
        departments: deptRes.data.length,
        subjects: subjRes.data.length,
        faculty: facultyRes.data.length,
        rooms: roomsRes.data.length,
        timetables: timetableRes.data.length
      });
    } catch (error) {
      console.error('❌ Failed to fetch statistics:', error);
      console.error('Error response:', error.response?.data);
      console.error('Status:', error.response?.status);
      
      if (error.response?.status === 401) {
        toast.error('Authentication failed. Please login again.');
      } else if (error.response?.status === 403) {
        toast.error('Access denied. Admin privileges required.');
      } else {
        toast.error(error.response?.data?.message || 'Failed to fetch statistics');
      }
    } finally {
      setLoading(false);
    }
  };



  const addSampleData = async () => {
    try {
      setIsAddingSampleData(true);
      console.log('📤 Adding sample data...');
      await api.post('/setup-sample-data');
      console.log('✅ Sample data added successfully');
      toast.success('Sample data added successfully!');
      fetchStats(); // Refresh stats
    } catch (error) {
      console.error('❌ Failed to add sample data:', error);
      console.error('Error response:', error.response?.data);
      console.error('Status:', error.response?.status);
      toast.error(error.response?.data?.message || 'Failed to add sample data');
    } finally {
      setIsAddingSampleData(false);
    }
  };



  const [isAddingSampleData, setIsAddingSampleData] = useState(false);

  const adminFeatures = [
    {
      title: "Department Management",
      description: "Add, edit, and manage departments",
      icon: <Building className="w-8 h-8" />,
      color: "from-blue-500 to-blue-600",
      count: stats.departments,
      type: "departments"
    },
    {
      title: "Subject Management",
      description: "Manage subjects and curriculum",
      icon: <BookOpen className="w-8 h-8" />,
      color: "from-green-500 to-green-600",
      count: stats.subjects,
      type: "subjects"
    },
    {
      title: "Faculty Management",
      description: "Add and manage faculty members",
      icon: <Users className="w-8 h-8" />,
      color: "from-purple-500 to-purple-600",
      count: stats.faculty,
      type: "faculty"
    },
    {
      title: "Room Management",
      description: "Manage classrooms and labs",
      icon: <Settings className="w-8 h-8" />,
      color: "from-orange-500 to-orange-600",
      count: stats.rooms,
      type: "rooms"
    },
    {
      title: "Timetable Generation",
      description: "Generate and manage timetables",
      icon: <Calendar className="w-8 h-8" />,
      color: "from-pink-500 to-pink-600",
      count: stats.timetables,
      type: "timetables"
    },
    {
      title: "Analytics & Reports",
      description: "View system analytics and reports",
      icon: <BarChart3 className="w-8 h-8" />,
      color: "from-indigo-500 to-indigo-600",
      count: 0,
      type: "analytics"
    }
  ];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="loading"></div>
      </div>
    );
  }

  return (
    <div className="admin-dashboard">
      <div className="admin-dashboard-container">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="admin-dashboard-header"
        >
          <h1 className="admin-dashboard-title">Admin Dashboard</h1>
          <p className="admin-dashboard-subtitle">Manage your institution's timetable system</p>
        </motion.div>

        {/* Stats Overview */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="admin-stats-grid"
        >
          <div className="admin-stat-card">
            <div className="admin-stat-icon departments">
              <Building className="w-6 h-6" />
            </div>
            <div className="admin-stat-number">{stats.departments}</div>
            <div className="admin-stat-label">Departments</div>
          </div>

          <div className="admin-stat-card">
            <div className="admin-stat-icon subjects">
              <BookOpen className="w-6 h-6" />
            </div>
            <div className="admin-stat-number">{stats.subjects}</div>
            <div className="admin-stat-label">Subjects</div>
          </div>

          <div className="admin-stat-card">
            <div className="admin-stat-icon faculty">
              <Users className="w-6 h-6" />
            </div>
            <div className="admin-stat-number">{stats.faculty}</div>
            <div className="admin-stat-label">Faculty</div>
          </div>

          <div className="admin-stat-card">
            <div className="admin-stat-icon rooms">
              <Settings className="w-6 h-6" />
            </div>
            <div className="admin-stat-number">{stats.rooms}</div>
            <div className="admin-stat-label">Rooms</div>
          </div>

          <div className="admin-stat-card">
            <div className="admin-stat-icon timetables">
              <Calendar className="w-6 h-6" />
            </div>
            <div className="admin-stat-number">{stats.timetables}</div>
            <div className="admin-stat-label">Timetables</div>
          </div>
        </motion.div>

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mb-8"
        >
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Quick Actions</h2>
          <div className="grid grid-3 gap-6">
            {adminFeatures.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * index }}
                whileHover={{ y: -5 }}
                className="card cursor-pointer group"
              >
                <div className={`w-16 h-16 rounded-full bg-gradient-to-r ${feature.color} flex items-center justify-center text-white mb-4 group-hover:scale-110 transition-transform duration-300`}>
                  {feature.icon}
                </div>
                
                <h3 className="text-xl font-semibold mb-2 text-gray-800">
                  {feature.title}
                </h3>
                
                <p className="text-gray-600 mb-4">
                  {feature.description}
                </p>

                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-500">
                    {feature.count} items
                  </span>
                  <button 
                    onClick={() => {
                      if (feature.type === 'timetables') {
                        navigate('/admin/timetables');
                      } else {
                        navigate(`/admin/${feature.type}`);
                      }
                    }}
                    className="btn btn-primary text-sm"
                  >
                    <Plus className="w-4 h-4" />
                    Manage
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Sample Data Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mb-8"
        >
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-800">Quick Setup</h2>
            <button
              onClick={addSampleData}
              disabled={isAddingSampleData}
              className="btn btn-success"
            >
              {isAddingSampleData ? (
                <>
                  <div className="loading w-4 h-4 mr-2"></div>
                  Adding Sample Data...
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Sample Data
                </>
              )}
            </button>
          </div>
          <div className="card">
            <p className="text-gray-600 mb-4">
              Click "Add Sample Data" to populate the system with sample departments, subjects, faculty, and rooms for testing purposes.
            </p>
            <div className="flex items-center space-x-2 text-sm text-gray-500">
              <CheckCircle className="w-4 h-4" />
              <span>This will add sample data for CSE department</span>
            </div>
          </div>
        </motion.div>

        {/* Recent Activity */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="card"
        >
          <h3 className="text-xl font-semibold mb-4 text-gray-800">Recent Activity</h3>
          <div className="space-y-4">
            <div className="flex items-center space-x-4 p-3 bg-gray-50 rounded-lg">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <div className="flex-1">
                <p className="text-sm font-medium">New timetable generated for CSE-3A</p>
                <p className="text-xs text-gray-500">2 hours ago</p>
              </div>
            </div>
            <div className="flex items-center space-x-4 p-3 bg-gray-50 rounded-lg">
              <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
              <div className="flex-1">
                <p className="text-sm font-medium">Faculty member added: Dr. Smith</p>
                <p className="text-xs text-gray-500">4 hours ago</p>
              </div>
            </div>
            <div className="flex items-center space-x-4 p-3 bg-gray-50 rounded-lg">
              <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
              <div className="flex-1">
                <p className="text-sm font-medium">New subject added: Data Structures</p>
                <p className="text-xs text-gray-500">1 day ago</p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* System Analytics */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="grid grid-2 gap-6 mb-8"
        >
          <div className="card">
            <h3 className="text-xl font-semibold mb-4 text-gray-800">System Performance</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">CPU Usage</span>
                <div className="flex items-center space-x-2">
                  <div className="w-24 bg-gray-200 rounded-full h-2">
                    <div className="bg-green-500 h-2 rounded-full" style={{ width: '65%' }}></div>
                  </div>
                  <span className="text-sm font-semibold">65%</span>
                </div>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Memory Usage</span>
                <div className="flex items-center space-x-2">
                  <div className="w-24 bg-gray-200 rounded-full h-2">
                    <div className="bg-blue-500 h-2 rounded-full" style={{ width: '78%' }}></div>
                  </div>
                  <span className="text-sm font-semibold">78%</span>
                </div>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Database Connections</span>
                <div className="flex items-center space-x-2">
                  <div className="w-24 bg-gray-200 rounded-full h-2">
                    <div className="bg-purple-500 h-2 rounded-full" style={{ width: '45%' }}></div>
                  </div>
                  <span className="text-sm font-semibold">45%</span>
                </div>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Active Users</span>
                <div className="flex items-center space-x-2">
                  <div className="w-24 bg-gray-200 rounded-full h-2">
                    <div className="bg-orange-500 h-2 rounded-full" style={{ width: '92%' }}></div>
                  </div>
                  <span className="text-sm font-semibold">92%</span>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <h3 className="text-xl font-semibold mb-4 text-gray-800">Quick Actions</h3>
            <div className="space-y-3">
              <button className="w-full btn btn-primary text-sm">
                <Calendar className="w-4 h-4 mr-2" />
                Generate All Timetables
              </button>
              <button className="w-full btn btn-secondary text-sm">
                <Users className="w-4 h-4 mr-2" />
                Manage Faculty
              </button>
              <button className="w-full btn btn-success text-sm">
                <BookOpen className="w-4 h-4 mr-2" />
                Add Subjects
              </button>
              <button className="w-full btn btn-warning text-sm">
                <Settings className="w-4 h-4 mr-2" />
                System Settings
              </button>
            </div>
          </div>
        </motion.div>

        {/* Department Overview */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="card mb-8"
        >
          <h3 className="text-xl font-semibold mb-6 text-gray-800">Department Overview</h3>
          <div className="grid grid-4 gap-4">
            {[
              { name: 'CSE', students: 120, faculty: 15, subjects: 25, color: 'from-blue-500 to-blue-600' },
              { name: 'ECE', students: 100, faculty: 12, subjects: 22, color: 'from-green-500 to-green-600' },
              { name: 'EEE', students: 90, faculty: 10, subjects: 20, color: 'from-purple-500 to-purple-600' },
              { name: 'MECH', students: 110, faculty: 14, subjects: 24, color: 'from-orange-500 to-orange-600' }
            ].map((dept, index) => (
              <div key={index} className="text-center p-4 rounded-lg border border-gray-200 hover:shadow-md transition-shadow">
                <div className={`w-12 h-12 rounded-full bg-gradient-to-r ${dept.color} flex items-center justify-center text-white mx-auto mb-3`}>
                  <span className="font-bold">{dept.name}</span>
                </div>
                <h4 className="font-semibold text-gray-800 mb-2">{dept.name}</h4>
                <div className="space-y-1 text-sm">
                  <div className="text-blue-600">{dept.students} Students</div>
                  <div className="text-green-600">{dept.faculty} Faculty</div>
                  <div className="text-purple-600">{dept.subjects} Subjects</div>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Academic Calendar */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="card"
        >
          <h3 className="text-xl font-semibold mb-6 text-gray-800">Academic Calendar</h3>
          <div className="grid grid-2 gap-6">
            <div>
              <h4 className="font-semibold text-gray-800 mb-3">Upcoming Events</h4>
              <div className="space-y-3">
                {[
                  { date: 'Dec 15', event: 'End Semester Exams', type: 'exam' },
                  { date: 'Dec 25', event: 'Christmas Holiday', type: 'holiday' },
                  { date: 'Jan 1', event: 'New Year Holiday', type: 'holiday' },
                  { date: 'Jan 15', event: 'New Semester Begins', type: 'start' }
                ].map((item, index) => (
                  <div key={index} className="flex items-center space-x-3 p-2 rounded-lg bg-gray-50">
                    <div className={`w-2 h-2 rounded-full ${
                      item.type === 'exam' ? 'bg-red-500' :
                      item.type === 'holiday' ? 'bg-orange-500' : 'bg-green-500'
                    }`}></div>
                    <div className="flex-1">
                      <div className="text-sm font-medium text-gray-800">{item.event}</div>
                      <div className="text-xs text-gray-600">{item.date}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h4 className="font-semibold text-gray-800 mb-3">Quick Stats</h4>
              <div className="space-y-3">
                <div className="flex justify-between items-center p-2 bg-blue-50 rounded-lg">
                  <span className="text-sm text-gray-600">Total Students</span>
                  <span className="font-semibold text-blue-600">680</span>
                </div>
                <div className="flex justify-between items-center p-2 bg-green-50 rounded-lg">
                  <span className="text-sm text-gray-600">Total Faculty</span>
                  <span className="font-semibold text-green-600">81</span>
                </div>
                <div className="flex justify-between items-center p-2 bg-purple-50 rounded-lg">
                  <span className="text-sm text-gray-600">Total Subjects</span>
                  <span className="font-semibold text-purple-600">159</span>
                </div>
                <div className="flex justify-between items-center p-2 bg-orange-50 rounded-lg">
                  <span className="text-sm text-gray-600">Active Timetables</span>
                  <span className="font-semibold text-orange-600">32</span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default AdminDashboard; 