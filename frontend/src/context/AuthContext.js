import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../utils/api';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    console.log('🔄 AuthProvider - Starting authentication check');
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const token = localStorage.getItem('token');
      console.log('🔍 AuthProvider - Token found:', !!token);
      
      if (token) {
        console.log('🔍 Checking authentication with token...');
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        const response = await api.get('/auth/me');
        console.log('✅ User restored from token:', response.data.user);
        setUser(response.data.user);
      } else {
        console.log('❌ No token found');
        setUser(null);
      }
    } catch (error) {
      console.error('❌ Auth check failed:', error);
      console.error('Error response:', error.response?.data);
      console.error('Status:', error.response?.status);
      
      // Only remove token if it's a real authentication error
      if (error.response?.status === 401) {
        console.log('🔄 Removing invalid token');
        localStorage.removeItem('token');
        delete api.defaults.headers.common['Authorization'];
      }
      setUser(null);
    } finally {
      console.log('✅ AuthProvider - Authentication check completed');
      setLoading(false);
      setInitialized(true);
    }
  };

  const login = async (email, password, role = 'student') => {
    try {
      console.log('🔐 Attempting login with:', { email, password, role });
      const response = await api.post('/auth/login', { email, password, role });
      console.log('✅ Login response:', response.data);
      const { token, user } = response.data;
      
      localStorage.setItem('token', token);
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      setUser({
        ...user,
        year: user.year,
        semester: user.semester
      });
      
      return { success: true };
    } catch (error) {
      console.error('❌ Login error:', error);
      console.error('Error response:', error.response?.data);
      const errorMessage = error.response?.data?.message || 'Login failed';
      if (error.response?.data?.errors) {
        const validationErrors = error.response.data.errors.map(err => err.msg).join(', ');
        return { 
          success: false, 
          message: `${errorMessage}: ${validationErrors}` 
        };
      }
      return { 
        success: false, 
        message: errorMessage 
      };
    }
  };

  const register = async (userData) => {
    try {
      console.log('🔐 Attempting registration with data:', userData);
      const response = await api.post('/auth/register', userData);
      console.log('✅ Registration response:', response.data);
      const { token, user } = response.data;
      
      localStorage.setItem('token', token);
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      setUser({
        ...user,
        year: user.year,
        semester: user.semester
      });
      
      return { success: true };
    } catch (error) {
      console.error('❌ Registration error:', error);
      console.error('Error response:', error.response?.data);
      const errorMessage = error.response?.data?.message || 'Registration failed';
      if (error.response?.data?.errors) {
        const validationErrors = error.response.data.errors.map(err => err.msg).join(', ');
        return { 
          success: false, 
          message: `${errorMessage}: ${validationErrors}` 
        };
      }
      return { 
        success: false, 
        message: errorMessage 
      };
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    delete api.defaults.headers.common['Authorization'];
    setUser(null);
    window.location.href = '/'; // Redirect to home page only on logout
  };

  const updateUser = (userData) => {
    setUser(userData);
  };

  const value = {
    user,
    loading,
    initialized,
    login,
    register,
    logout,
    updateUser
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}; 

export {AuthContext }; 