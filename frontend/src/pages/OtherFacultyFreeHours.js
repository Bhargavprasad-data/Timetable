import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import './OtherFacultyFreeHours.css';
import { TimetableGrid } from './TimetableView';
import './TimetableView.css';
import TimetableNotification from '../components/TimetableNotification';

const OtherFacultyFreeHours = () => {
  const { user } = useAuth();
  const [allFaculty, setAllFaculty] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [departments, setDepartments] = useState([]);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [mainTimetable, setMainTimetable] = useState(null);
  const [mainTimetableLoading, setMainTimetableLoading] = useState(true);
  const [mainTimetableError, setMainTimetableError] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Fetch all faculty free hours
      const facultyRes = await api.get('/faculty/all-faculty-free-hours');
      console.log('📊 All faculty free hours response:', facultyRes.data);
      
      if (facultyRes.data.facultyFreeHours) {
        // Debug: Log each faculty's data
        facultyRes.data.facultyFreeHours.forEach(faculty => {
          console.log(`👨‍🏫 Faculty: ${faculty.facultyName}`, {
            freeHours: faculty.freeHours,
            teachingHours: faculty.teachingHours,
            hasTimetable: !!faculty.timetable,
            timetableDays: faculty.timetable ? Object.keys(faculty.timetable) : []
          });
        });
      }
      
      setAllFaculty(facultyRes.data.facultyFreeHours || []);
      setLastUpdated(new Date());
      
      // Extract unique departments
      const deptSet = new Set();
      (facultyRes.data.facultyFreeHours || []).forEach(f => {
        if (f.departments && f.departments.length > 0) {
          f.departments.forEach(dept => deptSet.add(dept));
        } else if (f.department) {
          deptSet.add(f.department);
        }
      });
      setDepartments(Array.from(deptSet).sort());
      
    } catch (err) {
      setError('Failed to fetch faculty data: ' + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    
    // Set up polling for real-time updates every 15 seconds (increased frequency)
    const interval = setInterval(fetchData, 15000);
    
    return () => clearInterval(interval);
  }, [fetchData]);

  // Fetch main faculty timetable
  useEffect(() => {
    const fetchMainTimetable = async () => {
      try {
        setMainTimetableLoading(true);
        setMainTimetableError(null);
        const res = await api.get('/faculty/my-timetable');
        setMainTimetable(res.data.timetable);
      } catch (err) {
        setMainTimetableError('Failed to fetch your timetable: ' + (err.response?.data?.message || err.message));
      } finally {
        setMainTimetableLoading(false);
      }
    };
    fetchMainTimetable();
    
    // Set up polling for main timetable updates every 15 seconds
    const mainTimetableInterval = setInterval(fetchMainTimetable, 15000);
    
    return () => clearInterval(mainTimetableInterval);
  }, []);

  const handleManualRefresh = () => {
    fetchData();
  };

  // Add a function to force immediate refresh
  const handleForceRefresh = async () => {
    try {
      setLoading(true);
      await fetchData();
      // Also refresh main timetable
      const res = await api.get('/faculty/my-timetable');
      setMainTimetable(res.data.timetable);
    } catch (error) {
      console.error('Force refresh error:', error);
    } finally {
      setLoading(false);
    }
  };

  const getFreeHoursCount = (faculty) => {
    if (!faculty.timetable) return 0;
    
    // Use dynamic days from faculty timetable if available
    const days = faculty.days || ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
    
    let count = 0;
    days.forEach(day => {
      if (faculty.timetable[day]) {
        faculty.timetable[day].forEach(slot => {
          if (slot && slot.isFree && slot.subject === 'Free') count++;
        });
      }
    });
    
    // Debug logging
    console.log(`🔍 Faculty ${faculty.facultyName}: Calculated ${count} free hours`);
    return count;
  };

  const getTeachingHoursCount = (faculty) => {
    if (!faculty.timetable) return 0;
    
    // Use dynamic days from faculty timetable if available
    const days = faculty.days || ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
    
    let count = 0;
    days.forEach(day => {
      if (faculty.timetable[day]) {
        faculty.timetable[day].forEach(slot => {
          if (slot && !slot.isFree && slot.subject && slot.subject !== 'Free' && !slot.isLunch) count++;
        });
      }
    });
    
    // Debug logging
    console.log(`🔍 Faculty ${faculty.facultyName}: Calculated ${count} teaching hours`);
    return count;
  };

  // Filter out the logged-in user from the faculty list
  const filteredFaculty = allFaculty.filter(faculty => {
    // Remove the current user (by facultyId or email if available)
    if (user && (faculty.facultyId === user.facultyId || faculty.email === user.email)) {
      return false;
    }
    
    // Apply department filter
    if (selectedDepartment) {
      if (faculty.departments && faculty.departments.length > 0) {
        if (!faculty.departments.includes(selectedDepartment) && faculty.department !== selectedDepartment) {
          return false;
        }
      } else if (faculty.department !== selectedDepartment) {
        return false;
      }
    }
    
    return true;
  });

  // Dynamic days and time slots based on faculty data
  const getDynamicDays = () => {
    if (allFaculty.length === 0) {
      return ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
    }
    
    // Get days from the first faculty's timetable
    const firstFaculty = allFaculty.find(f => f.timetable);
    if (firstFaculty && firstFaculty.timetable) {
      // Use dynamic working days from timetable data like StudentDashboard
      const workingDaysPerWeek = firstFaculty.numberOfWorkingDays || 5;
      const allDays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
      return allDays.slice(0, workingDaysPerWeek);
    }
    
    return ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
  };

  const getDynamicTimeSlots = () => {
    if (allFaculty.length === 0) {
      return [
        '9:00-10:00',
        '10:00-11:00', 
        '11:00-12:00',
        '12:00-1:00',
        '1:00-2:00',
        '2:00-3:00',
        '3:00-4:00'
      ];
    }
    
    // Get periods from the first faculty's timetable
    const firstFaculty = allFaculty.find(f => f.timetable);
    if (firstFaculty && firstFaculty.timetable) {
      const availableDays = Object.keys(firstFaculty.timetable).filter(day => 
        firstFaculty.timetable[day] && Array.isArray(firstFaculty.timetable[day])
      );
      
      if (availableDays.length > 0) {
        const firstDay = availableDays[0];
        // Use dynamic logic like StudentDashboard: get periodsPerDay from timetable data
        const periodsPerDay = firstFaculty.numberOfPeriodsPerDay || 6;
        const totalSlotsPerDay = periodsPerDay + 1; // Match backend calculation
        console.log('📊 Other Faculty Free Hours periods per day:', periodsPerDay);
        console.log('📊 Other Faculty Free Hours total slots per day:', totalSlotsPerDay);
        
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
      }
    }
    
    return [
      '9:00-10:00',
      '10:00-11:00', 
      '11:00-12:00',
      '12:00-1:00',
      '1:00-2:00',
      '2:00-3:00',
      '3:00-4:00'
    ];
  };

  const days = getDynamicDays();
  const timeSlots = getDynamicTimeSlots();

  if (loading && allFaculty.length === 0) {
    return (
      <div className="other-faculty-container">
        <div className="loading-container">
          <div className="loading"></div>
          <p>Loading faculty data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="other-faculty-container">
        <div className="error-container">
          <h2>Error</h2>
          <p>{error}</p>
          <button onClick={handleManualRefresh} className="retry-button">
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="other-faculty-container">
      <TimetableNotification onRefresh={handleForceRefresh} />
      <div className="page-header">
        <h1>Other Faculty Free Hours & Timetables</h1>
        <p>View timetables and free hours of faculty from different departments</p>
        <div className="refresh-info">
          <button onClick={handleManualRefresh} className="refresh-button">
            🔄 Refresh Data
          </button>
          {lastUpdated && (
            <span className="last-updated">
              Last updated: {lastUpdated.toLocaleTimeString()}
            </span>
          )}
        </div>
      </div>

      <div className="controls-section">
        <div className="department-filter">
          <label htmlFor="department-select">Filter by Department:</label>
          <select 
            id="department-select"
            value={selectedDepartment} 
            onChange={(e) => setSelectedDepartment(e.target.value)}
            className="department-select"
          >
            <option value="">All Departments</option>
            {departments.map(dept => (
              <option key={dept} value={dept}>{dept}</option>
            ))}
          </select>
        </div>
        <button
          onClick={() => setSelectedDepartment('')}
          className="clear-filters-button"
        >
          Clear Filter
        </button>
      </div>

      <div className="content-grid">
        <div className="faculty-list-section">
          <h2>Faculty Members</h2>
          <div className="faculty-grid">
            {filteredFaculty.length === 0 ? (
              <div className="no-faculty">
                <p>No faculty found for the selected department.</p>
              </div>
            ) : (
              filteredFaculty.map(faculty => (
                <div key={faculty.facultyId} className="faculty-card wide-timetable">
                  <div className="faculty-header">
                    <div className="faculty-avatar">
                      {faculty.facultyName.charAt(0).toUpperCase()}
                    </div>
                    <div className="faculty-info">
                      <h3>{faculty.facultyName}</h3>
                      <p className="faculty-id">ID: {faculty.facultyId}</p>
                    </div>
                  </div>
                  <div className="faculty-stats">
                    <div className="stat">
                      <span className="stat-label">Free Hours:</span>
                      <span className="stat-value free">{getFreeHoursCount(faculty)}</span>
                    </div>
                    <div className="stat">
                      <span className="stat-label">Teaching Hours:</span>
                      <span className="stat-value teaching">{getTeachingHoursCount(faculty)}</span>
                    </div>
                  </div>
                  <div className="timetable-section wide-timetable-section">
                    <div className="timetable-header">
                      <h4>Timetable</h4>
                    </div>
                    <div className="wide-timetable-container" style={{overflowX: 'auto'}}>
                      {faculty.timetable ? (
                        <TimetableGrid
                          timetable={faculty}
                          days={days}
                          timeSlots={timeSlots}
                        />
                      ) : (
                        <div className="no-timetable"><p>No timetable found.</p></div>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default OtherFacultyFreeHours; 