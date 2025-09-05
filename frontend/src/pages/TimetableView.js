import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Calendar,
  Clock,
  MapPin,
  User,
  BookOpen,
  ArrowLeft,
  Download
} from 'lucide-react';
import api from '../utils/api';
import './TimetableView.css';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import TimetablePDF from '../components/TimetablePDF';

const TimetableView = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [timetable, setTimetable] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Add state for editing slots
  const [editingSlot, setEditingSlot] = useState(null);
  const [newSubject, setNewSubject] = useState('');
  const [newFaculty, setNewFaculty] = useState('');
  const [newRoom, setNewRoom] = useState('');
  const [facultyList, setFacultyList] = useState([]);
  const [roomList, setRoomList] = useState([]);

  // Fetch faculty and room lists when editing
  useEffect(() => {
    if (editingSlot) {
      api.get('/admin/faculty').then(res => setFacultyList(res.data));
      api.get('/timetable/rooms').then(res => setRoomList(res.data));
    }
  }, [editingSlot]);

  // Handler to update a slot
  const handleUpdateSlot = async (day, period) => {
    if (!newSubject.trim() || !newFaculty.trim()) return;
    try {
      await api.patch('/timetable/update-slot', {
        timetableId: timetable._id,
        day,
        period: period + 1,
        subject: newSubject,
        faculty: newFaculty,
        room: newRoom
      });
      setEditingSlot(null);
      setNewSubject('');
      setNewFaculty('');
      setNewRoom('');
      fetchTimetable();
      toast.success('Slot updated!');
    } catch (error) {
      toast.error('Failed to update slot');
    }
  };

  const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
  const timeSlots = [
    '9:00-10:00',
    '10:00-11:00',
    '11:00-12:00',
    '12:00-1:00', // Lunch
    '1:00-2:00',
    '2:00-3:00',
    '3:00-4:00'
  ];

  // Dynamic days and time slots based on timetable data
  const getDynamicDays = () => {
    if (!timetable) return ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];

    const workingDaysPerWeek = timetable.numberOfWorkingDays || 5;
    const allDays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    return allDays.slice(0, workingDaysPerWeek);
  };

  const getDynamicTimeSlots = () => {
    if (!timetable) return timeSlots;

    const periodsPerDay = timetable.numberOfPeriodsPerDay || 7;
    const totalSlots = periodsPerDay + 1; // Including lunch slot
    const lunchIndex = Math.min(3, Math.floor(periodsPerDay / 2)); // Dynamic lunch index
    const slots = [];

    for (let i = 0; i < totalSlots; i++) {
      let startHour, endHour;

      if (i === lunchIndex) {
        // Lunch period
        startHour = 12;
        endHour = 1;
      } else if (i > lunchIndex) {
        // After lunch
        startHour = 1 + (i - lunchIndex - 1);
        endHour = startHour + 1;
      } else {
        // Before lunch
        startHour = 9 + i;
        endHour = startHour + 1;
      }

      slots.push(`${startHour}:00-${endHour}:00`);
    }

    return slots;
  };

  // PDF export handler
  const handleExportPDF = async () => {
    try {
      // Create a temporary container for PDF content
      const tempContainer = document.createElement('div');
      tempContainer.style.position = 'absolute';
      tempContainer.style.left = '-9999px';
      tempContainer.style.top = '-9999px';
      tempContainer.style.width = '1200px';
      tempContainer.style.background = '#fff';
      document.body.appendChild(tempContainer);

      // Render the PDF component to the temporary container
      const { createRoot } = await import('react-dom/client');
      const root = createRoot(tempContainer);
      
      await new Promise((resolve) => {
        root.render(React.createElement(TimetablePDF, { timetable }));
        // Wait for rendering to complete
        setTimeout(resolve, 100);
      });

      // Generate PDF from the temporary container
      const canvas = await html2canvas(tempContainer, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        width: 1200,
        height: tempContainer.scrollHeight
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({ 
        orientation: 'landscape', 
        unit: 'pt', 
        format: 'a4' 
      });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imgProps = pdf.getImageProperties(imgData);
      const pdfWidth = pageWidth;
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;

      // Handle multi-page PDFs if content is too tall
      if (pdfHeight > pageHeight) {
        const totalPages = Math.ceil(pdfHeight / pageHeight);
        for (let i = 0; i < totalPages; i++) {
          if (i > 0) pdf.addPage();
          const yOffset = -(i * pageHeight);
          pdf.addImage(imgData, 'PNG', 0, yOffset, pdfWidth, pdfHeight);
        }
      } else {
        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      }

      // Clean up
      root.unmount();
      document.body.removeChild(tempContainer);

      // Save PDF
      const fileName = `timetable_${timetable.department}_Year${timetable.year}_Sem${timetable.semester}_Sec${timetable.section}.pdf`;
      pdf.save(fileName);
      
      toast.success('PDF generated successfully!');
    } catch (error) {
      console.error('Error generating PDF:', error);
      toast.error('Failed to generate PDF');
    }
  };

  useEffect(() => {
    fetchTimetable();
  }, [id]);

  const fetchTimetable = async () => {
    try {
      setLoading(true);
      setError(null);

      console.log('🔍 Fetching timetable with ID:', id);

      const response = await api.get(`/timetable/${id}`);
      console.log('✅ Timetable response:', response.data);

      setTimetable(response.data);
    } catch (error) {
      console.error('❌ Failed to fetch timetable:', error);
      console.error('Error response:', error.response?.data);
      console.error('Status:', error.response?.status);

      setError(error.response?.data?.message || 'Failed to fetch timetable');

      if (error.response?.status === 401) {
        toast.error('Authentication failed. Please login again.');
      } else if (error.response?.status === 404) {
        toast.error('Timetable not found.');
      } else {
        toast.error(error.response?.data?.message || 'Failed to fetch timetable');
      }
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
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 text-xl mb-4">⚠️ {error}</div>
          <button
            onClick={fetchTimetable}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!timetable) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-gray-500 text-xl mb-4">No timetable available</div>
          <p className="text-gray-400">The requested timetable could not be found.</p>
        </div>
      </div>
    );
  }

  const isDark = typeof document !== 'undefined' && (document.body.classList.contains('dark') || document.body.getAttribute('data-theme') === 'dark');

  const darkStyle = isDark
    ? {
      color: '#fff !important',
      opacity: 1,
      filter: 'none',
      textShadow: 'none',
      mixBlendMode: 'normal',
      zIndex: 9999,
      background: 'transparent',
      position: 'relative'
    }
    : {};

  return (
    <div className="timetable-view">
      <div className="timetable-view-container">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="timetable-view-header"
        >
          <button
            onClick={() => navigate('/dashboard')}
            className="back-button"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Dashboard
          </button>
          <div className="header-content">
            <h1 className="timetable-title">
              {timetable.department} Year {timetable.year} Semester {timetable.semester} Section {timetable.section}
            </h1>
            <p className="timetable-meta">
              Generated by: {timetable.generatedBy?.name || 'Unknown'} |
              {new Date(timetable.createdAt || timetable.generatedAt).toLocaleDateString()} |
              {timetable.numberOfPeriodsPerDay || 7} periods per day |
              {timetable.numberOfWorkingDays || 5} working days
            </p>
          </div>
        </motion.div>

        {/* Timetable Display */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="timetable-display"
        >
          <div className="timetable-grid">
            {/* Time slots header */}
            <div className="time-header">
              <div className="time-slot-header">Time</div>
              {getDynamicDays().map(day => (
                <div key={day} className="day-header">
                  {day.charAt(0).toUpperCase() + day.slice(1)}
                </div>
              ))}
            </div>

            {/* Time slots */}
            {getDynamicTimeSlots().map((timeSlot, timeIndex) => (
              <div key={timeIndex} className="time-row">
                <div className="time-slot">
                  <Clock className="w-4 h-4" />
                  {timeSlot}
                </div>
                {getDynamicDays().map(day => {
                  // Use the slot directly from the timetable array
                  const slot = timetable.timetable[day] ? timetable.timetable[day][timeIndex] : null;
                  const isEditing = editingSlot && editingSlot.day === day && editingSlot.period === timeIndex;
                  return (
                    <div key={day} className={`timetable-slot ${slot ? (slot.isLunch ? 'lunch-break' : slot.subject ? 'has-class' : 'empty') : 'empty'}`}>
                      {slot && slot.isLunch ? (
                        <div className="lunch-info">
                          <div className="lunch-text">🍽️ Lunch Break</div>
                        </div>
                      ) : slot && slot.subject && slot.subject.trim().toLowerCase() !== 'free' ? (
                        <div className="class-info" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
                          <div className="subject-name" style={{
                            background: '#fff',
                            color: '#222',
                            padding: '2px 6px',
                            borderRadius: '4px',
                            display: 'inline-block',
                            fontWeight: 600,
                            boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
                            ...darkStyle
                          }}>{slot.subject}</div>
                          {slot.faculty && (
                            <div className="faculty-name" style={{
                              background: '#fff',
                              color: '#222',
                              padding: '2px 6px',
                              borderRadius: '4px',
                              display: 'inline-block',
                              fontWeight: 500,
                              marginTop: '2px',
                              boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
                              ...darkStyle
                            }}>
                              {Array.isArray(slot.faculty) ? slot.faculty.join(', ') : slot.faculty}
                            </div>
                          )}
                          {slot.room && (
                            <div className="timetable-slot-room">
                              <MapPin className="timetable-slot-icon" />
                              {slot.isLab && slot.labName ? `Lab: ${slot.labName}` : `Room: ${slot.room}`}
                            </div>
                          )}
                          {slot.isLab && (
                            <div className="lab-badge" style={{
                              background: '#ffd700',
                              color: '#000',
                              padding: '1px 4px',
                              borderRadius: '3px',
                              fontSize: '0.7em',
                              fontWeight: 'bold',
                              marginTop: '2px'
                            }}>
                              Lab
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="empty-slot">
                          <div className="empty-text">Free</div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          {/* Subject-Faculty-Room Table for Display */}
          <div style={{ 
            marginTop: '2rem', 
            border: '2px solid #ddd', 
            borderRadius: '12px', 
            padding: '1.5rem', 
            background: '#fff',
            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
          }}>
            <h3 style={{ 
              textAlign: 'center', 
              marginBottom: '1.5rem', 
              fontWeight: 'bold',
              fontSize: '1.2rem',
              color: '#333'
            }}>
              Subject - Faculty - Room/Lab Details
            </h3>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ 
                width: '100%', 
                borderCollapse: 'separate',
                borderSpacing: '0',
                border: '1px solid #ddd',
                borderRadius: '8px',
                overflow: 'hidden'
              }}>
                <thead>
                  <tr style={{ background: '#f8f9fa' }}>
                    <th style={{ 
                      border: '1px solid #ddd', 
                      padding: '12px', 
                      fontWeight: 'bold',
                      textAlign: 'center',
                      fontSize: '0.95rem'
                    }}>
                      Subject Name
                    </th>
                    <th style={{ 
                      border: '1px solid #ddd', 
                      padding: '12px', 
                      fontWeight: 'bold',
                      textAlign: 'center',
                      fontSize: '0.95rem'
                    }}>
                      Assigned Faculty Name
                    </th>
                    <th style={{ 
                      border: '1px solid #ddd', 
                      padding: '12px', 
                      fontWeight: 'bold',
                      textAlign: 'center',
                      fontSize: '0.95rem'
                    }}>
                      Room Number / Lab Name
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {(() => {
                    if (!timetable || !timetable.timetable) return null;
                    const uniqueRows = [];
                    const seen = new Set();
                    const days = Object.keys(timetable.timetable);
                    days.forEach(day => {
                      timetable.timetable[day]?.forEach(slot => {
                        if (slot && slot.subject && slot.subject.trim().toLowerCase() !== 'free' && !slot.isLunch) {
                          const faculty = Array.isArray(slot.faculty) ? slot.faculty.join(', ') : slot.faculty || '';
                          const room = slot.isLab && slot.labName ? slot.labName : slot.room || '';
                          const key = `${slot.subject}|${faculty}|${room}`;
                          if (!seen.has(key)) {
                            seen.add(key);
                            uniqueRows.push({ subject: slot.subject, faculty, room });
                          }
                        }
                      });
                    });
                    return uniqueRows.length > 0 ? uniqueRows.map((row, idx) => (
                      <tr key={idx} style={{ 
                        background: idx % 2 === 0 ? '#fff' : '#f8f9fa',
                        transition: 'background-color 0.2s'
                      }}>
                        <td style={{ 
                          border: '1px solid #ddd', 
                          padding: '10px',
                          textAlign: 'center',
                          fontSize: '0.9rem'
                        }}>
                          {row.subject}
                        </td>
                        <td style={{ 
                          border: '1px solid #ddd', 
                          padding: '10px',
                          textAlign: 'center',
                          fontSize: '0.9rem'
                        }}>
                          {row.faculty}
                        </td>
                        <td style={{ 
                          border: '1px solid #ddd', 
                          padding: '10px',
                          textAlign: 'center',
                          fontSize: '0.9rem'
                        }}>
                          {row.room}
                        </td>
                      </tr>
                    )) : (
                      <tr>
                        <td colSpan="3" style={{ 
                          textAlign: 'center', 
                          padding: '20px',
                          fontStyle: 'italic',
                          color: '#666'
                        }}>
                          No data available
                        </td>
                      </tr>
                    );
                  })()}
                </tbody>
              </table>
            </div>
            
            {/* Signature fields for display */}
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between',
              marginTop: '2rem',
              gap: '2rem'
            }}>
              <div style={{ 
                textAlign: 'center', 
                flex: 1,
                padding: '1rem',
                border: '1px dashed #ccc',
                borderRadius: '8px',
                background: '#f9f9f9'
              }}>
                <div style={{ 
                  borderTop: '2px solid #333', 
                  width: '70%', 
                  margin: '0 auto 10px auto', 
                  height: '2rem'
                }}></div>
                <div style={{ 
                  fontWeight: 'bold',
                  fontSize: '0.95rem',
                  color: '#333'
                }}>
                  HOD Signature
                </div>
              </div>
              <div style={{ 
                textAlign: 'center', 
                flex: 1,
                padding: '1rem',
                border: '1px dashed #ccc',
                borderRadius: '8px',
                background: '#f9f9f9'
              }}>
                <div style={{ 
                  borderTop: '2px solid #333', 
                  width: '70%', 
                  margin: '0 auto 10px auto', 
                  height: '2rem'
                }}></div>
                <div style={{ 
                  fontWeight: 'bold',
                  fontSize: '0.95rem',
                  color: '#333'
                }}>
                  Principal Signature
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="timetable-actions"
          >
            <button
              onClick={handleExportPDF}
              className="export-button"
            >
              <Download className="w-4 h-4 mr-2" />
              Save as PDF
            </button>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
};

// TimetableGrid component for reuse
export const TimetableGrid = ({ timetable, days, timeSlots, slotClick, slotRenderer }) => {
  const isDark = typeof document !== 'undefined' && (document.body.classList.contains('dark') || document.body.getAttribute('data-theme') === 'dark');

  // Check if timetable data is available
  if (!timetable || !timetable.timetable) {
    return (
      <div className="timetable-grid">
        <div className="no-timetable-message">
          <p>No timetable data available</p>
        </div>
      </div>
    );
  }

  return (
    <div className="timetable-grid">
      {/* Time slots header */}
      <div className="time-header">
        <div className="time-slot-header">Time</div>
        {days.map(day => (
          <div key={day} className="day-header">
            {day.charAt(0).toUpperCase() + day.slice(1)}
          </div>
        ))}
      </div>
      {/* Time slots */}
      {timeSlots.map((timeSlot, timeIndex) => (
        <div key={timeIndex} className="time-row">
          <div className="time-slot">
            <Clock className="w-4 h-4" />
            {timeSlot}
          </div>
          {days.map(day => {
            // Handle both Map and object timetable structures
            let slot = null;
            if (timetable?.timetable instanceof Map) {
              const daySlots = timetable.timetable.get(day);
              slot = daySlots ? daySlots[timeIndex] : null;
            } else {
              slot = timetable?.timetable?.[day]?.[timeIndex];
            }
            const isClass = slot && slot.subject && slot.subject.trim().toLowerCase() !== 'free' && !slot.isLunch;
            return (
              <div
                key={day}
                className={`timetable-slot ${slot ? (slot.isLunch ? 'lunch-break' : isClass ? 'has-class' : 'empty') : 'empty'}${isClass && slotClick ? ' clickable' : ''}`}
                onClick={isClass && slotClick ? () => slotClick(slot, day, timeIndex) : undefined}
                style={isClass && slotClick ? { cursor: 'pointer' } : {}}
              >
                {typeof slotRenderer === 'function'
                  ? slotRenderer(slot, timetable, day, timeIndex)
                  : slot && slot.isLunch ? (
                    <div className="lunch-info">
                      <div className="lunch-text">🍽️ Lunch Break</div>
                    </div>
                  ) : isClass ? (
                    <div className="class-info" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
                      <div className="subject-name" style={{
                        background: '#fff',
                        color: '#222',
                        padding: '2px 6px',
                        borderRadius: '4px',
                        display: 'inline-block',
                        fontWeight: 600,
                        boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
                        ...(isDark ? { color: '#222' } : {})
                      }}>{slot.subject}</div>
                      {slot.faculty && (
                        <div className="faculty-name" style={{
                          background: '#fff',
                          color: '#222',
                          padding: '2px 6px',
                          borderRadius: '4px',
                          display: 'inline-block',
                          fontWeight: 500,
                          marginTop: '2px',
                          boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
                          ...(isDark ? { color: '#222' } : {})
                        }}>
                          {Array.isArray(slot.faculty) ? slot.faculty.join(', ') : slot.faculty}
                        </div>
                      )}
                      {slot.isLab && (
                        <div className="lab-badge" style={{ background: '#fef3c7', color: '#92400e', padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 600, marginTop: '0.5rem', display: 'inline-block' }}>
                          Lab
                        </div>
                      )}
                      {slot.room && (
                        <div className="room-info" style={{ color: '#059669', fontSize: '0.75rem', fontWeight: 500 }}>
                          {slot.isLab && slot.labName ? `Lab: ${slot.labName}` : `Room: ${slot.room}`}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="free-slot timetable-slot">Free</div>
                  )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
};

export default TimetableView; 