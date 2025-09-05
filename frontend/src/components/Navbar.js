import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { 
  Menu, 
  X, 
  User, 
  LogOut, 
  Calendar,
  Settings
} from 'lucide-react';
import './Navbar.css';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);

  // Detect if on a dashboard page
  const isDashboardPage =
    location.pathname.startsWith('/dashboard') ||
    location.pathname.startsWith('/admin/dashboard') ||
    location.pathname.startsWith('/student/dashboard') ||
    location.pathname.startsWith('/faculty/dashboard');

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const getRoleDisplay = (role) => {
    switch (role) {
      case 'admin':
        return { text: 'Administrator', color: 'text-purple-600' };
      case 'faculty':
        return { text: 'Faculty', color: 'text-green-600' };
      case 'student':
        return { text: 'Student', color: 'text-blue-600' };
      default:
        return { text: 'User', color: 'text-gray-600' };
    }
  };

  const roleInfo = user ? getRoleDisplay(user.role) : null;

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <div className="navbar-content">
          {/* Logo */}
          <Link to="/" className="navbar-logo">
            <motion.div
              whileHover={{ scale: 1.05 }}
              className="navbar-logo-icon"
            >
              <Calendar className="w-5 h-5 text-white" />
            </motion.div>
            <span className="navbar-logo-text">
              Timetable
            </span>
          </Link>

          {/* Desktop Menu */}
          <div className="navbar-desktop-menu">
            {user ? (
              <>
                <Link 
                  to="/dashboard" 
                  className="navbar-link"
                  style={isDashboardPage ? { pointerEvents: 'none', opacity: 0.5 } : {}}
                  tabIndex={isDashboardPage ? -1 : 0}
                >
                  Dashboard
                </Link>
                <div className="navbar-user-info">
                  <div className="navbar-user-badge">
                    <User className="w-4 h-4 text-gray-600" />
                    <span className="navbar-user-name">{user.name}</span>
                    <span className={`navbar-user-role ${user.role}`}>
                      {roleInfo.text}
                    </span>
                  </div>
                  <Link
                    to="/settings"
                    className="navbar-button navbar-button-outline"
                  >
                    <Settings className="w-4 h-4" />
                    Settings
                  </Link>
                  {user && (
                    <button
                      onClick={handleLogout}
                      className="navbar-button navbar-button-danger navbar-logout-button"
                    >
                      <LogOut className="w-4 h-4" />
                      Logout
                    </button>
                  )}
                </div>
              </>
            ) : (
              <div className="navbar-user-info">
                <Link 
                  to="/login" 
                  className="navbar-button navbar-button-outline"
                >
                  Login
                </Link>
                <Link 
                  to="/register" 
                  className="navbar-button navbar-button-primary"
                >
                  Register
                </Link>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="navbar-right-section">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="navbar-mobile-button"
            >
              {isOpen ? <X className="w-5 h-5 text-gray-700" /> : <Menu className="w-5 h-5 text-gray-700" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="navbar-mobile-menu"
          >
            <div className="navbar-mobile-content">
              {user ? (
                <>
                  <Link 
                    to="/dashboard" 
                    className="navbar-mobile-link"
                    onClick={() => setIsOpen(false)}
                    style={isDashboardPage ? { pointerEvents: 'none', opacity: 0.5 } : {}}
                    tabIndex={isDashboardPage ? -1 : 0}
                  >
                    <Calendar className="w-5 h-5" />
                    <span>Dashboard</span>
                  </Link>
                  <div className="navbar-mobile-user-section">
                    <div className="navbar-mobile-user-badge">
                      <User className="w-4 h-4 text-gray-600" />
                      <span className="navbar-user-name">{user.name}</span>
                      <span className={`navbar-user-role ${user.role}`}>
                        {roleInfo.text}
                      </span>
                    </div>
                    <div className="navbar-mobile-buttons">
                      <Link
                        to="/settings"
                        className="navbar-button navbar-button-outline navbar-mobile-button-full"
                        onClick={() => setIsOpen(false)}
                      >
                        <Settings className="w-4 h-4 mr-2" />
                        Settings
                      </Link>
                      <button
                        onClick={() => {
                          handleLogout();
                          setIsOpen(false);
                        }}
                        className="navbar-button navbar-button-danger navbar-mobile-button-full"
                      >
                        <LogOut className="w-4 h-4 mr-2" />
                        Logout
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="navbar-mobile-buttons">
                  <Link 
                    to="/login" 
                    className="navbar-button navbar-button-outline navbar-mobile-button-full"
                    onClick={() => setIsOpen(false)}
                  >
                    Login
                  </Link>
                  <Link 
                    to="/register" 
                    className="navbar-button navbar-button-primary navbar-mobile-button-full"
                    onClick={() => setIsOpen(false)}
                  >
                    Register
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </div>
    </nav>
  );
};

export default Navbar; 