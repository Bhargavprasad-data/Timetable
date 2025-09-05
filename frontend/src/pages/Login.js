import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import { 
  Mail, 
  Lock, 
  Eye, 
  EyeOff, 
  ArrowRight,
  Calendar
} from 'lucide-react';
import './Login.css';

const Login = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    role: 'student'
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const result = await login(formData.email, formData.password, formData.role);
      if (result.success) {
        toast.success('Login successful!');
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      toast.error('An error occurred during login');
    } finally {
      setLoading(false);
    }
  };

  const roles = [
    { value: 'student', label: 'Student' },
    { value: 'faculty', label: 'Faculty' },
    { value: 'admin', label: 'Administrator' }
  ];

  return (
    <div className="login-page">
      {/* Header */}
      <header className="login-header">
        <div className="login-header-container">
          <div className="login-logo">
            <Calendar className="login-logo-icon" />
            <span>Timetable</span>
          </div>
          <div className="login-header-buttons">
            <Link to="/login" className="login-header-button login-header-button-login">
              LOGIN
            </Link>
            <Link to="/register" className="login-header-button login-header-button-register">
              REGISTER
            </Link>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div className="login-main-container">
        {/* Left Section - Form */}
        <motion.div
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          className="login-form-section"
        >
          <div className="login-form-container">
            {/* Header */}
            <div className="login-header">
              <div className="login-logo">
                <Calendar className="login-logo-icon" />
              </div>
              <h1 className="login-title">
                Welcome Back
              </h1>
              <p className="login-subtitle">
                Sign in to access your timetable
              </p>
            </div>

            {/* Login Form */}
            <div className="login-form-card">
              <form onSubmit={handleSubmit} className="login-form">
                {/* Role Selection */}
                <div className="login-role-section">
                  <label className="login-role-label">SELECT YOUR ROLE</label>
                  <div className="login-role-grid">
                    {roles.map((role) => (
                      <button
                        key={role.value}
                        type="button"
                        onClick={() => setFormData(prev => ({ ...prev, role: role.value }))}
                        className={`login-role-button ${
                          formData.role === role.value ? 'active' : ''
                        }`}
                      >
                        {role.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Email Field */}
                <div className="login-form-group">
                  <label className="login-form-label">EMAIL ADDRESS</label>
                  <div className="login-form-input-container">
                    <Mail className="login-form-icon" />
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      className="login-form-input"
                      placeholder="Enter your email"
                      required
                    />
                  </div>
                </div>

                {/* Password Field */}
                <div className="login-form-group">
                  <label className="login-form-label">PASSWORD</label>
                  <div className="login-form-input-container">
                    <Lock className="login-form-icon" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      className="login-form-input"
                      placeholder="Enter your password"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="login-form-toggle"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="login-submit-button"
                >
                  {loading ? (
                    <div className="login-loading"></div>
                  ) : (
                    <>
                      Sign In
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              {/* Register Link and Forgot Password */}
              <div className="login-footer">
                <Link 
                  to="/forgot-password" 
                  className="login-footer-link"
                >
                  Forgot Password?
                </Link>
                <span className="login-footer-text">Don't have an account?</span>
                <Link 
                  to="/register" 
                  className="login-footer-link"
                >
                  Register here
                </Link>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Right Section - Welcome */}
        <motion.div
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="login-welcome-section"
        >
          <div className="login-welcome-content">
            <h1 className="login-welcome-title">
              Welcome Back!
            </h1>
            <p className="login-welcome-subtitle">
              Already have an account?
            </p>
            <Link to="/register" className="login-welcome-button">
              LOGIN
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Login; 