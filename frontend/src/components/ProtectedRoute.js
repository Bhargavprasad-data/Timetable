import { useAuth } from '../context/AuthContext';
import { Navigate } from 'react-router-dom';

const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" />;
  if (Array.isArray(allowedRoles) && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    // Redirect to the correct dashboard for their role
    if (user.role === 'admin') return <Navigate to="/admin/dashboard" />;
    if (user.role === 'student') return <Navigate to="/student/dashboard" />;
    if (user.role === 'faculty') return <Navigate to="/faculty/dashboard" />;
    return <Navigate to="/login" />;
  }
  return children;
};

export default ProtectedRoute; 