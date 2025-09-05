import React, { useEffect, useState } from 'react';
import api from '../utils/api';
import { toast } from 'react-toastify';
import './AttendanceModal.css';

const AttendanceModal = ({ open, slot, user, onClose }) => {
  const [studentList, setStudentList] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [paramError, setParamError] = useState(null);

  useEffect(() => {
    if (open && slot) {
      console.log('DEBUG AttendanceModal slot:', slot);
      setAttendance({});
      setLoadingStudents(true);
      setParamError(null);
      // Validate year and semester
      const year = Number(slot.year);
      const semester = Number(slot.semester);
      if (!slot.department || !slot.section || isNaN(year) || isNaN(semester)) {
        setParamError('Missing or invalid department, year, semester, or section.');
        setLoadingStudents(false);
        return;
      }
      api.get('/attendance/students-for-slot', {
        params: {
          department: slot.department,
          year,
          semester,
          section: slot.section
        }
      }).then(res => {
        setStudentList(res.data);
        setLoadingStudents(false);
      }).catch(err => {
        setLoadingStudents(false);
        setParamError('Error fetching students: ' + (err.response?.data?.error || err.message));
        console.error('Error fetching students:', err);
      });
    }
  }, [open, slot]);

  if (!open || !slot) return null;

  return (
    <div className="attendance-modal">
      <div className="modal-content">
        <h2>Mark Attendance</h2>
        <p>
          {slot.subject} | {slot.section} | Dept: {slot.department} <br/>
          Year: {slot.year}, Sem: {slot.semester}
        </p>
        {paramError ? (
          <div className="text-red-600">{paramError}</div>
        ) : loadingStudents ? (
          <div>Loading students...</div>
        ) : (
          <form onSubmit={e => {
            e.preventDefault();
            const records = studentList.map(s => ({
              studentId: s._id,
              facultyId: user._id,
              subject: slot.subject,
              date: new Date(),
              period: slot.period,
              status: attendance[s._id] || 'Absent',
              department: slot.department,
              year: slot.year,
              semester: slot.semester,
              section: slot.section
            }));
            api.post('/attendance/mark', { records }).then(() => {
              toast.success('Attendance marked!');
              onClose();
            });
          }}>
            <div className="student-list">
              {studentList.map(student => (
                <div key={student._id} className="student-row">
                  <span>{student.name}</span>
                  <select
                    value={attendance[student._id] || 'Present'}
                    onChange={e => setAttendance(a => ({ ...a, [student._id]: e.target.value }))}
                  >
                    <option value="Present">Present</option>
                    <option value="Absent">Absent</option>
                    <option value="Late">Late</option>
                    <option value="Excused">Excused</option>
                  </select>
                </div>
              ))}
            </div>
            <button type="submit" className="save-slot-btn">Submit Attendance</button>
            <button type="button" className="cancel-slot-btn" onClick={onClose}>Cancel</button>
          </form>
        )}
      </div>
    </div>
  );
};

export default AttendanceModal;