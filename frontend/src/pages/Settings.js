import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { 
  User, 
  Lock, 
  Bell, 
  Download, 
  Trash2,
  Save,
  Eye,
  EyeOff
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import api from '../utils/api';
import './Settings.css';
import { useNavigate } from 'react-router-dom';

const Settings = () => {
  const navigate = useNavigate();
  const { user, updateUser } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const [profileData, setProfileData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    title: user?.title || '',
    department: user?.department || '',
    year: user?.year || '',
    semester: user?.semester || '',
    section: user?.section || ''
  });
  
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  
  const [preferences, setPreferences] = useState({
    emailNotifications: true,
    pushNotifications: false,
    darkMode: false,
    autoSave: true
  });

  const autoSaveTimeout = useRef(null);
  const prevProfileData = useRef(profileData);
  const [pushPermission, setPushPermission] = useState(Notification.permission);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const initialized = useRef(false);

  // Initialize preferences from backend user object and localStorage (for darkMode/autoSave)
  useEffect(() => {
    if (initialized.current) return;
    const savedPrefs = localStorage.getItem('preferences');
    let localPrefs = savedPrefs ? JSON.parse(savedPrefs) : {};
    setPreferences(prev => ({
      ...prev,
      // Only merge backend/user data for notification preferences
      ...(user ? {
        emailNotifications: user.emailNotification ?? true,
        pushNotifications: user.pushNotification ?? false
      } : {}),
      // Always use darkMode and autoSave from localStorage
      darkMode: localPrefs.darkMode ?? false,
      autoSave: localPrefs.autoSave ?? true
    }));
    initialized.current = true;
    // eslint-disable-next-line
  }, [user]);

  // Effect to apply dark mode class to body
  useEffect(() => {
    // Only save preferences to localStorage; let App.js handle the body class
    localStorage.setItem('preferences', JSON.stringify(preferences));
    // Dispatch custom event if darkMode changed
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('darkmodechange'));
    }
  }, [preferences]);

  // Auto Save effect
  useEffect(() => {
    if (!preferences.autoSave) return;
    // Only auto-save if profile data actually changed
    if (JSON.stringify(profileData) === JSON.stringify(prevProfileData.current)) return;
    // Debounce auto-save
    if (autoSaveTimeout.current) clearTimeout(autoSaveTimeout.current);
    autoSaveTimeout.current = setTimeout(() => {
      handleProfileUpdate({ preventDefault: () => {} }, true); // true = silent
      prevProfileData.current = profileData;
    }, 1000); // 1s debounce
    return () => clearTimeout(autoSaveTimeout.current);
    // eslint-disable-next-line
  }, [profileData, preferences.autoSave]);

  // Register service worker and subscribe to push notifications when enabled
  useEffect(() => {
    async function subscribeToPush() {
      if (!preferences.pushNotifications) return;
      if (!('serviceWorker' in navigator) || !('PushManager' in window)) return;
      if (Notification.permission !== 'granted') return;
      try {
        const reg = await navigator.serviceWorker.register('/sw.js');
        const subscription = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array('BJaxWK5yqNISdDlpprMlruZZnDl8a5NXkJkWWnNMsktHPCAzvNkpW4Xm3l5HSYPmW7TCDGEIFqf3-AWNvS_TcdU')
        });
        // Send subscription to backend
        await api.post('/auth/push-subscription', { subscription });
      } catch (err) {
        console.error('Push subscription error:', err);
      }
    }
    // Helper to convert VAPID key
    function urlBase64ToUint8Array(base64String) {
      const padding = '='.repeat((4 - base64String.length % 4) % 4);
      const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
      const rawData = window.atob(base64);
      const outputArray = new Uint8Array(rawData.length);
      for (let i = 0; i < rawData.length; ++i) {
        outputArray[i] = rawData.charCodeAt(i);
      }
      return outputArray;
    }
    subscribeToPush();
    // eslint-disable-next-line
  }, [preferences.pushNotifications]);

  // Watch for permission changes
  useEffect(() => {
    function updatePermission() {
      setPushPermission(Notification.permission);
    }
    updatePermission();
    document.addEventListener('visibilitychange', updatePermission);
    return () => document.removeEventListener('visibilitychange', updatePermission);
  }, []);

  // Modified handleProfileUpdate to support silent (no toast) mode
  const handleProfileUpdate = async (e, silent = false) => {
    if (e && e.preventDefault) e.preventDefault();
    setLoading(true);
    try {
      const response = await api.put('/auth/profile', profileData);
      updateUser(response.data.user);
      if (!silent) toast.success('Profile updated successfully');
    } catch (error) {
      if (!silent) {
        if (error.response?.status === 401) {
          toast.error('Authentication failed. Please login again.');
        } else {
          toast.error(error.response?.data?.message || 'Failed to update profile');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    
    if (passwordData.newPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    
    setLoading(true);
    
    try {
      await api.put('/auth/password', {
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword
      });
      
      setPasswordData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
      
      toast.success('Password updated successfully');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update password');
    } finally {
      setLoading(false);
    }
  };

  const handlePreferenceChange = (key, value) => {
    if (key === 'pushNotifications' && value && Notification.permission === 'denied') {
      toast.error('Push notifications are blocked by your browser. Please enable them in your browser settings.');
      setPreferences(prev => ({ ...prev, pushNotifications: false }));
      return;
    }
    setPreferences(prev => ({
      ...prev,
      [key]: value
    }));
    // Handle side effects for each preference
    if (key === 'pushNotifications') {
      // Update backend
      api.put('/auth/profile', { pushNotification: value })
        .then(res => updateUser(res.data.user));
      if (value) {
        if ('Notification' in window) {
          Notification.requestPermission().then(permission => {
            if (permission === 'granted') {
              toast.success('Push notifications enabled!');
            } else if (permission === 'denied') {
              toast.error('Push notifications denied by browser.');
            } else {
              toast.info('Push notifications permission dismissed.');
            }
          });
        } else {
          toast.error('Push notifications are not supported in this browser.');
        }
      } else {
        toast.info('Push notifications preference saved.');
      }
    }
    if (key === 'emailNotifications') {
      // Update backend
      api.put('/auth/profile', { emailNotification: value })
        .then(res => updateUser(res.data.user));
      toast.info('Email notifications preference saved.');
    }
    if (key === 'autoSave') {
      toast.info('Auto Save preference saved.');
    }
  };

  const handleDataExport = async () => {
    try {
      const res = await api.get('/auth/me');
      const dataStr = JSON.stringify(res.data.user, null, 2);
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'my-timetable-data.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success('Your data has been exported!');
    } catch (err) {
      toast.error('Failed to export data.');
    }
  };

  const handleAccountDeletion = async () => {
    if (!window.confirm('Are you sure you want to delete your account? This action cannot be undone.')) return;
    try {
      await api.delete('/auth/me');
      toast.success('Your account has been deleted.');
      setTimeout(() => {
        if (window.localStorage) window.localStorage.clear();
        window.location.href = '/';
      }, 1500);
    } catch (err) {
      toast.error('Failed to delete account.');
    }
  };

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'security', label: 'Security', icon: Lock },
    { id: 'preferences', label: 'Preferences', icon: Bell },
    { id: 'data', label: 'Data & Privacy', icon: Download }
  ];

  return (
    <div className="settings-page">
      <button
        onClick={() => {
          if (window.history.length > 2) navigate(-1);
          else navigate('/dashboard');
        }}
        className="settings-back-btn"
        style={{ marginBottom: 16, padding: '8px 16px', borderRadius: 8, border: 'none', background: '#6366f1', color: 'white', fontWeight: 500, cursor: 'pointer' }}
      >
        ← Back
      </button>
      <div className="settings-container">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="settings-header">
            <h1 className="settings-title">Settings</h1>
            <p className="settings-subtitle">Manage your account settings and preferences</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* Sidebar */}
            <div className="lg:col-span-1">
              <div className="settings-section">
                <nav className="space-y-2">
                  {tabs.map((tab) => {
                    const Icon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
                          activeTab === tab.id
                            ? 'bg-blue-50 text-blue-600 border border-blue-200'
                            : 'text-gray-600 hover:bg-gray-50'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                        <span className="font-medium">{tab.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>
            </div>

            {/* Content */}
            <div className="lg:col-span-3">
              <div className="settings-section">
                {activeTab === 'profile' && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.3 }}
                  >
                    <div className="settings-section-header">
                      <div className="settings-section-icon profile">
                        <User className="w-5 h-5" />
                      </div>
                      <div>
                        <h2 className="settings-section-title">Profile Information</h2>
                        <p className="settings-section-description">Update your personal information</p>
                      </div>
                    </div>
                    
                    <form onSubmit={handleProfileUpdate} className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="settings-form-group">
                          <label className="settings-form-label">Full Name</label>
                          <input
                            type="text"
                            value={profileData.name}
                            onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                            className="settings-form-input"
                            required
                          />
                        </div>
                        
                        <div className="settings-form-group">
                          <label className="settings-form-label">Email</label>
                          <input
                            type="email"
                            value={profileData.email}
                            onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                            className="settings-form-input"
                            required
                          />
                        </div>
                        
                        {user?.role === 'faculty' && (
                          <div className="settings-form-group">
                            <label className="settings-form-label">Title</label>
                            <select
                              value={profileData.title}
                              onChange={(e) => setProfileData({ ...profileData, title: e.target.value })}
                              className="settings-form-select"
                            >
                              <option value="">Select Title</option>
                              <option value="Dr">Dr</option>
                              <option value="Mr">Mr</option>
                              <option value="Mrs">Mrs</option>
                              <option value="Ms">Ms</option>
                              <option value="Prof">Prof</option>
                            </select>
                          </div>
                        )}
                        
                        <div className="settings-form-group">
                          <label className="settings-form-label">Department</label>
                          <input
                            type="text"
                            value={profileData.department}
                            onChange={(e) => setProfileData({ ...profileData, department: e.target.value })}
                            className="settings-form-input"
                          />
                        </div>
                        {user?.role === 'student' && (
                          <>
                            <div className="settings-form-group">
                              <label className="settings-form-label">Year</label>
                              <input
                                type="number"
                                min="1"
                                max="4"
                                value={profileData.year}
                                onChange={(e) => setProfileData({ ...profileData, year: e.target.value })}
                                className="settings-form-input"
                              />
                            </div>
                            <div className="settings-form-group">
                              <label className="settings-form-label">Semester</label>
                              <input
                                type="number"
                                min="1"
                                max="8"
                                value={profileData.semester}
                                onChange={(e) => setProfileData({ ...profileData, semester: e.target.value })}
                                className="settings-form-input"
                              />
                            </div>
                            <div className="settings-form-group">
                              <label className="settings-form-label">Section</label>
                              <input
                                type="text"
                                value={profileData.section}
                                onChange={(e) => setProfileData({ ...profileData, section: e.target.value })}
                                className="settings-form-input"
                              />
                            </div>
                          </>
                        )}
                        {user?.role === 'faculty' && (
                          <>
                            {/* Office Hours */}
                            <div className="settings-form-group">
                              <label className="settings-form-label">Office Hours</label>
                              <input
                                type="text"
                                value={user.officeHours || ''}
                                onChange={e => updateUser({ ...user, officeHours: e.target.value })}
                                className="settings-form-input"
                                placeholder="e.g. Mon-Fri 2pm-4pm"
                              />
                            </div>
                            {/* Publications */}
                            <div className="settings-form-group">
                              <label className="settings-form-label">Publications</label>
                              {(user.publications || []).map((pub, idx) => (
                                <div key={idx} style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                                  <input
                                    type="text"
                                    value={pub.title}
                                    onChange={e => {
                                      const pubs = [...user.publications];
                                      pubs[idx].title = e.target.value;
                                      updateUser({ ...user, publications: pubs });
                                    }}
                                    placeholder="Title"
                                    className="settings-form-input"
                                    style={{ flex: 2 }}
                                  />
                                  <input
                                    type="text"
                                    value={pub.journal}
                                    onChange={e => {
                                      const pubs = [...user.publications];
                                      pubs[idx].journal = e.target.value;
                                      updateUser({ ...user, publications: pubs });
                                    }}
                                    placeholder="Journal/Conference"
                                    className="settings-form-input"
                                    style={{ flex: 2 }}
                                  />
                                  <input
                                    type="text"
                                    value={pub.year}
                                    onChange={e => {
                                      const pubs = [...user.publications];
                                      pubs[idx].year = e.target.value;
                                      updateUser({ ...user, publications: pubs });
                                    }}
                                    placeholder="Year"
                                    className="settings-form-input"
                                    style={{ flex: 1 }}
                                  />
                                  <select
                                    value={pub.type}
                                    onChange={e => {
                                      const pubs = [...user.publications];
                                      pubs[idx].type = e.target.value;
                                      updateUser({ ...user, publications: pubs });
                                    }}
                                    className="settings-form-select"
                                    style={{ flex: 1 }}
                                  >
                                    <option value="journal">Journal</option>
                                    <option value="conference">Conference</option>
                                  </select>
                                  <button type="button" onClick={() => {
                                    const pubs = [...user.publications];
                                    pubs.splice(idx, 1);
                                    updateUser({ ...user, publications: pubs });
                                  }} style={{ color: 'red', fontWeight: 700, border: 'none', background: 'none', cursor: 'pointer' }}>✕</button>
                                </div>
                              ))}
                              <button type="button" onClick={() => updateUser({ ...user, publications: [...(user.publications || []), { title: '', journal: '', year: '', type: 'journal' }] })} className="settings-button settings-button-secondary" style={{ marginTop: 4 }}>Add Publication</button>
                            </div>
                            {/* Research Areas */}
                            <div className="settings-form-group">
                              <label className="settings-form-label">Research Areas</label>
                              {(user.researchAreas || []).map((ra, idx) => (
                                <div key={idx} style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                                  <input
                                    type="text"
                                    value={ra.area}
                                    onChange={e => {
                                      const ras = [...user.researchAreas];
                                      ras[idx].area = e.target.value;
                                      updateUser({ ...user, researchAreas: ras });
                                    }}
                                    placeholder="Area"
                                    className="settings-form-input"
                                    style={{ flex: 2 }}
                                  />
                                  <input
                                    type="number"
                                    min={0}
                                    max={100}
                                    value={ra.progress}
                                    onChange={e => {
                                      const ras = [...user.researchAreas];
                                      ras[idx].progress = e.target.value;
                                      updateUser({ ...user, researchAreas: ras });
                                    }}
                                    placeholder="Progress %"
                                    className="settings-form-input"
                                    style={{ flex: 1 }}
                                  />
                                  <button type="button" onClick={() => {
                                    const ras = [...user.researchAreas];
                                    ras.splice(idx, 1);
                                    updateUser({ ...user, researchAreas: ras });
                                  }} style={{ color: 'red', fontWeight: 700, border: 'none', background: 'none', cursor: 'pointer' }}>✕</button>
                                </div>
                              ))}
                              <button type="button" onClick={() => updateUser({ ...user, researchAreas: [...(user.researchAreas || []), { area: '', progress: 0 }] })} className="settings-button settings-button-secondary" style={{ marginTop: 4 }}>Add Research Area</button>
                            </div>
                          </>
                        )}
                      </div>
                      
                      <div className="settings-button-group">
                        <button
                          type="submit"
                          disabled={loading}
                          className="settings-button settings-button-primary"
                        >
                          <Save className="w-4 h-4" />
                          {loading ? 'Saving...' : 'Save Changes'}
                        </button>
                      </div>
                    </form>
                  </motion.div>
                )}

                {activeTab === 'security' && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.3 }}
                  >
                    <div className="settings-section-header">
                      <div className="settings-section-icon security">
                        <Lock className="w-5 h-5" />
                      </div>
                      <div>
                        <h2 className="settings-section-title">Security Settings</h2>
                        <p className="settings-section-description">Update your password and security settings</p>
                      </div>
                    </div>
                    
                    <form onSubmit={handlePasswordChange} className="space-y-4">
                      <div className="settings-form-group" style={{ position: 'relative' }}>
                        <label className="settings-form-label">Current Password</label>
                        <input
                          type={showCurrentPassword ? 'text' : 'password'}
                          value={passwordData.currentPassword}
                          onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                          className="settings-form-input"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowCurrentPassword((v) => !v)}
                          style={{ position: 'absolute', right: 12, top: 38, background: 'none', border: 'none', cursor: 'pointer' }}
                          tabIndex={-1}
                        >
                          {showCurrentPassword ? <EyeOff /> : <Eye />}
                        </button>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="settings-form-group" style={{ position: 'relative' }}>
                          <label className="settings-form-label">New Password</label>
                          <input
                            type={showNewPassword ? 'text' : 'password'}
                            value={passwordData.newPassword}
                            onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                            className="settings-form-input"
                            required
                          />
                          <button
                            type="button"
                            onClick={() => setShowNewPassword((v) => !v)}
                            style={{ position: 'absolute', right: 12, top: 38, background: 'none', border: 'none', cursor: 'pointer' }}
                            tabIndex={-1}
                          >
                            {showNewPassword ? <EyeOff /> : <Eye />}
                          </button>
                        </div>
                        
                        <div className="settings-form-group" style={{ position: 'relative' }}>
                          <label className="settings-form-label">Confirm New Password</label>
                          <input
                            type={showConfirmPassword ? 'text' : 'password'}
                            value={passwordData.confirmPassword}
                            onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                            className="settings-form-input"
                            required
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPassword((v) => !v)}
                            style={{ position: 'absolute', right: 12, top: 38, background: 'none', border: 'none', cursor: 'pointer' }}
                            tabIndex={-1}
                          >
                            {showConfirmPassword ? <EyeOff /> : <Eye />}
                          </button>
                        </div>
                      </div>
                      
                      <div className="settings-button-group">
                        <button
                          type="submit"
                          disabled={loading}
                          className="settings-button settings-button-primary"
                        >
                          {loading ? 'Updating...' : 'Update Password'}
                        </button>
                      </div>
                    </form>
                  </motion.div>
                )}

                {activeTab === 'preferences' && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.3 }}
                  >
                    <div className="settings-section-header">
                      <div className="settings-section-icon notifications">
                        <Bell className="w-5 h-5" />
                      </div>
                      <div>
                        <h2 className="settings-section-title">Preferences</h2>
                        <p className="settings-section-description">Customize your notification and display preferences</p>
                      </div>
                    </div>
                    
                    <div className="space-y-6">
                      <div className="settings-toggle">
                        <div>
                          <div className="settings-toggle-label">Email Notifications</div>
                          <div className="settings-toggle-description">Receive email notifications for important updates</div>
                        </div>
                        <div 
                          className={`settings-toggle-switch ${preferences.emailNotifications ? 'active' : ''}`}
                          onClick={() => handlePreferenceChange('emailNotifications', !preferences.emailNotifications)}
                        ></div>
                      </div>
                      
                      <div className="settings-toggle">
                        <div>
                          <div className="settings-toggle-label">Push Notifications</div>
                          <div className="settings-toggle-description">Receive push notifications in your browser</div>
                          {pushPermission === 'denied' && (
                            <div style={{ color: 'red', fontSize: '0.9em', marginTop: 4 }}>
                              Push notifications are blocked. Enable them in your browser settings.
                            </div>
                          )}
                        </div>
                        <div 
                          className={`settings-toggle-switch ${preferences.pushNotifications ? 'active' : ''}`}
                          onClick={() => handlePreferenceChange('pushNotifications', !preferences.pushNotifications)}
                          style={{ pointerEvents: pushPermission === 'denied' ? 'none' : 'auto', opacity: pushPermission === 'denied' ? 0.5 : 1 }}
                        ></div>
                      </div>
                      
                      <div className="settings-toggle">
                        <div>
                          <div className="settings-toggle-label">Dark Mode</div>
                          <div className="settings-toggle-description">Switch to dark theme</div>
                        </div>
                        <div 
                          className={`settings-toggle-switch ${preferences.darkMode ? 'active' : ''}`}
                          onClick={() => handlePreferenceChange('darkMode', !preferences.darkMode)}
                        ></div>
                      </div>
                      
                      <div className="settings-toggle">
                        <div>
                          <div className="settings-toggle-label">Auto Save</div>
                          <div className="settings-toggle-description">Automatically save your changes</div>
                        </div>
                        <div 
                          className={`settings-toggle-switch ${preferences.autoSave ? 'active' : ''}`}
                          onClick={() => handlePreferenceChange('autoSave', !preferences.autoSave)}
                        ></div>
                      </div>
                    </div>
                  </motion.div>
                )}

                {activeTab === 'data' && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.3 }}
                  >
                    <div className="settings-section-header">
                      <div className="settings-section-icon preferences">
                        <Download className="w-5 h-5" />
                      </div>
                      <div>
                        <h2 className="settings-section-title">Data & Privacy</h2>
                        <p className="settings-section-description">Manage your data and privacy settings</p>
                      </div>
                    </div>
                    
                    <div className="space-y-6">
                      <div className="settings-button-group">
                        <button
                          onClick={handleDataExport}
                          className="settings-button settings-button-secondary"
                        >
                          <Download className="w-4 h-4" />
                          Export My Data
                        </button>
                      </div>
                      
                      <div className="settings-button-group">
                        <button
                          onClick={handleAccountDeletion}
                          className="settings-button settings-button-danger"
                        >
                          <Trash2 className="w-4 h-4" />
                          Delete Account
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Settings; 