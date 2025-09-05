import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useEffect } from 'react';

// Components
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import StudentDashboard from './pages/StudentDashboard';
import FacultyDashboard from './pages/FacultyDashboard';
import AdminDashboard from './pages/AdminDashboard';
import AdminManagement from './pages/AdminManagement';
import TimetableGeneration from './pages/TimetableGeneration';
import TimetableView from './pages/TimetableView';
import Settings from './pages/Settings';
import NotFound from './pages/NotFound';
import Navbar from './components/Navbar';
import Loading from './components/Loading';
import ErrorBoundary from './components/ErrorBoundary';
// Only import ProtectedRoute once
import ProtectedRoute from './components/ProtectedRoute';
import FacultyAttendancePage from './pages/FacultyAttendancePage';
import StudentAttendancePage from './pages/StudentAttendancePage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import FacultyGroupList from './pages/FacultyGroupList';
import StudentFilesPage from './pages/StudentFilesPage';
import OtherFacultyFreeHours from './pages/OtherFacultyFreeHours';
import FacultyNotes from './pages/FacultyNotes';

// Context
import { AuthProvider, useAuth } from './context/AuthContext';

// Public Route Component (redirects if already logged in)
const PublicRoute = ({ children }) => {
  const { user, loading, initialized } = useAuth();

  console.log('🌐 PublicRoute - Auth State:', {
    user: user ? `${user.name} (${user.role})` : 'null',
    loading,
    initialized
  });

  if (loading || !initialized) {
    console.log('⏳ PublicRoute - Still loading, showing loading screen');
    return <Loading />;
  }

  if (user) {
    console.log('✅ PublicRoute - User logged in, redirecting to dashboard');
    return <Navigate to="/dashboard" replace />;
  }

  console.log('✅ PublicRoute - No user, showing public content');
  return children;
};

const AppRoutes = () => {
  const { loading, initialized } = useAuth();

  if (loading || !initialized) {
    return <Loading />;
  }

  return (
    <AnimatePresence mode="wait">
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
        <Route path="/forgot-password" element={<PublicRoute><ForgotPasswordPage /></PublicRoute>} />
        <Route path="/reset-password" element={<PublicRoute><ResetPasswordPage /></PublicRoute>} />
        
        {/* Protected Dashboard Routes */}
        <Route 
          path="/dashboard" 
          element={
            <ProtectedRoute>
              <DashboardRouter />
            </ProtectedRoute>
          } 
        />
        
        {/* Protected Settings Route */}
        <Route 
          path="/settings" 
          element={
            <ProtectedRoute>
              <Settings />
            </ProtectedRoute>
          } 
        />
        
        {/* Protected Admin Routes */}
        <Route 
          path="/admin/:type" 
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminManagement />
            </ProtectedRoute>
          } 
        />
        
        {/* Timetable Generation Route */}
        <Route 
          path="/admin/timetables" 
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <TimetableGeneration />
            </ProtectedRoute>
          } 
        />
        
        {/* Timetable View Route for all authenticated users */}
        <Route 
          path="/timetable-view/:id" 
          element={
            <ProtectedRoute>
              <TimetableView />
            </ProtectedRoute>
          } 
        />
        
        {/* Timetable View Route for admin */}
        <Route 
          path="/admin/timetable/view/:id" 
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <TimetableView />
            </ProtectedRoute>
          } 
        />

        {/* Protected Faculty Attendance Route */}
        <Route 
          path="/faculty/attendance" 
          element={
            <ProtectedRoute allowedRoles={['faculty']}>
              <FacultyAttendancePage />
            </ProtectedRoute>
          } 
        />
        
        {/* Protected Student Attendance Route */}
        <Route 
          path="/student/attendance" 
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <StudentAttendancePage />
            </ProtectedRoute>
          } 
        />

        {/* Protected Faculty Groups Route */}
        <Route 
          path="/faculty/groups" 
          element={
            <ProtectedRoute allowedRoles={['faculty']}>
              <FacultyGroupList />
            </ProtectedRoute>
          } 
        />

        {/* Protected Student Files Route */}
        <Route 
          path="/student/files" 
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <StudentFilesPage />
            </ProtectedRoute>
          } 
        />

        {/* Protected Other Faculty Free Hours Route */}
        <Route 
          path="/faculty/other-faculty-hours" 
          element={
            <ProtectedRoute allowedRoles={['faculty']}>
              <OtherFacultyFreeHours />
            </ProtectedRoute>
          } 
        />

        {/* Protected Faculty Notes Route */}
        <Route 
          path="/faculty/notes" 
          element={
            <ProtectedRoute allowedRoles={['faculty']}>
              <FacultyNotes />
            </ProtectedRoute>
          } 
        />
        
        {/* Catch all route */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </AnimatePresence>
  );
};

// Component to handle dashboard routing based on user role
const DashboardRouter = () => {
  const { user } = useAuth();

  switch (user.role) {
    case 'admin':
      return <AdminDashboard />;
    case 'faculty':
      return <FacultyDashboard />;
    case 'student':
      return <StudentDashboard />;
    default:
      return <Navigate to="/" replace />;
  }
};

const App = () => {
  // Global dark mode effect
  useEffect(() => {
    function applyDarkMode() {
      const prefs = localStorage.getItem('preferences');
      const darkMode = prefs && JSON.parse(prefs).darkMode;
      if (darkMode) {
        document.body.classList.add('dark-mode');
      } else {
        document.body.classList.remove('dark-mode');
      }
    }
    applyDarkMode();
    window.addEventListener('storage', applyDarkMode);
    window.addEventListener('darkmodechange', applyDarkMode);
    return () => {
      window.removeEventListener('storage', applyDarkMode);
      window.removeEventListener('darkmodechange', applyDarkMode);
    };
  }, []);

  return (
    <ErrorBoundary>
      <AuthProvider>
        <div className="App">
          <Navbar />
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
          >
            <AppRoutes />
          </motion.div>
        </div>
      </AuthProvider>
    </ErrorBoundary>
  );
};

export default App; 