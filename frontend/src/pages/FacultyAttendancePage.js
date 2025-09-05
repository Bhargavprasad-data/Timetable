import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import './FacultyAttendancePage.css';
import { useLocation } from 'react-router-dom';


const FacultyAttendancePage = () => {
  const { user } = useAuth();
  const location = useLocation();
  const slotFromNav = location.state?.slot;
  const [todaySlots, setTodaySlots] = useState([]);
  const [selectedSlotKey, setSelectedSlotKey] = useState(slotFromNav ? `${slotFromNav.day || ''}_${slotFromNav.period || ''}_${slotFromNav.section || ''}` : null);
  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [submitMsg, setSubmitMsg] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [editMode, setEditMode] = useState(false); // false by default
  const [attendanceSummaries, setAttendanceSummaries] = useState({}); // { studentId: summary }
  const [fixMode, setFixMode] = useState(false);
  const [fixType, setFixType] = useState(null); // 'Present' or 'Absent'
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]); // Default to today
  const [timetable, setTimetable] = useState(null); // Store full timetable
  const [filteredSlots, setFilteredSlots] = useState([]); // Slots for selected date's day


  // On initial load, set editMode to false
  useEffect(() => {
    setEditMode(false);
  }, []);

  // Debug: Monitor state changes
  useEffect(() => {
    console.log('📊 State update - submitted:', submitted, 'summaries count:', Object.keys(attendanceSummaries).length);
  }, [submitted, attendanceSummaries]);

  // Get today's day string
  const getTodayDay = () => {
    return new Date().toLocaleString('en-US', { weekday: 'long' }).toLowerCase();
  };

  // Helper to extract subject name (removes any prefix like 'A – ')
  const getSubjectName = (subject) => {
    if (!subject) return '';
    // Remove any leading section/label prefix (e.g., 'A – ')
    return subject.split('–').map(s => s.trim()).pop();
  };

  // Helper to get day string from a date (e.g., 'monday')
  const getDayString = (dateStr) => {
    return new Date(dateStr).toLocaleString('en-US', { weekday: 'long' }).toLowerCase();
  };

  // Helper to check if a date is in the future (date only)
  const isFutureDate = (dateStr) => {
    const today = new Date();
    const todayDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const selected = new Date(dateStr);
    const selectedDate = new Date(selected.getFullYear(), selected.getMonth(), selected.getDate());
    return selectedDate > todayDate;
  };

  // Fetch faculty timetable on mount
  useEffect(() => {
    if (slotFromNav) {
      setLoading(false);
      return;
    }
    const fetchTimetable = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get('/faculty/my-timetable');
        setTimetable(res.data.timetable);
      } catch (err) {
        setError('Error fetching timetable: ' + (err.response?.data?.error || err.message));
      } finally {
        setLoading(false);
      }
    };
    if (user && user.role === 'faculty') fetchTimetable();
  }, [user, slotFromNav]);

  // Update filteredSlots whenever timetable or selectedDate changes
  useEffect(() => {
    if (!timetable || slotFromNav) return;
    const day = getDayString(selectedDate);
    const slots = timetable?.timetable?.[day] || [];
    const filtered = slots.filter(slot => slot && slot.subject && !slot.isLunch);
    setFilteredSlots(filtered);
  }, [timetable, selectedDate, slotFromNav]);

  // In fetchStudents, update slot selection logic
  const fetchStudents = async () => {
    let slot = null;
    if (slotFromNav) {
      slot = slotFromNav;
      // Set the selected slot key for consistency
      setSelectedSlotKey(`${slotFromNav.day || getDayString(selectedDate)}_${slotFromNav.period}_${slotFromNav.section}`);
    } else if (selectedSlotKey) {
      slot = filteredSlots.find(s => `${getDayString(selectedDate)}_${s.period}_${s.section}` === selectedSlotKey);
    }
    if (!slot) return;
    setLoading(true);
    setError(null);
    setStudents([]);
    setAttendance({});
    setSubmitMsg('');
    setSubmitted(false);
    setEditMode(false); // Always reset to false after fetching students
    setFixMode(false);
    setFixType(null);
    try {
      console.log('🔍 Fetching students for slot:', {
        department: slot.department,
        year: slot.year,
        semester: slot.semester,
        section: slot.section
      });
      
      const params = {
        department: slot.department,
        year: slot.year,
        semester: slot.semester,
        section: slot.section
      };
      
      const studentsRes = await api.get('/attendance/students-for-slot', { params });
      console.log('✅ Students fetched:', studentsRes.data.length, 'students');
      console.log('✅ Students data:', studentsRes.data);
      
      setStudents(studentsRes.data);
      
      if (studentsRes.data.length === 0) {
        setError(`No students found for ${slot.department} ${slot.year}-${slot.semester} ${slot.section}. Please check if students are registered for this class.`);
      } else {
        setError(null);
      }
      
      // Default: none checked
      const initial = {};
      studentsRes.data.forEach(s => { initial[s._id] = ''; });
      setAttendance(initial);
    } catch (err) {
      console.error('❌ Error fetching students:', err);
      console.error('❌ Error response:', err.response?.data);
      setError('Error fetching students: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  // Call fetchStudents when dependencies change
  useEffect(() => {
    if (slotFromNav || selectedSlotKey) {
      fetchStudents();
    }
    // eslint-disable-next-line
  }, [slotFromNav, selectedSlotKey]);

  // Add polling for live updates every 15 seconds
  useEffect(() => {
    if (!slotFromNav && !selectedSlotKey) return;
    
    const interval = setInterval(() => {
      if (slotFromNav || selectedSlotKey) {
        console.log('🔄 Polling for attendance updates...');
        fetchStudents();
      }
    }, 15000);
    
    return () => clearInterval(interval);
  }, [slotFromNav, selectedSlotKey]);

  // After submit, set editMode to false
  const handleSubmit = async (slot) => {
    console.log('🚀 Starting attendance submission...');
    console.log('📋 Slot data:', slot);
    console.log('📋 Slot period:', slot.period);
    console.log('📋 Slot day:', slot.day);
    console.log('👥 Students:', students);
    console.log('📊 Attendance data:', attendance);
    
    setSubmitMsg('');
    const records = students.map(s => {
      const record = {
        studentId: s._id,
        facultyId: user._id, // Always use MongoDB ObjectId for facultyId
        subject: getSubjectName(slot.subject),
        date: new Date(selectedDate), // Use selected date instead of current date
        period: slot.period,
        status: attendance[s._id] === 'Present' ? 'Present' : 'Absent',
        department: slot.department,
        year: slot.year,
        semester: slot.semester,
        section: slot.section
      };
      console.log(`📝 Record for ${s.name}:`, record);
      return record;
    });
    
    console.log('📤 Sending records to backend:', records);
    try {
      await api.post('/attendance/mark', { records });
      setSubmitMsg('Attendance marked successfully!');
      setSubmitted(true);
      console.log('✅ Attendance submitted, setting submitted=true');
      setEditMode(false); // Always set to false after submit
      setFixMode(false);
      setTimeout(() => setSubmitMsg(''), 2000);
      // Fetch attendance summaries for each student
      const summaries = {};
      console.log('📊 Fetching attendance summaries for students...');
      await Promise.all(students.map(async (student) => {
        try {
          const res = await api.get(`/attendance/student-summary/${student._id}`);
          summaries[student._id] = res.data;
          console.log(`✅ Summary for ${student.name}:`, res.data);
        } catch (error) {
          console.error(`❌ Error fetching summary for ${student.name}:`, error);
          // Set a default summary structure for failed requests
          summaries[student._id] = {
            total: 0,
            present: 0,
            percentage: 0,
            dailySummary: {},
            subjectSummary: {},
            monthlySummary: {},
            records: []
          };
        }
      }));
      console.log('📊 All summaries:', summaries);
      setAttendanceSummaries(summaries);
    } catch (err) {
      console.error('❌ Error submitting attendance:', err);
      console.error('❌ Error response:', err.response?.data);
      
      if (err.response && err.response.data) {
        const errorData = err.response.data;
        console.log('📊 Error details:', errorData);
        
        if (errorData.message) {
          setSubmitMsg('Error: ' + errorData.message);
        } else {
          setSubmitMsg('Error marking attendance: ' + (errorData.error || err.message));
        }
      } else {
        setSubmitMsg('Error marking attendance: ' + (err.response?.data?.error || err.message));
      }
    }
  };  

  // Fix button logic
  const handleFix = () => {
    setEditMode(true);
    setFixMode(true);
    // Determine which type is selected for at least one student
    const presentCount = students.filter(s => attendance[s._id] === 'Present').length;
    const absentCount = students.filter(s => attendance[s._id] === 'Absent').length;
    let newAttendance = { ...attendance };
    if (absentCount > 0) {
      // If any are Absent, set all unmarked to Present
      students.forEach(s => {
        if (!newAttendance[s._id]) newAttendance[s._id] = 'Present';
      });
      setFixType('Absent');
    } else if (presentCount > 0) {
      // If any are Present, set all unmarked to Absent
      students.forEach(s => {
        if (!newAttendance[s._id]) newAttendance[s._id] = 'Absent';
      });
      setFixType('Present');
    }
    setAttendance(newAttendance);
  };

  const handleEdit = () => {
    setEditMode(true);
    setFixMode(false);
    setFixType(null);
  };



  // Main attendance page UI
  return (
    <div style={{ padding: '2.5rem 0 0 0', marginTop: '64px' }}>
      {/* Attendance/timetable UI below, unchanged */}
      <h2 style={{ fontWeight: 700, fontSize: '2.2rem', marginBottom: 24 }}>
        {slotFromNav ? `Mark Attendance - ${slotFromNav.subject}` : 'Mark Attendance for Selected Day'}
      </h2>
      {isFutureDate(selectedDate) ? (
        <div className="msg error" style={{ color: '#e53e3e', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '1.2em', textAlign: 'center', fontWeight: 600, fontSize: '1.15em', margin: '40px 0' }}>
          ❌ You cannot mark attendance for future dates. Please select today or a previous day.
        </div>
      ) : loading ? (
        <div>Loading timetable or students...</div>
      ) : error ? (
        <div className="msg error">{error}</div>
      ) : (slotFromNav || filteredSlots.length > 0) ? (
        <>
          {/* Slot selection UI */}
          {!slotFromNav && (
            <div style={{ marginBottom: 32 }}>
              <div style={{ fontWeight: 600, fontSize: '1.15em', marginBottom: 12 }}>Select a class slot for {getDayString(selectedDate).charAt(0).toUpperCase() + getDayString(selectedDate).slice(1)}:</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
                {filteredSlots.map(slot => {
                  const slotKey = `${getDayString(selectedDate)}_${slot.period}_${slot.section}`;
                  return (
                    <div
                      key={slotKey}
                      onClick={() => setSelectedSlotKey(slotKey)}
                      style={{ cursor: 'pointer', marginBottom: 10, padding: 12, border: selectedSlotKey === slotKey ? '2px solid #2563eb' : '1px solid #ccc', borderRadius: 8, fontWeight: 600, fontSize: '1.08em', background: selectedSlotKey === slotKey ? '#f0f7ff' : '#fff' }}
                    >
                      <strong>Period {slot.period}:</strong> {getSubjectName(slot.subject)} | Section: {slot.section} | Dept: {slot.department} | Year: {slot.year}, Sem: {slot.semester}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          {slotFromNav ? (
            <div className="slot-list" style={{ marginBottom: 24 }}>
              <div
                className="slot-list-item selected"
                style={{ cursor: 'default', marginBottom: 10, padding: 12, border: '2px solid #2563eb', borderRadius: 8, fontWeight: 600, fontSize: '1.08em', background: '#f0f7ff' }}
              >
                <strong>Period {slotFromNav.period}:</strong> {getSubjectName(slotFromNav.subject)} | Section: {slotFromNav.section} | Dept: {slotFromNav.department} | Year: {slotFromNav.year}, Sem: {slotFromNav.semester}
                {slotFromNav.room && <span style={{ color: '#059669', marginLeft: 10 }}>| Room: {slotFromNav.room}</span>}
              </div>
            </div>
          ) : (
            <div className="slot-list" style={{ marginBottom: 24 }}>
              {filteredSlots.map(slot => {
                const slotKey = `${getDayString(selectedDate)}_${slot.period}_${slot.section}`;
                return (
                  <div
                    key={slotKey}
                    className={`slot-list-item${selectedSlotKey === slotKey ? ' selected' : ''}`}
                    onClick={() => setSelectedSlotKey(slotKey)}
                    style={{ cursor: 'pointer', marginBottom: 10, padding: 12, border: selectedSlotKey === slotKey ? '2px solid #2563eb' : '1px solid #ccc', borderRadius: 8, fontWeight: 600, fontSize: '1.08em', background: selectedSlotKey === slotKey ? '#f0f7ff' : '#fff' }}
                  >
                    <strong>Period {slot.period}:</strong> {getSubjectName(slot.subject)} | Section: {slot.section} | Dept: {slot.department} | Year: {slot.year}, Sem: {slot.semester}
                  </div>
                );
              })}
            </div>
          )}
                      {(selectedSlotKey || slotFromNav) && (
            <div className="slot-block" style={{ marginTop: 32 }}>
              {loading ? (
                <div className="msg" style={{ color: '#2563eb', textAlign: 'center', padding: '40px', fontSize: '1.1em' }}>
                  🔄 Loading students for this class...
                </div>
              ) : error ? (
                <div className="msg" style={{ color: '#dc2626', textAlign: 'center', padding: '20px', background: '#fef2f2', borderRadius: '8px', border: '1px solid #fecaca' }}>
                  ❌ {error}
                </div>
              ) : students.length === 0 ? (
                <div className="msg" style={{ color: '#6b7280', textAlign: 'center', padding: '40px', background: '#f9fafb', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
                  📚 No students found for {slotFromNav?.department || 'this'} {slotFromNav?.year || ''}-{slotFromNav?.semester || ''} {slotFromNav?.section || ''}
                  <br />
                  <small>Please ensure students are registered for this class.</small>
                </div>
              ) : (
                <>
                  <div className="msg" style={{ color: '#059669', textAlign: 'center', padding: '16px', background: '#f0fdf4', borderRadius: '8px', border: '1px solid #bbf7d0', marginBottom: '20px' }}>
                    ✅ Found {students.length} student{students.length !== 1 ? 's' : ''} for {slotFromNav?.department || 'this'} {slotFromNav?.year || ''}-{slotFromNav?.semester || ''} {slotFromNav?.section || ''}
                  </div>
                  
                  <form onSubmit={e => { 
                    e.preventDefault(); 
                    let slotToSubmit = slotFromNav || filteredSlots.find(s => `${getDayString(selectedDate)}_${s.period}_${s.section}` === selectedSlotKey);
                    
                    // Ensure the slot has the correct day property
                    if (slotToSubmit && !slotToSubmit.day) {
                      slotToSubmit = { ...slotToSubmit, day: getDayString(selectedDate) };
                    }
                    
                    console.log('📋 Final slot to submit:', slotToSubmit);
                    handleSubmit(slotToSubmit); 
                  }}>
                  
                  {/* Date Selection */}
                  <div style={{ marginBottom: 24, background: '#f0f7ff', padding: '20px', borderRadius: '12px', border: '1px solid #bfdbfe' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
                      <label style={{ fontWeight: 600, color: '#1e40af', fontSize: '1.1em' }}>
                        📅 Select Date for Attendance:
                      </label>
                      <input
                        type="date"
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                        max={new Date().toISOString().split('T')[0]} // Cannot select future dates
                        style={{
                          padding: '10px 16px',
                          border: '2px solid #bfdbfe',
                          borderRadius: '8px',
                          fontSize: '1em',
                          fontWeight: 500,
                          color: '#1e40af',
                          background: '#fff'
                        }}
                      />
                      <div style={{ fontSize: '0.9em', color: '#6b7280', fontStyle: 'italic' }}>
                        ✅ Can mark attendance for current day and previous days
                        <br />
                        ❌ Cannot mark attendance for future days
                      </div>
                    </div>
                  </div>
                  
                  <div className="students-list" style={{ background: '#f9fafb', borderRadius: 16, padding: 32 }}>
                    {students.map(student => (
                      <div key={student._id} className="student-row" style={{ display: 'flex', alignItems: 'center', gap: 32, background: '#fff', borderRadius: 10, padding: '18px 28px', boxShadow: '0 1px 8px rgba(0,0,0,0.04)', marginBottom: 18 }}>
                        <label style={{ marginRight: 18, display: 'flex', alignItems: 'center', gap: 8, fontWeight: 500 }}>
                          <input
                            type="checkbox"
                            checked={attendance[student._id] === 'Present'}
                            disabled={submitted && !editMode || (fixMode && fixType === 'Absent' && attendance[student._id] !== 'Present')}
                            onChange={() => setAttendance(a => ({ ...a, [student._id]: 'Present' }))}
                            style={{ width: 20, height: 20, accentColor: '#059669' }}
                          /> Present
                        </label>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 500 }}>
                          <input
                            type="checkbox"
                            checked={attendance[student._id] === 'Absent'}
                            disabled={submitted && !editMode || (fixMode && fixType === 'Present' && attendance[student._id] !== 'Absent')}
                            onChange={() => setAttendance(a => ({ ...a, [student._id]: 'Absent' }))}
                            style={{ width: 20, height: 20, accentColor: '#dc2626' }}
                          /> Absent
                        </label>
                        <span style={{ marginLeft: 'auto', fontWeight: 600, fontSize: '1.1em', color: '#222' }}>{student.name}</span>
                        {/* Attendance summary after submit */}
                        {submitted && attendanceSummaries[student._id] && (
                          <div style={{ marginLeft: 32, fontSize: '0.9em', color: '#2563eb', minWidth: 160, background: '#f0f7ff', padding: '8px 12px', borderRadius: '6px', border: '1px solid #bfdbfe' }}>
                            <div style={{ fontWeight: 600, marginBottom: '4px', color: '#1e40af' }}>Attendance Summary:</div>
                            <div><b>Overall:</b> {attendanceSummaries[student._id].percentage?.toFixed(1) || 0}%</div>
                            <div><b>Monthly:</b> {Object.values(attendanceSummaries[student._id].monthlySummary || {}).slice(-1)[0]?.percentage?.toFixed(1) || 0}%</div>
                            <div><b>Today:</b> {attendanceSummaries[student._id].dailySummary && Object.entries(attendanceSummaries[student._id].dailySummary).slice(-1)[0]?.[1]?.present || 0}/{attendanceSummaries[student._id].dailySummary && Object.entries(attendanceSummaries[student._id].dailySummary).slice(-1)[0]?.[1]?.total || 0}</div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                  {/* Button Row */}
                  <div className="attendance-bottom-buttons" style={{ display: 'flex', gap: 20, marginTop: 24, marginBottom: 48 }}>
                    {(!editMode) && (
                      <>
                        <button type="button" className="edit-btn" style={{ background: '#fff', color: '#7c3aed', fontWeight: 700, border: '2px solid #7c3aed', borderRadius: 10, padding: '14px 32px', cursor: 'pointer' }} onClick={handleEdit}>Edit</button>
                        <button type="button" className="edit-btn" style={{ background: '#fff', color: '#059669', fontWeight: 700, border: '2px solid #059669', borderRadius: 10, padding: '14px 32px', cursor: 'pointer' }} onClick={handleFix}>Fix</button>
                      </>
                    )}
                    {(editMode) && (
                      <button type="submit" className="submit-btn" style={{ background: 'linear-gradient(90deg,#2563eb,#7c3aed)', color: '#fff', fontWeight: 700, fontSize: '1.15em', border: 'none', borderRadius: 10, padding: '14px 40px', boxShadow: '0 2px 8px rgba(124,60,237,0.08)', cursor: submitted && !editMode ? 'not-allowed' : 'pointer', transition: 'background 0.2s' }}>
                        Submit Attendance
                      </button>
                    )}
                    {submitted && !editMode && <span className="msg success" style={{ marginLeft: 24, color: '#059669', fontWeight: 600, fontSize: '1.1em' }}>Attendance submitted</span>}
                  </div>
                </form>
                </>
              )}
              {submitMsg && <div className={`msg${submitMsg.startsWith('Error') ? ' error' : ' success'}`} style={{ marginTop: 24 }}>{submitMsg}</div>}
            </div>
          )}
        </>
      ) : (
        <div className="msg" style={{ color: 'gray' }}>No classes available for attendance marking.</div>
      )}
    </div>
  );
};

export default FacultyAttendancePage; 