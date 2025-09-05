import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import './StudentFilesPage.css';

const StudentFilesPage = () => {
  const { user } = useAuth();
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchFiles = async () => {
      if (!user || !user.department || !user.year || !user.semester || !user.section) {
        setError('Student information incomplete');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        console.log('Fetching files for student:', {
          department: user.department,
          year: user.year,
          semester: user.semester,
          section: user.section
        });
        const res = await api.get('/student/uploaded-files');
        console.log('Files response:', res.data);
        setUploadedFiles(res.data.files || []);
      } catch (err) {
        console.error('Error fetching files:', err);
        setError('Failed to fetch uploaded files: ' + (err.response?.data?.message || err.message));
      } finally {
        setLoading(false);
      }
    };

    fetchFiles();
    
    // Set up polling for real-time updates every 15 seconds
    const interval = setInterval(fetchFiles, 15000);
    
    return () => clearInterval(interval);
  }, [user]);

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleManualRefresh = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get('/student/uploaded-files');
      setUploadedFiles(res.data.files || []);
    } catch (err) {
      console.error('Error refreshing files:', err);
      setError('Failed to refresh files: ' + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  const handleFileDownload = async (file) => {
    try {
      const filename = file.url.split('/').pop();
      const token = localStorage.getItem('token');
      if (!token) {
        alert('Please login again to download files.');
        return;
      }

      const downloadUrl = `${process.env.REACT_APP_API_URL || 'http://localhost:5002'}/api/student/download-file/${filename}`;

      const response = await fetch(downloadUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/octet-stream',
        },
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        if (response.status === 404) {
          throw new Error('File not found or access denied. This file may not belong to your class.');
        } else {
          throw new Error(`Download failed: ${errorData.message || 'Unknown error'}`);
        }
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = file.name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      alert('Download started!');
    } catch (error) {
      console.error('Download error:', error);
      alert('Failed to download file. Please try again.');
    }
  };

  if (loading) {
    return (
      <div className="student-files-container">
        <div className="loading-container">
          <div className="loading"></div>
          <p>Loading uploaded files...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="student-files-container">
        <div className="error-container">
          <h2>Error</h2>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="student-files-container">
      <div className="files-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h1>Shared Files from Faculty</h1>
          <button 
            onClick={handleManualRefresh}
            disabled={loading}
            style={{
              padding: '8px 16px',
              backgroundColor: '#2563eb',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              cursor: loading ? 'not-allowed' : 'pointer',
              fontSize: '14px'
            }}
          >
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
        <p>Files uploaded by faculty for your class: {user?.department} | Year {user?.year} | Semester {user?.semester} | Section {user?.section}</p>
      </div>

      <div className="files-content">
        {uploadedFiles.length === 0 ? (
          <div className="no-files-container">
            <div className="no-files-icon">📁</div>
            <h3>No files uploaded yet</h3>
            <p>Faculty members will upload study materials, assignments, and other resources here.</p>
          </div>
        ) : (
          <div className="files-grid">
            {uploadedFiles.map(file => (
              <div key={file._id} className="file-card">
                <div className="file-header">
                  <div className="file-icon">
                    {file.name.toLowerCase().includes('.pdf') ? '📄' :
                     file.name.toLowerCase().includes('.doc') ? '📝' :
                     file.name.toLowerCase().includes('.ppt') ? '📊' :
                     file.name.toLowerCase().includes('.xls') ? '📈' :
                     file.name.toLowerCase().includes('.jpg') || file.name.toLowerCase().includes('.png') ? '🖼' : '📎'}
                  </div>
                  <div className="file-info">
                    <h3 className="file-name">
                      {file.name}
                    </h3>
                    <div className="file-meta">
                      <span className="uploader-info">
                        📤 Uploaded by: <strong>{file.uploaderName}</strong> ({file.uploaderTitle})
                      </span>
                      <span className="upload-date">
                        📅 {formatDate(file.uploadedAt)}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="file-actions">
                  <button 
                    onClick={() => handleFileDownload(file)}
                    className="download-btn"
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', textDecoration: 'none' }}
                  >
                    📥 Download File
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default StudentFilesPage;
