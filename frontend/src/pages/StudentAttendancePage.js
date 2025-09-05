import React, { useEffect, useState, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import './StudentAttendancePage.css';

const getColor = (percent) => percent >= 75 ? '#059669' : '#dc2626';

const StudentAttendancePage = () => {
  console.log('🎯 StudentAttendancePage component rendered');
  const { user, loading: authLoading, initialized } = useAuth();
  const [attendanceSummary, setAttendanceSummary] = useState(null);
  const [attendanceLoading, setAttendanceLoading] = useState(true);
  const [attendanceError, setAttendanceError] = useState(null);
  const [tab, setTab] = useState('overall');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [isLiveUpdating, setIsLiveUpdating] = useState(false);
  const [showUpdateNotification, setShowUpdateNotification] = useState(false);
  const previousAttendanceRef = useRef(null);
  
  console.log('🎯 StudentAttendancePage state:', {
    user: user ? `${user.name} (${user.role})` : 'null',
    userId: user?._id || user?.id,
    authLoading,
    initialized,
    attendanceLoading,
    attendanceError,
    hasAttendanceSummary: !!attendanceSummary
  });

  const fetchAttendance = async (isAutoRefresh = false) => {
    console.log('🔍 fetchAttendance called', { isAutoRefresh });
    console.log('🔍 User state:', { user: !!user, userId: user?._id || user?.id, role: user?.role });
    console.log('🔍 Auth state:', { authLoading, initialized });
    
    if (!user || (!user._id && !user.id)) {
      console.log('❌ No user or user ID');
      setAttendanceError('User not loaded. Please log in again.');
      setAttendanceLoading(false);
      return;
    }
    
    if (isAutoRefresh) {
      setIsLiveUpdating(true);
    } else {
      setAttendanceLoading(true);
    }
    setAttendanceError(null);
    
    try {
      console.log('🔍 Fetching attendance for student:', {
        studentId: user._id,
        department: user.department,
        year: user.year,
        semester: user.semester,
        section: user.section
      });
      
      const token = localStorage.getItem('token');
      console.log('🔍 Token exists:', !!token);
      
      const res = await api.get('/attendance/my-attendance');
      console.log('✅ Attendance response received:', res.status);
      console.log('✅ Attendance data:', res.data);
      
      if (res.data && typeof res.data === 'object') {
        if (res.data.total === 0 && Object.keys(res.data).length <= 1) {
          console.log('⚠️ No attendance records found');
          setAttendanceError('No attendance records found for your class.');
              } else {
        console.log('✅ Setting attendance summary');
        
        // Check if attendance data has changed
        if (previousAttendanceRef.current && isAutoRefresh) {
          const hasChanged = JSON.stringify(previousAttendanceRef.current) !== JSON.stringify(res.data);
          if (hasChanged) {
            console.log('🔄 Attendance data has changed, showing notification');
            setShowUpdateNotification(true);
            setTimeout(() => setShowUpdateNotification(false), 3000);
          }
        }
        
        setAttendanceSummary(res.data);
        previousAttendanceRef.current = res.data;
        setLastUpdated(new Date());
      }
    } else {
      console.log('❌ Invalid attendance data');
      setAttendanceError('Invalid attendance data received from server.');
    }
  } catch (err) {
    console.error('❌ Error fetching attendance:', err);
    console.error('❌ Error response:', err.response?.data);
    console.error('❌ Error status:', err.response?.status);
    setAttendanceError(err.response?.data?.message || 'Failed to fetch attendance');
  } finally {
    setAttendanceLoading(false);
    setIsLiveUpdating(false);
  }
};

  useEffect(() => {
    console.log('🔍 useEffect triggered:', { initialized, authLoading, hasUser: !!user, hasUserId: !!(user?._id || user?.id) });
    if (initialized && !authLoading) {
      if (user && (user._id || user.id)) {
        console.log('✅ Calling fetchAttendance from useEffect');
        fetchAttendance();
      } else {
        console.log('❌ User not loaded, setting error');
        setAttendanceError('User not loaded. Please log in again.');
      }
    } else {
      console.log('⚠️ Not ready to fetch:', { initialized, authLoading });
    }
  }, [user, initialized, authLoading]);

  // Real-time attendance updates
  useEffect(() => {
    if (!initialized || authLoading || !user || (!user._id && !user.id)) return;
    
    // Initial fetch
    fetchAttendance(false);
    
    // Set up polling for real-time updates (every 5 seconds)
    const interval = setInterval(() => {
      console.log('🔄 Auto-refreshing attendance data...');
      fetchAttendance(true);
    }, 5000); // Reduced to 5 seconds for more responsive updates
    
    return () => clearInterval(interval);
  }, [user, initialized, authLoading]);

  console.log('🎯 StudentAttendancePage render conditions:', { authLoading, initialized, hasUser: !!user, hasUserId: !!(user?._id || user?.id) });
  
  if (authLoading || !initialized) {
    console.log('🎯 Showing loading screen');
    return <div className="loading-container">Loading user...</div>;
  }
  if (!user || (!user._id && !user.id)) {
    console.log('🎯 Showing user not loaded error');
    return <div className="error-container">User not loaded. Please log in again.</div>;
  }

  console.log('🎯 Rendering main attendance content');

  return (
    <div className="student-attendance-container">
      {showUpdateNotification && (
        <div className="update-notification">
          ✅ Your attendance has been updated!
        </div>
      )}
      <div className="attendance-header">
        <div className="header-top">
          <h2 className="attendance-title">Your Attendance</h2>
          <div className="live-update-indicator">
            {isLiveUpdating && (
              <span className="live-indicator">
                🔄 Live updating...
              </span>
            )}
            {lastUpdated && (
              <span className="last-updated">
                Last updated: {lastUpdated.toLocaleTimeString()}
              </span>
            )}
          </div>
        </div>
        <div className="attendance-note">
          <b>Note:</b> Attendance is now calculated as the average of your daily attendance percentages. Each day's attendance is based on the percentage of periods you were present, and your overall/monthly attendance is the average of these daily percentages.
          <br />
          <span className="live-update-note">💡 Your attendance data updates automatically every 5 seconds!</span>
        </div>
        {user && user.section && (
          <div className="student-section">Section: {user.section}</div>
        )}
      </div>
      <div className="tab-container">
        <button onClick={() => setTab('overall')} className={`tab-button ${tab === 'overall' ? 'active' : ''}`}>
          Overall
        </button>
        <button onClick={() => setTab('subject')} className={`tab-button ${tab === 'subject' ? 'active' : ''}`}>
          Subject-wise
        </button>
        <button onClick={() => setTab('monthly')} className={`tab-button ${tab === 'monthly' ? 'active' : ''}`}>
          Monthly
        </button>
        <button onClick={() => setTab('daily')} className={`tab-button ${tab === 'daily' ? 'active' : ''}`}>
          Day-by-day
        </button>
        <button onClick={() => fetchAttendance(false)} className="refresh-button">
          🔄 Refresh
        </button>
      </div>
      {attendanceLoading ? (
        <div className="loading-container">Loading attendance...</div>
      ) : attendanceError ? (
        <div className="error-container">Error: {attendanceError}</div>
      ) : !attendanceSummary || Object.keys(attendanceSummary).length === 0 ? (
        <div className="no-data-container">No attendance records found.</div>
      ) : (
        <div className="tab-content">
          <div>
            {tab === 'overall' && (
              <div className="overall-stats">
                <div className="stat-card">
                  <div className="stat-label">Days Counted</div>
                  <div className="stat-value">{attendanceSummary.total}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Total Periods Present</div>
                  <div className="stat-value">{attendanceSummary.present}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Attendance Percentage</div>
                  <div className="attendance-percentage" style={{ color: getColor(attendanceSummary.percentage) }}>
                    {attendanceSummary.percentage.toFixed(2)}%
                  </div>
                </div>
              </div>
            )}
            {tab === 'subject' && (
              <div>
                <h3 style={{ marginBottom: '1rem', color: '#1f2937', fontSize: '1.5rem' }}>Subject-wise Attendance</h3>
                <table className="attendance-table">
                  <thead>
                    <tr>
                      <th>Subject</th>
                      <th>Present</th>
                      <th>Total</th>
                      <th>Attendance %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(attendanceSummary.subjectSummary).map(([subject, s]) => (
                      <tr key={subject}>
                        <td>{subject}</td>
                        <td>{s.present}</td>
                        <td>{s.total}</td>
                        <td className="percentage-cell" style={{ color: getColor(s.percentage) }}>
                          {s.percentage.toFixed(2)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {tab === 'monthly' && (
              <div>
                <h3 style={{ marginBottom: '1rem', color: '#1f2937', fontSize: '1.5rem' }}>Monthly Attendance (average of daily %)</h3>
                <table className="attendance-table">
                  <thead>
                    <tr>
                      <th>Month</th>
                      <th>Avg Attendance %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(attendanceSummary.monthlySummary).map(([month, m]) => (
                      <tr key={month}>
                        <td>{month}</td>
                        <td className="percentage-cell" style={{ color: getColor(m.percentage) }}>
                          {m.percentage.toFixed(2)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {tab === 'daily' && (
              <div>
                <h3 style={{ marginBottom: '1rem', color: '#1f2937', fontSize: '1.5rem' }}>Day-by-day Attendance</h3>
                <table className="attendance-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Present</th>
                      <th>Total</th>
                      <th>Attendance %</th>
                      <th>Periods</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(attendanceSummary.dailySummary).map(([date, d]) => (
                      <tr key={date}>
                        <td>{date}</td>
                        <td>{d.present}</td>
                        <td>{d.total}</td>
                        <td className="percentage-cell" style={{ color: getColor(d.percentage) }}>
                          {d.percentage.toFixed(2)}%
                        </td>
                        <td>
                          {d.periods.map((p, idx) => (
                            <span key={idx} className="period-item">
                              {p.subject} (P{p.period}): 
                              <span className={p.status === 'Present' ? 'status-present' : 'status-absent'}>
                                {p.status}
                              </span>
                            </span>
                          ))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentAttendancePage;
