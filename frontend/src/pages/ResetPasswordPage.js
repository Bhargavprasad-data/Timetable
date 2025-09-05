import React, { useState } from 'react';
import api from '../utils/api';
import { toast } from 'react-toastify';
import { useNavigate, useSearchParams } from 'react-router-dom';

const ResetPasswordPage = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirm) {
      toast.error('Passwords do not match');
      return;
    }
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { token, newPassword: password });
      setSuccess(true);
      toast.success('Password reset successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return <div style={{ maxWidth: 400, margin: '3rem auto', color: '#dc2626' }}>Invalid or missing token.</div>;
  }

  return (
    <div style={{ maxWidth: 400, margin: '3rem auto', padding: '2rem', background: '#fff', borderRadius: 12, boxShadow: '0 4px 16px rgba(0,0,0,0.07)' }}>
      <h2>Reset Password</h2>
      {success ? (
        <div style={{ color: '#059669', marginTop: 24 }}>
          Your password has been reset.<br />
          <button onClick={() => navigate('/login')} style={{ marginTop: 16 }}>Back to Login</button>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 16 }}>
            <label>New Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              minLength={6}
              style={{ width: '100%', padding: 8, borderRadius: 6, border: '1px solid #ccc', marginTop: 4 }}
              placeholder="Enter new password"
            />
          </div>
          <div style={{ marginBottom: 16 }}>
            <label>Confirm Password</label>
            <input
              type="password"
              value={confirm}
              onChange={e => setConfirm(e.target.value)}
              required
              minLength={6}
              style={{ width: '100%', padding: 8, borderRadius: 6, border: '1px solid #ccc', marginTop: 4 }}
              placeholder="Confirm new password"
            />
          </div>
          <button type="submit" disabled={loading} style={{ width: '100%', padding: 10, borderRadius: 6, background: '#2563eb', color: '#fff', fontWeight: 600 }}>
            {loading ? 'Resetting...' : 'Reset Password'}
          </button>
        </form>
      )}
    </div>
  );
};

export default ResetPasswordPage; 