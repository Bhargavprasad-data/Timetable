import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import { 
  Calendar,
  Clock,
  MapPin,
  User,
  BookOpen,
  Coffee,
  Download,
  Users,
  FileText,
  RefreshCw,
  BarChart3
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import './StudentDashboard.css';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { TimetableGrid } from './TimetableView';
import './TimetableView.css';
import TimetableNotification from '../components/TimetableNotification';

const StudentDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [studentTimetable, setStudentTimetable] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('🔍 Fetching student timetable for user:', user);
      
      const response = await api.get('/student/my-timetable');
      console.log('✅ Student timetable response:', response.data);
      
      // The API returns an array of timetables, we need the first one
      if (response.data && response.data.length > 0) {
        setStudentTimetable(response.data[0]);
      } else {
        setError('No timetable found for your class.');
      }
      
      // Fetch uploaded files
      const filesResponse = await api.get('/student/uploaded-files');
      console.log('Files response:', filesResponse.data);
      console.log('User department:', user.department);
      console.log('Files for user class:', filesResponse.data.files?.map(f => ({ name: f.name, department: f.department })));
      setUploadedFiles(filesResponse.data.files || []);
      
      setLastUpdated(new Date());
    } catch (error) {
      console.error('❌ Failed to fetch student data:', error);
      console.error('Error response:', error.response?.data);
      console.error('Status:', error.response?.status);
      
      setError(error.response?.data?.message || 'Failed to fetch student data');
      
      if (error.response?.status === 401) {
        toast.error('Authentication failed. Please login again.');
      } else if (error.response?.status === 404) {
        toast.error('No timetable found for this student.');
      } else {
        toast.error(error.response?.data?.message || 'Failed to fetch student data');
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchData();
    
    // Set up polling for real-time updates every 15 seconds (increased frequency)
    const interval = setInterval(fetchData, 15000);
    
    return () => clearInterval(interval);
  }, [fetchData]);

  // Add a function to force immediate refresh
  const handleForceRefresh = async () => {
    toast.info('Refreshing timetable data...');
    await fetchData();
    toast.success('Timetable data updated!');
  };

  const handleManualRefresh = () => {
    handleForceRefresh();
  };

  const getFreeHoursCount = () => {
    if (!studentTimetable) return 0;
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
    let count = 0;
    days.forEach(day => {
      if (studentTimetable[day]) {
        studentTimetable[day].forEach(slot => {
          if (slot && slot.isFree) count++;
        });
      }
    });
    return count;
  };

  const getTeachingHoursCount = () => {
    if (!studentTimetable) return 0;
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
    let count = 0;
    days.forEach(day => {
      if (studentTimetable[day]) {
        studentTimetable[day].forEach(slot => {
          if (slot && !slot.isFree && slot.subject) count++;
        });
      }
    });
    return count;
  };

  // Get dynamic days and time slots from timetable data
  const getDynamicDays = () => {
    if (!studentTimetable) {
      return ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
    }
    
    const workingDaysPerWeek = studentTimetable.numberOfWorkingDays || 5;
    const allDays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    return allDays.slice(0, workingDaysPerWeek);
  };

  const getDynamicTimeSlots = () => {
    if (!studentTimetable) {
      return [
        '9:00-10:00',
        '10:00-11:00', 
        '11:00-12:00',
        '12:00-1:00', // Lunch
        '1:00-2:00',
        '2:00-3:00',
        '3:00-4:00'
      ];
    }
    
    // Use timeSlots from timetable data if available
    if (studentTimetable.timeSlots && Array.isArray(studentTimetable.timeSlots)) {
      return studentTimetable.timeSlots.map(slot => slot.time);
    }
    
    // Generate time slots based on numberOfPeriodsPerDay
    const periodsPerDay = studentTimetable.numberOfPeriodsPerDay || 6;
    const totalSlotsPerDay = periodsPerDay + 1; // Match backend calculation
    console.log('📊 Student timetable periods per day:', periodsPerDay);
    console.log('📊 Student timetable total slots per day:', totalSlotsPerDay);
    console.log('📊 Student timetable structure:', studentTimetable);
    const timeSlots = [];
    
    for (let i = 0; i < totalSlotsPerDay; i++) {
      let startHour, endHour;
      
      // Handle lunch period (12:00-1:00) at period 4 (index 3)
      if (i === 3 && periodsPerDay >= 4) {
        startHour = 12;
        endHour = 1;
      } else if (i >= 4 && periodsPerDay >= 4) {
        // After lunch, continue from 1 PM
        startHour = 1 + (i - 4);
        endHour = startHour + 1;
      } else {
        // Before lunch, start from 9 AM
        startHour = 9 + i;
        endHour = startHour + 1;
      }
      
      // Ensure proper time format
      const endHourFormatted = endHour === 1 && startHour === 12 ? 1 : endHour;
      timeSlots.push(`${startHour}:00-${endHourFormatted}:00`);
    }
    
    return timeSlots;
  };

  const days = getDynamicDays();
  const timeSlots = getDynamicTimeSlots();

  // Helper function to get slot data from timetable (handles both Map and object)
  const getSlotData = (day, periodIndex) => {
    if (!studentTimetable || !studentTimetable.timetable) return null;
    
    let daySlots = null;
    if (studentTimetable.timetable instanceof Map) {
      daySlots = studentTimetable.timetable.get(day);
    } else if (studentTimetable.timetable[day]) {
      daySlots = studentTimetable.timetable[day];
    }
    
    if (daySlots && Array.isArray(daySlots) && daySlots[periodIndex]) {
      return daySlots[periodIndex];
    }
    
    return null;
  };

  const handleExportPDF = async () => {
    const input = document.getElementById('timetable-pdf-area');
    if (!input) return;
    const canvas = await html2canvas(input, { scale: 2 });
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const imgProps = pdf.getImageProperties(imgData);
    const pdfWidth = pageWidth;
    const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
    pdf.save('student-timetable.pdf');
  };

  const handleFileDownload = async (file) => {
    try {
      // Extract filename from URL
      const filename = file.url.split('/').pop();
      
      // Validate that the file belongs to the student's class
      if (file.department && user.department && file.department !== user.department) {
        toast.error('This file does not belong to your class and cannot be downloaded.');
        console.log('❌ File department mismatch:', { fileDept: file.department, userDept: user.department });
        return;
      }
      
      // Get the auth token
      const token = localStorage.getItem('token');
      if (!token) {
        toast.error('Please login again to download files.');
        return;
      }
      
      // Create download link with authorization
      const downloadUrl = `${process.env.REACT_APP_API_URL || 'http://localhost:5002'}/api/student/download-file/${filename}`;
      
      // Use fetch to download with authorization header
      const response = await fetch(downloadUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/octet-stream',
        },
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        if (response.status === 404) {
          toast.error('File not found or access denied. This file may not belong to your class.');
          console.log('❌ File download failed - 404:', errorData.message || 'File not found');
        } else {
          toast.error(`Download failed: ${errorData.message || 'Unknown error'}`);
          console.log('❌ File download failed:', response.status, errorData.message);
        }
        return;
      }
      
      // Get the blob and create download link
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = file.name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      toast.success('Download started!');
    } catch (error) {
      console.error('Download error:', error);
      toast.error('Failed to download file. Please try again.');
    }
  };

  if (loading && !studentTimetable) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="loading"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 text-xl mb-4">⚠️ {error}</div>
          <button 
            onClick={handleManualRefresh}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!studentTimetable) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-gray-500 text-xl mb-4">No timetable found</div>
          <button 
            onClick={handleManualRefresh}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            Refresh
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="student-dashboard">
      <TimetableNotification onRefresh={handleForceRefresh} />
      <div className="dashboard-header">
        <div className="header-content">
          <div className="welcome-section">
            <h1>Welcome back, {user?.name || 'Student'}! 👋</h1>
            <p>Here's your current timetable and important updates</p>
          </div>
          
          <div className="refresh-info">
            <button onClick={handleManualRefresh} className="refresh-button">
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh Data
            </button>
            {lastUpdated && (
              <span className="last-updated">
                Last updated: {lastUpdated.toLocaleTimeString()}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="dashboard-content">
        {/* Student Profile Section */}
        <div className="student-profile-section">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="profile-card"
          >
            <div className="profile-header">
              <User className="w-8 h-8 text-blue-600" />
              <h2>Student Profile</h2>
            </div>
            <div className="profile-details">
              <div className="profile-item">
                <span className="label">Name:</span>
                <span className="value">{user?.name || 'N/A'}</span>
              </div>
              <div className="profile-item">
                <span className="label">Department:</span>
                <span className="value">{user?.department || 'N/A'}</span>
              </div>
              <div className="profile-item">
                <span className="label">Year:</span>
                <span className="value">{user?.year || 'N/A'}</span>
              </div>
              <div className="profile-item">
                <span className="label">Semester:</span>
                <span className="value">{user?.semester || 'N/A'}</span>
              </div>
              <div className="profile-item">
                <span className="label">Section:</span>
                <span className="value">{user?.section || 'N/A'}</span>
              </div>
            </div>
          </motion.div>
        </div>

        <div className="stats-grid">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="stat-card"
          >
            <div className="stat-icon">
              <Calendar className="w-6 h-6" />
            </div>
            <div className="stat-content">
              <h3>Total Classes</h3>
              <p className="stat-value">{getTeachingHoursCount()}</p>
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="stat-card"
          >
            <div className="stat-icon">
              <FileText className="w-6 h-6" />
            </div>
            <div className="stat-content">
              <h3>Available Files</h3>
              <p className="stat-value">{uploadedFiles.length}</p>
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="stat-card"
            style={{ cursor: 'pointer' }}
            onClick={() => navigate('/student/attendance')}
          >
            <div className="stat-icon">
              <BarChart3 className="w-6 h-6" />
            </div>
            <div className="stat-content">
              <h3>View Attendance</h3>
              <p className="stat-value">📊</p>
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="stat-card"
            style={{ cursor: 'pointer' }}
            onClick={() => navigate('/student/files')}
          >
            <div className="stat-icon">
              <Users className="w-6 h-6" />
            </div>
            <div className="stat-content">
              <h3>Student Files</h3>
              <p className="stat-value">📁</p>
            </div>
          </motion.div>
        </div>

        <div className="timetable-section">
          <div className="section-header">
            <h2>Your Timetable</h2>
            <button
              onClick={handleExportPDF}
              className="export-button"
            >
              <Download className="w-4 h-4 mr-2" />
              Save as PDF
            </button>
          </div>
          
          <div id="timetable-pdf-area" className="timetable-container">
            <TimetableGrid 
              timetable={studentTimetable}
              days={days}
              timeSlots={timeSlots}
            />
          </div>
        </div>

        {uploadedFiles.length > 0 && (
          <div className="files-section">
            <h2>Recent Files</h2>
            <div className="files-grid">
              {uploadedFiles.slice(0, 6).map((file, index) => (
                <motion.div
                  key={file._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 * index }}
                  className="file-card"
                >
                  <div className="file-icon">
                    <FileText className="w-8 h-8" />
                  </div>
                  <div className="file-info">
                    <h4>{file.name}</h4>
                    <p>Uploaded by: {file.uploaderName || 'Unknown'}</p>
                    {file.department && (
                      <p style={{ fontSize: '0.8em', color: '#666' }}>
                        Department: {file.department}
                      </p>
                    )}
                    <p className="file-date">
                      {new Date(file.uploadedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <button 
                    onClick={() => handleFileDownload(file)}
                    className="download-link"
                    style={{ 
                      background: 'none', 
                      border: 'none', 
                      cursor: 'pointer',
                      opacity: file.department && user.department && file.department !== user.department ? 0.5 : 1
                    }}
                    title={file.department && user.department && file.department !== user.department ? 
                      'This file does not belong to your class' : 'Download file'}
                  >
                    <Download className="w-4 h-4" />
                  </button>
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default StudentDashboard; 