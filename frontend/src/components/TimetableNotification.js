import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { Bell, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import './TimetableNotification.css';

const TimetableNotification = ({ onRefresh }) => {
  const { user } = useAuth();
  const [lastTimetableCount, setLastTimetableCount] = useState(0);
  const [isChecking, setIsChecking] = useState(false);

  const checkForNewTimetables = async () => {
    try {
      setIsChecking(true);
      const response = await api.get('/public/timetable-count');
      
      if (response.data.count > lastTimetableCount && lastTimetableCount > 0) {
        toast.info('🆕 New timetables are available! Click refresh to update.', {
          position: "top-right",
          autoClose: 5000,
          hideProgressBar: false,
          closeOnClick: true,
          pauseOnHover: true,
          draggable: true,
        });
      }
      
      setLastTimetableCount(response.data.count);
    } catch (error) {
      console.error('Error checking for new timetables:', error);
    } finally {
      setIsChecking(false);
    }
  };

  useEffect(() => {
    // Initial check
    checkForNewTimetables();
    
    // Set up periodic checking every 30 seconds
    const interval = setInterval(checkForNewTimetables, 30000);
    
    return () => clearInterval(interval);
  }, [lastTimetableCount]);

  return (
    <div className="timetable-notification">
      <button 
        onClick={onRefresh}
        className="refresh-button"
        disabled={isChecking}
      >
        {isChecking ? (
          <RefreshCw className="w-4 h-4 animate-spin" />
        ) : (
          <Bell className="w-4 h-4" />
        )}
        {isChecking ? 'Checking...' : 'Check for Updates'}
      </button>
    </div>
  );
};

export default TimetableNotification; 