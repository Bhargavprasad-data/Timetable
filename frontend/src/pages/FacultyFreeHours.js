import React, { useEffect, useState } from 'react';
import api from '../utils/api';
import { TimetableGrid } from './TimetableView';
import './TimetableView.css';
import './OtherFacultyFreeHours.css';

const FacultyFreeHours = () => {
  const [facultyFreeHours, setFacultyFreeHours] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dynamicDays, setDynamicDays] = useState(['monday', 'tuesday', 'wednesday', 'thursday', 'friday']);
  const [dynamicTimeSlots, setDynamicTimeSlots] = useState([
    '9:00-10:00',
    '10:00-11:00',
    '11:00-12:00',
    '12:00-1:00',
    '1:00-2:00',
    '2:00-3:00',
    '3:00-4:00'
  ]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await api.get('/faculty/all-faculty-free-hours');
        const facultyData = res.data.facultyFreeHours || [];
        setFacultyFreeHours(facultyData);
        
        // Extract dynamic parameters from the first faculty timetable
        if (facultyData.length > 0 && facultyData[0].timetable) {
          const firstFaculty = facultyData[0];
          
          // Get working days from timetable keys
          const availableDays = Object.keys(firstFaculty.timetable).filter(day => 
            firstFaculty.timetable[day] && Array.isArray(firstFaculty.timetable[day])
          );
          setDynamicDays(availableDays);
          
          // Get periods per day from the first day's data
          if (availableDays.length > 0) {
            const firstDay = availableDays[0];
            const periodsInDay = firstFaculty.timetable[firstDay].length;
            setDynamicTimeSlots(generateTimeSlots(periodsInDay));
          }
        }
      } catch (err) {
        setError('Failed to fetch faculty free hours');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
    
    // Set up polling for real-time updates every 15 seconds
    const interval = setInterval(fetchData, 15000);
    
    return () => clearInterval(interval);
  }, []);

  const generateTimeSlots = (periodsPerDay) => {
    const timeSlots = [];
    for (let i = 0; i < periodsPerDay; i++) {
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
      
      timeSlots.push(`${startHour}:00-${endHour}:00`);
    }
    return timeSlots;
  };

  if (loading) return <div>Loading...</div>;
  if (error) return <div style={{ color: 'red' }}>{error}</div>;

  const handleManualRefresh = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get('/faculty/all-faculty-free-hours');
      const facultyData = res.data.facultyFreeHours || [];
      setFacultyFreeHours(facultyData);
      
      // Update dynamic parameters
      if (facultyData.length > 0 && facultyData[0].timetable) {
        const firstFaculty = facultyData[0];
        const availableDays = Object.keys(firstFaculty.timetable).filter(day => 
          firstFaculty.timetable[day] && Array.isArray(firstFaculty.timetable[day])
        );
        setDynamicDays(availableDays);
        
        if (availableDays.length > 0) {
          const firstDay = availableDays[0];
          const periodsInDay = firstFaculty.timetable[firstDay].length;
          setDynamicTimeSlots(generateTimeSlots(periodsInDay));
        }
      }
    } catch (err) {
      setError('Failed to fetch faculty free hours');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: 32 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h2 style={{ fontWeight: 700, fontSize: '2rem', margin: 0 }}>Other Faculty Free Hours Timetables</h2>
        <button 
          onClick={handleManualRefresh}
          disabled={loading}
          style={{
            padding: '8px 16px',
            backgroundColor: '#2563eb',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: loading ? 'not-allowed' : 'pointer',
            fontSize: '14px'
          }}
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>
      {facultyFreeHours.length === 0 ? (
        <div>No faculty timetables found.</div>
      ) : (
        facultyFreeHours.map((f) => (
          <div key={f.facultyId} className="faculty-card wide-timetable" style={{ marginBottom: 40 }}>
            <h3 style={{ fontWeight: 600, fontSize: '1.2rem', marginBottom: 8 }}>
              Free Hours Timetable for <span style={{ color: '#2563eb' }}>{f.facultyName}</span>
            </h3>
            <div style={{ marginBottom: 8, color: '#555' }}>
              Faculty ID: {f.facultyId}
            </div>
            <div style={{ marginBottom: 8, color: '#555' }}>
              Total Free Hours: <b>{f.freeHours}</b>
            </div>
            <div className="wide-timetable-section">
              <div className="wide-timetable-container" style={{overflowX: 'auto'}}>
                {f.timetable ? (
                  <TimetableGrid
                    timetable={f}
                    days={dynamicDays}
                    timeSlots={dynamicTimeSlots}
                  />
                ) : (
                  <div>No timetable data available</div>
                )}
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
};

export default FacultyFreeHours;