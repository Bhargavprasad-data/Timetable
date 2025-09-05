import React, { useState, useEffect } from 'react';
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
  Users
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import './FacultyDashboard.css';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import AttendanceModal from '../components/AttendanceModal';
import { useNavigate } from 'react-router-dom';
import { TimetableGrid } from './TimetableView';
import './TimetableView.css';
import TimetableNotification from '../components/TimetableNotification';
import AttendancePage from './AttendancePage';
import FacultyGroupList from './FacultyGroupList';

const sectionYearSemesterMap = {
  'A': { year: 1, semester: 1 },
  'B': { year: 2, semester: 2 },
  'C': { year: 3, semester: 1 },
  'D': { year: 4, semester: 2 },
  // Add more mappings as needed
};

const FacultyDashboard = () => {
  const { user } = useAuth();
  const [facultyTimetable, setFacultyTimetable] = useState(null);
  const [freeHours, setFreeHours] = useState(0);
  const [teachingHours, setTeachingHours] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [attendanceModalOpen, setAttendanceModalOpen] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const navigate = useNavigate();
  const [showGroups, setShowGroups] = useState(false);
  const [allGroups, setAllGroups] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState('');
  const fileInputRef = React.useRef();

  useEffect(() => {
    fetchFacultyTimetable();
    
    // Set up polling for real-time updates every 15 seconds
    const interval = setInterval(fetchFacultyTimetable, 15000);
    
    return () => clearInterval(interval);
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

  const fetchFacultyTimetable = async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('🔍 Fetching faculty timetable for user:', user);
      
      const response = await api.get('/faculty/my-timetable');
      console.log('✅ Faculty timetable response:', response.data);
      

      
      setFacultyTimetable(response.data.timetable);
      setFreeHours(response.data.freeHours || 0);
      setTeachingHours(response.data.teachingHours || 0);
    } catch (error) {
      console.error('❌ Failed to fetch faculty timetable:', error);
      console.error('Error response:', error.response?.data);
      console.error('Status:', error.response?.status);
      
      setError(error.response?.data?.message || 'Failed to fetch faculty timetable');
      
      if (error.response?.status === 401) {
        toast.error('Authentication failed. Please login again.');
      } else if (error.response?.status === 404) {
        toast.error('No timetable found for this faculty member.');
      } else {
        toast.error(error.response?.data?.message || 'Failed to fetch faculty timetable');
      }
    } finally {
      setLoading(false);
    }
  };

  // Fetch all available groups on demand
  const fetchAllGroups = async () => {
    try {
      const res = await api.get('/faculty/all-available-groups');
      setAllGroups(res.data.groups || []);
    } catch {}
  };

  // Fetch files for selected group
  useEffect(() => {
    if (!selectedGroup) return;
    const fetchFiles = async () => {
      const { department, year, semester, section } = selectedGroup;
      try {
        const res = await api.get(`/faculty/files?department=${department}&year=${year}&semester=${semester}&section=${section}`);
        setUploadedFiles(res.data.files || []);
      } catch {}
    };
    fetchFiles();
  }, [selectedGroup]);

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      setUploadMessage('');
    }
  };

  const handleFileUpload = async () => {
    if (!selectedFile || !selectedGroup) {
      setUploadMessage('Please select a file and group first');
      return;
    }

    setUploading(true);
    setUploadMessage('Uploading file...');
    
    const { department, year, semester, section } = selectedGroup;
    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('department', department);
    formData.append('year', year);
    formData.append('semester', semester);
    formData.append('section', section);
    
    try {
      await api.post('/faculty/upload-file', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      
      // Refresh file list
      const res = await api.get(`/faculty/files?department=${department}&year=${year}&semester=${semester}&section=${section}`);
      setUploadedFiles(res.data.files || []);
      
      setUploadMessage('File uploaded successfully!');
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      
      // Clear success message after 3 seconds
      setTimeout(() => setUploadMessage(''), 3000);
    } catch (err) {
      setUploadMessage('File upload failed: ' + (err.response?.data?.message || err.message));
    } finally {
      setUploading(false);
    }
  };

  const getDynamicDays = () => {
    if (!facultyTimetable) {
      return ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
    }
    
    // Use dynamic working days from timetable data like StudentDashboard
    const workingDaysPerWeek = facultyTimetable.numberOfWorkingDays || 5;
    const allDays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    return allDays.slice(0, workingDaysPerWeek);
  };

  const getDynamicTimeSlots = () => {
    if (!facultyTimetable || !facultyTimetable.timetable) {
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
    
    // Get periods per day from the first available day
    const availableDays = Object.keys(facultyTimetable.timetable).filter(day => 
      facultyTimetable.timetable[day] && Array.isArray(facultyTimetable.timetable[day])
    );
    
    if (availableDays.length === 0) {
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
    
    const firstDay = availableDays[0];
    // Use dynamic logic like StudentDashboard: get periodsPerDay from timetable data
    const periodsPerDay = facultyTimetable.numberOfPeriodsPerDay || 6;
    const totalSlotsPerDay = periodsPerDay + 1; // Match backend calculation
    console.log('📊 Faculty timetable periods per day:', periodsPerDay);
    console.log('📊 Faculty timetable total slots per day:', totalSlotsPerDay);
    console.log('📊 Faculty timetable structure:', facultyTimetable);
    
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



  // PDF export handler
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
    pdf.save('timetable.pdf');
  };

  // Force refresh handler for TimetableNotification
  const handleForceRefresh = async () => {
    try {
      setLoading(true);
      await fetchFacultyTimetable();
      toast.success('Timetable refreshed successfully!');
    } catch (error) {
      console.error('Force refresh error:', error);
      toast.error('Failed to refresh timetable');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="loading"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center">
        <div className="faculty-section-card mb-8 w-full max-w-xl">
          <div className="faculty-section-header">
            <h2 className="faculty-section-title">Faculty Information</h2>
          </div>
          <div className="grid grid-cols-2 gap-6">
            <div className="flex items-center space-x-3">
              <User className="w-5 h-5 text-blue-600" />
              <div>
                <p className="text-sm text-gray-600">Name</p>
                <p className="font-semibold">{user?.title ? user.title + ' ' : ''}{user?.name}</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <BookOpen className="w-5 h-5 text-green-600" />
              <div>
                <p className="text-sm text-gray-600">Department</p>
                <p className="font-semibold">{user?.department}</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Calendar className="w-5 h-5 text-purple-600" />
              <div>
                <p className="text-sm text-gray-600">Faculty ID</p>
                <p className="font-semibold">{user?.facultyId}</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <MapPin className="w-5 h-5 text-orange-600" />
              <div>
                <p className="text-sm text-gray-600">Subjects</p>
                <p className="font-semibold">{user?.subjects?.join(', ') || 'None assigned'}</p>
              </div>
            </div>
          </div>
        </div>
        <div className="text-center">
          <div className="text-red-500 text-xl mb-4">⚠️ {error}</div>
          <p className="text-gray-500 mb-4">No timetable found for your assignments yet. Please contact your administrator if you believe this is an error.</p>
          <button 
            onClick={fetchFacultyTimetable}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!facultyTimetable) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center">
        <div className="faculty-section-card mb-8 w-full max-w-xl">
          <div className="faculty-section-header">
            <h2 className="faculty-section-title">Faculty Information</h2>
          </div>
          <div className="grid grid-cols-2 gap-6">
            <div className="flex items-center space-x-3">
              <User className="w-5 h-5 text-blue-600" />
              <div>
                <p className="text-sm text-gray-600">Name</p>
                <p className="font-semibold">{user?.title ? user.title + ' ' : ''}{user?.name}</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <BookOpen className="w-5 h-5 text-green-600" />
              <div>
                <p className="text-sm text-gray-600">Department</p>
                <p className="font-semibold">{user?.department}</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Calendar className="w-5 h-5 text-purple-600" />
              <div>
                <p className="text-sm text-gray-600">Faculty ID</p>
                <p className="font-semibold">{user?.facultyId}</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <MapPin className="w-5 h-5 text-orange-600" />
              <div>
                <p className="text-sm text-gray-600">Subjects</p>
                <p className="font-semibold">{user?.subjects?.join(', ') || 'None assigned'}</p>
              </div>
            </div>
          </div>
        </div>
        <div className="text-center">
          <div className="text-gray-500 text-xl mb-4">No timetable available</div>
          <p className="text-gray-400 mb-4">Please contact your administrator to generate a timetable for your assignments.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="faculty-dashboard">
      <TimetableNotification onRefresh={handleForceRefresh} />
      <div className="faculty-dashboard-container">
        {/* Add group/list and free hours buttons at the top */}
        <div style={{ display: 'flex', gap: 16, marginBottom: 24 }}>
          <button onClick={() => navigate('/faculty/groups')} className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 flex items-center gap-2">
            <Download size={18} /> Show Groups/List
          </button>
          <button onClick={() => navigate('/faculty/other-faculty-hours')} className="px-4 py-2 bg-purple-500 text-white rounded hover:bg-purple-600 flex items-center gap-2">
            <Users size={18} /> Other Faculty Hours
          </button>
          <button onClick={() => navigate('/faculty/notes')} className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 flex items-center gap-2">
            <BookOpen size={18} /> Class Notes
          </button>
        </div>
        {showGroups && (
          <div style={{ marginBottom: 32 }}>
            <h3>All Available Groups</h3>
            {allGroups.length === 0 ? (
              <div>No groups found. Please contact admin to add departments/timetables.</div>
            ) : (
              <ul style={{ listStyle: 'none', padding: 0 }}>
                {allGroups.map((g, idx) => (
                  <li key={idx} style={{ marginBottom: 12 }}>
                    <button
                      style={{
                        background: selectedGroup && g.department === selectedGroup.department && g.year === selectedGroup.year && g.semester === selectedGroup.semester && g.section === selectedGroup.section ? '#2563eb' : '#f3f4f6',
                        color: selectedGroup && g.department === selectedGroup.department && g.year === selectedGroup.year && g.semester === selectedGroup.semester && g.section === selectedGroup.section ? '#fff' : '#222',
                        border: '1px solid #2563eb',
                        borderRadius: 8,
                        padding: '10px 22px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        minWidth: 220
                      }}
                      onClick={() => setSelectedGroup(g)}
                    >
                      {g.department} | Year {g.year} | Sem {g.semester} | Sec {g.section}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {selectedGroup && (
              <div style={{ marginBottom: 24 }}>
                <h4 style={{ marginBottom: '16px', color: '#2563eb', fontWeight: '600' }}>
                  Upload Files for {selectedGroup.department} | Year {selectedGroup.year} | Sem {selectedGroup.semester} | Sec {selectedGroup.section}
                </h4>
                
                <div style={{ marginBottom: '24px' }}>
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleFileSelect} 
                    accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.xls,.xlsx,.jpg,.jpeg,.png,.gif,.bmp,.webp"
                    style={{ marginBottom: '12px', padding: '8px', border: '2px dashed #d1d5db', borderRadius: '8px', width: '100%', background: '#f9fafb' }}
                  />
                  
                  {selectedFile && (
                    <div style={{ background: '#e0f2fe', border: '1px solid #0284c7', borderRadius: '8px', padding: '12px', margin: '12px 0', color: '#0c4a6e', fontSize: '0.9em' }}>
                      <strong>Selected File:</strong> {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                    </div>
                  )}
                  
                  <button 
                    onClick={handleFileUpload}
                    disabled={!selectedFile || uploading}
                    style={{
                      background: !selectedFile || uploading ? '#9ca3af' : 'linear-gradient(90deg, #2563eb, #7c3aed)',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '10px',
                      padding: '12px 24px',
                      fontWeight: '600',
                      cursor: !selectedFile || uploading ? 'not-allowed' : 'pointer',
                      transition: 'all 0.2s',
                      marginTop: '12px'
                    }}
                  >
                    {uploading ? 'Uploading...' : 'Upload File'}
                  </button>
                  
                  {uploadMessage && (
                    <div style={{
                      marginTop: '12px',
                      padding: '12px',
                      borderRadius: '8px',
                      fontWeight: '500',
                      background: uploadMessage.includes('successfully') ? '#dcfce7' : uploadMessage.includes('failed') ? '#fef2f2' : '#dbeafe',
                      color: uploadMessage.includes('successfully') ? '#166534' : uploadMessage.includes('failed') ? '#dc2626' : '#1e40af',
                      border: `1px solid ${uploadMessage.includes('successfully') ? '#bbf7d0' : uploadMessage.includes('failed') ? '#fecaca' : '#bfdbfe'}`
                    }}>
                      {uploadMessage}
                    </div>
                  )}
                </div>
                
                <div>
                  <h5 style={{ color: '#2563eb', fontWeight: '600', marginBottom: '16px' }}>Uploaded Files:</h5>
                  {uploadedFiles.length === 0 ? (
                    <p style={{ color: '#6b7280', fontStyle: 'italic', textAlign: 'center', padding: '20px' }}>No files uploaded yet.</p>
                  ) : (
                    <div style={{ display: 'grid', gap: '12px' }}>
                      {uploadedFiles.map(f => (
                        <div key={f._id} style={{ 
                          background: '#fff', 
                          border: '1px solid #e5e7eb', 
                          borderRadius: '8px', 
                          padding: '16px',
                          transition: 'all 0.2s'
                        }}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <a 
                              href={f.url} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              style={{ 
                                color: '#2563eb', 
                                textDecoration: 'none', 
                                fontWeight: '600', 
                                fontSize: '1.1em' 
                              }}
                            >
                              {f.name}
                            </a>
                            <div style={{ 
                              display: 'flex', 
                              justifyContent: 'space-between', 
                              alignItems: 'center',
                              fontSize: '0.85em',
                              color: '#6b7280'
                            }}>
                              <span style={{ fontWeight: '500', color: '#374151' }}>
                                Uploaded by: {f.uploaderName} ({f.uploaderTitle})
                              </span>
                              <span style={{ color: '#9ca3af' }}>
                                {new Date(f.uploadedAt).toLocaleDateString('en-US', {
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
        {/* Attendance Modal for marking attendance */}
        <AttendanceModal
          open={attendanceModalOpen}
          slot={selectedSlot}
          user={user}
          onClose={() => setAttendanceModalOpen(false)}
        />
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="faculty-dashboard-header"
        >
          <h1 className="faculty-dashboard-title">Faculty Dashboard</h1>
          <p className="faculty-dashboard-subtitle">Welcome back, {user?.title ? user.title + ' ' : ''}{user?.name}</p>
        </motion.div>

        {/* Faculty Info */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="faculty-section-card"
        >
          <div className="faculty-section-header">
            <h2 className="faculty-section-title">Faculty Information</h2>
          </div>
          <div className="grid grid-cols-2 gap-6">
            <div className="flex items-center space-x-3">
              <User className="w-5 h-5 text-blue-600" />
              <div>
                <p className="text-sm text-gray-600">Name</p>
                <p className="font-semibold">{user?.title ? user.title + ' ' : ''}{user?.name}</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <BookOpen className="w-5 h-5 text-green-600" />
              <div>
                <p className="text-sm text-gray-600">Department</p>
                <p className="font-semibold">{user?.department}</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Calendar className="w-5 h-5 text-purple-600" />
              <div>
                <p className="text-sm text-gray-600">Faculty ID</p>
                <p className="font-semibold">{user?.facultyId}</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <MapPin className="w-5 h-5 text-orange-600" />
              <div>
                <p className="text-sm text-gray-600">Subjects</p>
                <p className="font-semibold">{user?.subjects?.join(', ') || 'None assigned'}</p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="faculty-stats-grid"
        >
          <div className="faculty-stat-card">
            <div className="faculty-stat-icon courses">
              <Clock className="w-6 h-6" />
            </div>
            <div className="faculty-stat-number">{teachingHours}</div>
            <div className="faculty-stat-label">Teaching Hours</div>
          </div>
          <div className="faculty-stat-card">
            <div className="faculty-stat-icon students">
              <Coffee className="w-6 h-6" />
            </div>
            <div className="faculty-stat-number">{freeHours}</div>
            <div className="faculty-stat-label">Free Hours</div>
          </div>
          <div className="faculty-stat-card">
            <div className="faculty-stat-icon hours">
              <BookOpen className="w-6 h-6" />
            </div>
            <div className="faculty-stat-number">{user?.subjects?.length || 0}</div>
            <div className="faculty-stat-label">Subjects</div>
          </div>
        </motion.div>

        {/* Faculty Timetable */}
        {facultyTimetable ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="faculty-section-card"
          >
            <div className="faculty-section-header">
              <h2 className="faculty-section-title">Your Teaching Schedule</h2>
            </div>
            <div className="mb-4 flex justify-end">
              <button onClick={handleExportPDF} className="export-button px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600">
                Save as PDF
              </button>
            </div>
            <div className="overflow-x-auto">
              <div id="timetable-pdf-area">
                <TimetableGrid 
                  timetable={facultyTimetable} 
                  days={days} 
                  timeSlots={timeSlots}
                  slotRenderer={(slot, timetable, day, periodIdx) => {
                    const isLunchPeriod = periodIdx === 3; // 0-based index, so 3 is 12:00-1:00
                    const isClass = slot && slot.subject && slot.subject.trim().toLowerCase() !== 'free' && !slot.isLunch && !isLunchPeriod;
                    const dept = slot && slot.department ? slot.department : timetable.department || 'N/A';
                    const year = slot && slot.year ? slot.year : timetable.year || 'N/A';
                    const sem = slot && slot.semester ? slot.semester : timetable.semester || 'N/A';
                    

                    if (slot && (slot.isLunch || isLunchPeriod)) {
                      return (
                        <div className="lunch-info timetable-slot lunch-break" style={{background: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)', color: '#92400e', fontWeight: 600, fontSize: '1.1rem', textAlign: 'center', borderLeft: '4px solid #f59e0b'}}>
                          <div className="lunch-text">🍽️ Lunch Break</div>
                        </div>
                      );
                    } else if (isClass) {
                      return (
                        <div className="class-info">
                          <div className="subject-name">{slot.subject}</div>
                          {slot.isLab && (
                            <div className="lab-badge" style={{background:'#fef3c7',color:'#92400e',padding:'0.25rem 0.5rem',borderRadius:'4px',fontSize:'0.7rem',fontWeight:600,marginTop:'0.25rem',display:'inline-block'}}>Lab</div>
                          )}
                          <div className="details">
                            <div>Department: {dept}</div>
                            <div>Year: {year}</div>
                            <div>Semester: {sem}</div>
                            {slot.room && (
                              <div className="room-info" style={{color:'#059669',fontSize:'0.75rem',fontWeight:500}}>
                                {slot.isLab && slot.labName ? `Lab: ${slot.labName}` : `Room: ${slot.room}`}
                              </div>
                            )}
                          </div>
                          {slot.faculty && (
                            <div className="faculty-name">
                              {Array.isArray(slot.faculty) ? slot.faculty.join(', ') : slot.faculty}
                            </div>
                          )}
                        </div>
                      );
                    } else {
                      return (
                        <div className="lunch-info timetable-slot lunch-break" style={{background: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)', color: '#92400e', fontWeight: 600, fontSize: '1.1rem', textAlign: 'center', borderLeft: '4px solid #f59e0b'}}>
                          <div className="lunch-text">Free</div>
                        </div>
                      );
                    }
                  }}
                  slotClick={(slot, day, periodIdx) => {
                    // Check if this is a valid class slot (not free, not lunch, not empty)
                    if (
                      !slot ||
                      !slot.subject ||
                      typeof slot.subject !== 'string' ||
                      slot.subject.trim() === '' ||
                      slot.subject.trim().toLowerCase() === 'free' ||
                      slot.isLunch || 
                      periodIdx === 3 // Lunch period
                    ) {
                      return;
                    }
                    
                    // Extract section from subject if it contains "A - " or similar pattern
                    let section = slot.section || 'A';
                    if (slot.subject && slot.subject.includes(' - ')) {
                      const parts = slot.subject.split(' - ');
                      if (parts[0] && parts[0].trim()) {
                        section = parts[0].trim();
                      }
                    }
                    
                    const slotData = {
                      ...slot,
                      day: day,
                      period: periodIdx + 1,
                      section: section
                    };
                    
                    navigate('/faculty/attendance', { state: { slot: slotData, user } });
                  }}
                />
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="card text-center"
          >
            <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-800 mb-2">
              No Schedule Available
            </h3>
            <p className="text-gray-600">
              Your teaching schedule hasn't been generated yet. Please contact your administrator.
            </p>
          </motion.div>
        )}

        {/* Teaching Analytics */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="grid grid-2 gap-6 mb-8"
        >
          <div className="card">
            <h3 className="text-xl font-semibold mb-4 text-gray-800">Teaching Analytics</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Student Satisfaction</span>
                <div className="flex items-center space-x-2">
                  <div className="w-24 bg-gray-200 rounded-full h-2">
                    <div className="bg-green-500 h-2 rounded-full" style={{ width: '88%' }}></div>
                  </div>
                  <span className="text-sm font-semibold">88%</span>
                </div>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Attendance Rate</span>
                <div className="flex items-center space-x-2">
                  <div className="w-24 bg-gray-200 rounded-full h-2">
                    <div className="bg-blue-500 h-2 rounded-full" style={{ width: '94%' }}></div>
                  </div>
                  <span className="text-sm font-semibold">94%</span>
                </div>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Research Publications</span>
                <div className="flex items-center space-x-2">
                  <div className="w-24 bg-gray-200 rounded-full h-2">
                    <div className="bg-purple-500 h-2 rounded-full" style={{ width: '75%' }}></div>
                  </div>
                  <span className="text-sm font-semibold">12</span>
                </div>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Conference Presentations</span>
                <div className="flex items-center space-x-2">
                  <div className="w-24 bg-gray-200 rounded-full h-2">
                    <div className="bg-orange-500 h-2 rounded-full" style={{ width: '60%' }}></div>
                  </div>
                  <span className="text-sm font-semibold">8</span>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <h3 className="text-xl font-semibold mb-4 text-gray-800">Current Semester</h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center p-2 bg-green-50 rounded-lg">
                <span className="text-sm text-gray-600">Teaching Hours</span>
                <span className="font-semibold text-green-600">18/week</span>
              </div>
              <div className="flex justify-between items-center p-2 bg-blue-50 rounded-lg">
                <span className="text-sm text-gray-600">Students</span>
                <span className="font-semibold text-blue-600">120</span>
              </div>
              <div className="flex justify-between items-center p-2 bg-purple-50 rounded-lg">
                <span className="text-sm text-gray-600">Sections</span>
                <span className="font-semibold text-purple-600">4</span>
              </div>
              <div className="flex justify-between items-center p-2 bg-orange-50 rounded-lg">
                <span className="text-sm text-gray-600">Office Hours</span>
                <span className="font-semibold text-orange-600">6/week</span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Research & Publications */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="card mb-8"
        >
          <h3 className="text-xl font-semibold mb-6 text-gray-800">Research & Publications</h3>
          <div className="grid grid-2 gap-6">
            <div>
              <h4 className="font-semibold text-gray-800 mb-3">Recent Publications</h4>
              <div className="space-y-3">
                {[
                  { title: 'Machine Learning in Education', journal: 'IEEE Transactions', year: '2023', type: 'journal' },
                  { title: 'Data Structures Optimization', journal: 'ACM Conference', year: '2023', type: 'conference' },
                  { title: 'Algorithm Analysis', journal: 'Springer Journal', year: '2022', type: 'journal' },
                  { title: 'Software Engineering Practices', journal: 'ICSE Conference', year: '2022', type: 'conference' }
                ].map((pub, index) => (
                  <div key={index} className="p-3 rounded-lg bg-gray-50">
                    <div className="flex items-center space-x-2 mb-1">
                      <div className={`w-2 h-2 rounded-full ${
                        pub.type === 'journal' ? 'bg-blue-500' : 'bg-green-500'
                      }`}></div>
                      <span className="text-xs text-gray-600">{pub.type.toUpperCase()}</span>
                    </div>
                    <div className="text-sm font-medium text-gray-800">{pub.title}</div>
                    <div className="text-xs text-gray-600">{pub.journal}, {pub.year}</div>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h4 className="font-semibold text-gray-800 mb-3">Research Areas</h4>
              <div className="space-y-3">
                {[
                  { area: 'Machine Learning', progress: 85, color: 'from-blue-500 to-blue-600' },
                  { area: 'Data Structures', progress: 90, color: 'from-green-500 to-green-600' },
                  { area: 'Software Engineering', progress: 75, color: 'from-purple-500 to-purple-600' },
                  { area: 'Database Systems', progress: 80, color: 'from-orange-500 to-orange-600' }
                ].map((research, index) => (
                  <div key={index} className="p-3 rounded-lg bg-gray-50">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm font-medium text-gray-800">{research.area}</span>
                      <span className="text-xs font-semibold text-gray-600">{research.progress}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div className={`h-2 rounded-full bg-gradient-to-r ${research.color}`} style={{ width: `${research.progress}%` }}></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>

        {/* Department Events */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="card"
        >
          <h3 className="text-xl font-semibold mb-6 text-gray-800">Department Events</h3>
          <div className="grid grid-2 gap-6">
            <div>
              <h4 className="font-semibold text-gray-800 mb-3">Upcoming Events</h4>
              <div className="space-y-3">
                {[
                  { date: 'Dec 15', event: 'Faculty Meeting', type: 'meeting' },
                  { date: 'Dec 20', event: 'Research Presentation', type: 'presentation' },
                  { date: 'Dec 25', event: 'Christmas Holiday', type: 'holiday' },
                  { date: 'Jan 5', event: 'New Semester Planning', type: 'planning' }
                ].map((item, index) => (
                  <div key={index} className="flex items-center space-x-3 p-2 rounded-lg bg-gray-50">
                    <div className={`w-2 h-2 rounded-full ${
                      item.type === 'meeting' ? 'bg-blue-500' :
                      item.type === 'presentation' ? 'bg-green-500' :
                      item.type === 'holiday' ? 'bg-orange-500' : 'bg-purple-500'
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
              <h4 className="font-semibold text-gray-800 mb-3">Quick Actions</h4>
              <div className="space-y-3">
                {[
                  { title: 'Update Profile', icon: '👤', color: 'from-blue-500 to-blue-600' },
                  { title: 'View Students', icon: '👥', color: 'from-green-500 to-green-600' },
                  { title: 'Submit Grades', icon: '📊', color: 'from-purple-500 to-purple-600' },
                  { title: 'Office Hours', icon: '⏰', color: 'from-orange-500 to-orange-600' }
                ].map((action, index) => (
                  <div key={index} className="flex items-center space-x-3 p-3 rounded-lg bg-gray-50 hover:bg-gray-100 cursor-pointer transition-colors">
                    <div className={`w-8 h-8 rounded-full bg-gradient-to-r ${action.color} flex items-center justify-center text-white text-sm`}>
                      {action.icon}
                    </div>
                    <span className="text-sm font-medium text-gray-800">{action.title}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default FacultyDashboard; 