import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import api from '../utils/api';
import { toast } from 'react-toastify';
import { Calendar, Mail, ArrowLeft } from 'lucide-react';
import './ForgotPasswordPage.css';

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { email });
      setSent(true);
      toast.success('If your email exists, a reset link has been sent.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send reset email');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="forgot-password-page">
      {/* Header */}
      <header className="forgot-password-header">
        <div className="forgot-password-header-container">
          <div className="forgot-password-logo">
            <Calendar className="forgot-password-logo-icon" />
            <span>Timetable</span>
          </div>
          <div className="forgot-password-header-buttons">
            <Link to="/login" className="forgot-password-header-button forgot-password-header-button-login">
              LOGIN
            </Link>
            <Link to="/register" className="forgot-password-header-button forgot-password-header-button-register">
              REGISTER
            </Link>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div className="forgot-password-main-container">
        {/* Left Section - Form */}
        <motion.div
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          className="forgot-password-form-section"
        >
          <div className="forgot-password-form-container">
            {/* Header */}
            <div className="forgot-password-form-header">
              <div className="forgot-password-form-logo">
                <Mail className="forgot-password-form-logo-icon" />
              </div>
              <h1 className="forgot-password-form-title">
                Forgot Password
              </h1>
              <p className="forgot-password-form-subtitle">
                Enter your email to receive a reset link
              </p>
            </div>

            {/* Form Card */}
            <div className="forgot-password-form-card">
              {sent ? (
                <div className="forgot-password-success">
                  If your email exists, a reset link has been sent.
                  <button 
                    onClick={() => navigate('/login')} 
                    className="forgot-password-submit-button"
                  >
                    Back to Login
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="forgot-password-form">
                  <div className="forgot-password-form-group">
                    <label className="forgot-password-form-label">EMAIL ADDRESS</label>
                    <div className="forgot-password-form-input-container">
                      <input
                        type="email"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        required
                        className="forgot-password-form-input"
                        placeholder="Enter your email"
                      />
                    </div>
                  </div>
                  <button 
                    type="submit" 
                    disabled={loading} 
                    className="forgot-password-submit-button"
                  >
                    {loading ? (
                      <>
                        <div className="forgot-password-loading"></div>
                        Sending...
                      </>
                    ) : (
                      'Send Reset Link'
                    )}
                  </button>
                </form>
              )}
            </div>

            {/* Footer */}
            <div className="forgot-password-footer">
              <button 
                onClick={() => navigate('/login')} 
                className="forgot-password-footer-link"
              >
                Back to Login
              </button>
              <button 
                onClick={() => navigate('/')} 
                className="forgot-password-back-home"
              >
                Back to Home
              </button>
            </div>
          </div>
        </motion.div>

        {/* Right Section - Welcome */}
        <motion.div
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="forgot-password-welcome-section"
        >
          <div className="forgot-password-welcome-content">
            <h1 className="forgot-password-welcome-title">
              Reset Your Password
            </h1>
            <p className="forgot-password-welcome-subtitle">
              Don't worry, we'll help you get back to your account
            </p>
            <Link to="/login" className="forgot-password-welcome-button">
              BACK TO LOGIN
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default ForgotPasswordPage; 