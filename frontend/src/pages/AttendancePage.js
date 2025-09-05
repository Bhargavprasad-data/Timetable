import React from 'react';
import { useLocation } from 'react-router-dom';

function useQuery() {
  return new URLSearchParams(useLocation().search);
}

const AttendancePage = () => {
  const query = useQuery();
  const day = query.get('day');
  const period = query.get('period');
  const subject = query.get('subject');
  const section = query.get('section');
  const room = query.get('room');

  return (
    <div style={{ maxWidth: 600, margin: '2rem auto', padding: '2rem', background: '#fff', borderRadius: 12, boxShadow: '0 4px 16px rgba(0,0,0,0.07)' }}>
      <h2>Mark Attendance</h2>
      <div style={{ marginBottom: 16 }}>
        <strong>Day:</strong> {day}<br />
        <strong>Period:</strong> {period}<br />
        <strong>Subject:</strong> {subject}<br />
        <strong>Section:</strong> {section}<br />
        <strong>Room:</strong> {room}
      </div>
      {/* TODO: Add attendance marking form here */}
      <div style={{ color: '#888', fontStyle: 'italic' }}>
        Attendance form coming soon...
      </div>
    </div>
  );
};

export default AttendancePage; 