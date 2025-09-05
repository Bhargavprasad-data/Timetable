import React, { useEffect, useState, useRef } from 'react';
import api from '../utils/api';
import './FacultyGroupList.css';

const FacultyGroupList = () => {
  const [allGroups, setAllGroups] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState('');
  const fileInputRef = useRef();

  useEffect(() => {
    const fetchAllGroups = async () => {
      try {
        const res = await api.get('/faculty/all-available-groups');
        setAllGroups(res.data.groups || []);
      } catch {}
    };
    fetchAllGroups();
  }, []);

  useEffect(() => {
    if (!selectedGroup) return;
    const fetchFiles = async () => {
      const { department, year, semester, section } = selectedGroup;
      try {
        const res = await api.get(`/faculty/files?department=${department}&year=${year}&semester=${semester}&section=${section}`);
        setUploadedFiles(res.data.files || []);
      } catch {}
    };
    fetchFiles();
  }, [selectedGroup]);

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      setUploadMessage('');
    }
  };

  const handleFileUpload = async () => {
    if (!selectedFile || !selectedGroup) {
      setUploadMessage('Please select a file and group first');
      return;
    }

    setUploading(true);
    setUploadMessage('Uploading file...');
    
    const { department, year, semester, section } = selectedGroup;
    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('department', department);
    formData.append('year', year);
    formData.append('semester', semester);
    formData.append('section', section);
    
    try {
      await api.post('/faculty/upload-file', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      
      // Refresh file list
      const res = await api.get(`/faculty/files?department=${department}&year=${year}&semester=${semester}&section=${section}`);
      setUploadedFiles(res.data.files || []);
      
      setUploadMessage('File uploaded successfully!');
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      
      // Clear success message after 3 seconds
      setTimeout(() => setUploadMessage(''), 3000);
    } catch (err) {
      setUploadMessage('File upload failed: ' + (err.response?.data?.message || err.message));
    } finally {
      setUploading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="faculty-group-list-container">
      <h2 className="group-list-title">All Available Groups</h2>
      {allGroups.length === 0 ? (
        <div className="group-list-empty">No groups found. Please contact admin to add departments/timetables.</div>
      ) : (
        <ul className="group-list">
          {allGroups.map((g, idx) => (
            <li key={idx}>
              <button
                className={`group-list-btn${selectedGroup && g.department === selectedGroup.department && g.year === selectedGroup.year && g.semester === selectedGroup.semester && g.section === selectedGroup.section ? ' selected' : ''}`}
                onClick={() => setSelectedGroup(g)}
              >
                {g.department} | Year {g.year} | Sem {g.semester} | Sec {g.section}
              </button>
            </li>
          ))}
        </ul>
      )}
      {selectedGroup && (
        <div className="upload-section">
          <h3>Upload Files for {selectedGroup.department} | Year {selectedGroup.year} | Sem {selectedGroup.semester} | Sec {selectedGroup.section}</h3>
          
          <div className="file-upload-area">
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileSelect} 
              accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.xls,.xlsx,.jpg,.jpeg,.png,.gif,.bmp,.webp" 
            />
            {selectedFile && (
              <div className="selected-file">
                <strong>Selected File:</strong> {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
              </div>
            )}
            
            <button 
              onClick={handleFileUpload}
              disabled={!selectedFile || uploading}
              className="upload-submit-btn"
            >
              {uploading ? 'Uploading...' : 'Upload File'}
            </button>
            
            {uploadMessage && (
              <div className={`upload-message ${uploadMessage.includes('successfully') ? 'success' : uploadMessage.includes('failed') ? 'error' : 'info'}`}>
                {uploadMessage}
              </div>
            )}
          </div>
          
          <div className="uploaded-files-section">
            <h4>Uploaded Files:</h4>
            {uploadedFiles.length === 0 ? (
              <p className="no-files">No files uploaded yet.</p>
            ) : (
              <ul className="uploaded-files-list">
                {uploadedFiles.map(f => (
                  <li key={f._id} className="file-item">
                    <div className="file-info">
                      <a href={f.url} target="_blank" rel="noopener noreferrer" className="file-link">
                        {f.name}
                      </a>
                      <div className="file-meta">
                        <span className="uploader-info">
                          Uploaded by: {f.uploaderName} ({f.uploaderTitle})
                        </span>
                        <span className="upload-date">
                          {formatDate(f.uploadedAt)}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default FacultyGroupList;