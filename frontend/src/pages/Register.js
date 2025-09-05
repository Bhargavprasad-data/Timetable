import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import { 
  Calendar,
  Mail, 
  Lock, 
  Eye, 
  EyeOff, 
  ArrowRight,
  Github,
  Chrome
} from 'lucide-react';
import api from '../utils/api';
import './Register.css';

const Register = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'student',
    department: '',
    year: '',
    semester: '',
    section: '',
    title: '',
    facultyId: '',
    departments: []
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [departments, setDepartments] = useState([]);
  const [departmentsLoading, setDepartmentsLoading] = useState(true);

  // Fetch departments on component mount
  useEffect(() => {
    const fetchDepartments = async () => {
      try {
        const response = await api.get('/public/departments');
        setDepartments(response.data);
      } catch (error) {
        console.error('Error fetching departments:', error);
        // Fallback to default departments if API fails
        setDepartments([
          'Computer Science Engineering',
          'Electronics & Communication Engineering',
          'Electrical & Electronics Engineering',
          'Mechanical Engineering'
        ]);
      } finally {
        setDepartmentsLoading(false);
      }
    };

    fetchDepartments();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (formData.password !== formData.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    // Client-side validation
    if (!formData.name || !formData.email || !formData.password) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (formData.role === 'student') {
      if (!formData.department || !formData.year || !formData.semester || !formData.section) {
        toast.error('Please fill in all student information (department, year, semester, section)');
        return;
      }
    } else if (formData.role === 'faculty') {
      if (!formData.title || !formData.facultyId || !formData.department) {
        toast.error('Please fill in all faculty information (title, faculty ID, department)');
        return;
      }
    }

    setLoading(true);
    try {
      // Prepare data based on role
      const submitData = {
        name: formData.name,
        email: formData.email,
        password: formData.password,
        role: formData.role
      };

      if (formData.role === 'student') {
        submitData.department = formData.department;
        submitData.year = parseInt(formData.year);
        submitData.semester = parseInt(formData.semester);
        submitData.section = formData.section;
      } else if (formData.role === 'faculty') {
        submitData.title = formData.title;
        submitData.facultyId = formData.facultyId;
        submitData.departments = [formData.department]; // Convert to array for faculty
      }

      console.log('Submitting registration data:', submitData);
      
      const response = await api.post('/auth/register', submitData);
      toast.success('Registration successful!');
      navigate('/login');
    } catch (error) {
      console.error('Registration error:', error.response?.data);
      if (error.response?.data?.errors) {
        // Handle validation errors
        const errorMessages = error.response.data.errors.map(err => err.msg).join(', ');
        toast.error(errorMessages);
      } else {
        toast.error(error.response?.data?.message || 'Registration failed');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSocialLogin = async (provider) => {
    try {
      const response = await api.post(`/auth/${provider}`, {
        token: 'dummy-token',
        role: formData.role
      });
      
      if (response.data.token) {
        localStorage.setItem('token', response.data.token);
        localStorage.setItem('user', JSON.stringify(response.data.user));
        toast.success(`${provider.charAt(0).toUpperCase() + provider.slice(1)} login successful!`);
        navigate('/dashboard');
      }
    } catch (error) {
      console.error(`${provider} login error:`, error);
      toast.error(`${provider.charAt(0).toUpperCase() + provider.slice(1)} login failed`);
    }
  };

  const roles = [
    { value: 'student', label: 'Student' },
    { value: 'faculty', label: 'Faculty' },
    { value: 'admin', label: 'Administrator' }
  ];

  // Departments are now fetched from API

  const titles = ['Dr', 'Mr', 'Mrs', 'Ms', 'Prof'];

  return (
    <div className="register-page">
      {/* Header */}
      <header className="register-header">
        <div className="register-header-container">
          <div className="register-logo">
            <Calendar className="register-logo-icon" />
            <span>Timetable</span>
          </div>
          <div className="register-header-buttons">
            <Link to="/login" className="register-header-button register-header-button-login">
              LOGIN
            </Link>
            <Link to="/register" className="register-header-button register-header-button-register">
              REGISTER
            </Link>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div className="register-main-container">
        {/* Left Section - Form */}
        <motion.div
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          className="register-form-section"
        >
          <div className="register-form-container">
            {/* Header */}
            <div className="register-header">
              <div className="register-logo">
                <Calendar className="register-logo-icon" />
              </div>
              <h1 className="register-title">
                Create an account
              </h1>
              <p className="register-subtitle">
                Join us to manage your academic schedule
              </p>
            </div>

            {/* Register Form */}
            <div className="register-form-card">
              <form onSubmit={handleSubmit} className="register-form">
                {/* Role Selection */}
                <div className="register-role-section">
                  <label className="register-role-label">SELECT YOUR ROLE</label>
                  <div className="register-role-grid">
                    {roles.map((role) => (
                      <button
                        key={role.value}
                        type="button"
                        onClick={() => setFormData(prev => ({ ...prev, role: role.value }))}
                        className={`register-role-button ${
                          formData.role === role.value ? 'active' : ''
                        }`}
                      >
                        {role.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Basic Information */}
                <div className="register-form-grid">
                  <div className="register-form-group">
                    <label className="register-form-label">FIRST NAME</label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      className="register-form-input"
                      placeholder="First name"
                      required
                    />
                  </div>
                  <div className="register-form-group">
                    <label className="register-form-label">LAST NAME</label>
                    <input
                      type="text"
                      name="lastName"
                      value={formData.lastName || ''}
                      onChange={handleChange}
                      className="register-form-input"
                      placeholder="Last name"
                      required
                    />
                  </div>
                </div>

                <div className="register-form-group full-width">
                  <label className="register-form-label">EMAIL ADDRESS</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    className="register-form-input"
                    placeholder="Email"
                    required
                  />
                </div>

                <div className="register-form-group full-width">
                  <label className="register-form-label">PASSWORD</label>
                  <div className="register-form-input-container">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      className="register-form-input"
                      placeholder="Enter your password"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="register-form-toggle"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="register-form-group full-width">
                  <label className="register-form-label">CONFIRM PASSWORD</label>
                  <div className="register-form-input-container">
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      className="register-form-input"
                      placeholder="Confirm your password"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="register-form-toggle"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Role-specific fields */}
                <div className="register-role-fields">
                  <h3 className="register-role-fields-title">ADDITIONAL INFORMATION</h3>
                  
                  {formData.role === 'student' && (
                    <div className="register-form-grid">
                      <div className="register-form-group">
                        <label className="register-form-label">DEPARTMENT</label>
                        <select
                          name="department"
                          value={formData.department}
                          onChange={handleChange}
                          className="register-form-select"
                          required
                          disabled={departmentsLoading}
                        >
                          <option value="">
                            {departmentsLoading ? 'Loading departments...' : 'Select Department'}
                          </option>
                          {departments.map(dept => (
                            <option key={dept.name || dept} value={dept.name || dept}>
                              {dept.name || dept}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="register-form-group">
                        <label className="register-form-label">YEAR</label>
                        <select
                          name="year"
                          value={formData.year}
                          onChange={handleChange}
                          className="register-form-select"
                          required
                        >
                          <option value="">Select Year</option>
                          {[1, 2, 3, 4].map(year => (
                            <option key={year} value={year}>{year}</option>
                          ))}
                        </select>
                      </div>
                      <div className="register-form-group">
                        <label className="register-form-label">SEMESTER</label>
                        <select
                          name="semester"
                          value={formData.semester}
                          onChange={handleChange}
                          className="register-form-select"
                          required
                        >
                          <option value="">Select Semester</option>
                          {[1, 2, 3, 4, 5, 6, 7, 8].map(sem => (
                            <option key={sem} value={sem}>{sem}</option>
                          ))}
                        </select>
                      </div>
                      <div className="register-form-group">
                        <label className="register-form-label">SECTION</label>
                        <select
                          name="section"
                          value={formData.section}
                          onChange={handleChange}
                          className="register-form-select"
                          required
                        >
                          <option value="">Select Section</option>
                          {['A', 'B', 'C', 'D'].map(sec => (
                            <option key={sec} value={sec}>{sec}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}

                  {formData.role === 'faculty' && (
                    <div className="register-form-grid">
                      <div className="register-form-group">
                        <label className="register-form-label">TITLE</label>
                        <select
                          name="title"
                          value={formData.title}
                          onChange={handleChange}
                          className="register-form-select"
                          required
                        >
                          <option value="">Select Title</option>
                          {titles.map(title => (
                            <option key={title} value={title}>{title}</option>
                          ))}
                        </select>
                      </div>
                      <div className="register-form-group">
                        <label className="register-form-label">FACULTY ID</label>
                        <input
                          type="text"
                          name="facultyId"
                          value={formData.facultyId}
                          onChange={handleChange}
                          className="register-form-input"
                          placeholder="Faculty ID"
                          required
                        />
                      </div>
                      <div className="register-form-group full-width">
                        <label className="register-form-label">DEPARTMENT</label>
                        <select
                          name="department"
                          value={formData.department}
                          onChange={handleChange}
                          className="register-form-select"
                          required
                          disabled={departmentsLoading}
                        >
                          <option value="">
                            {departmentsLoading ? 'Loading departments...' : 'Select Department'}
                          </option>
                          {departments.map(dept => (
                            <option key={dept.name || dept} value={dept.name || dept}>
                              {dept.name || dept}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="register-submit-button"
                >
                  {loading ? (
                    <div className="register-loading"></div>
                  ) : (
                    <>
                      Create account
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              {/* Social Login Section */}
              <div className="register-social-section">
                <div className="register-social-divider">
                  <span>Or register with</span>
                </div>
                <div className="register-social-buttons">
                  <button
                    type="button"
                    onClick={() => handleSocialLogin('google')}
                    className="register-social-button"
                  >
                    <Chrome className="register-social-icon" />
                    Google
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSocialLogin('github')}
                    className="register-social-button"
                  >
                    <Github className="register-social-icon" />
                    GitHub
                  </button>
                </div>
              </div>

              {/* Footer */}
              <div className="register-footer">
                <span className="register-footer-text">Already have an account?</span>
                <Link to="/login" className="register-footer-link">
                  Log in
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
          className="register-welcome-section"
        >
          <div className="register-welcome-content">
            <h1 className="register-welcome-title">
              Welcome!
            </h1>
            <p className="register-welcome-subtitle">
              Create your account to get started
            </p>
            <Link to="/login" className="register-welcome-button">
              SIGN IN
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Register; 