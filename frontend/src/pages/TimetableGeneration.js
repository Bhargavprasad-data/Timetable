import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';
import { 
  Calendar,
  CheckCircle,
  AlertTriangle,
  Play,
  ArrowLeft,
  Clock,
  Users,
  BookOpen,
  Building,
  Eye,
  Trash2,
  RefreshCw
} from 'lucide-react';
import api from '../utils/api';
import './TimetableGeneration.css';
import { getSections } from '../utils/helpers';

const TimetableGeneration = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStatus, setGenerationStatus] = useState(null);
  const [subjectHours, setSubjectHours] = useState({});
  const [departments, setDepartments] = useState([
    { _id: '1', name: 'CSE', code: 'CSE' },
    { _id: '2', name: 'ECE', code: 'ECE' },
    { _id: '3', name: 'EEE', code: 'EEE' },
    { _id: '4', name: 'MECH', code: 'MECH' }
  ]);
  const [departmentsLoading, setDepartmentsLoading] = useState(true);
  const [timetableForm, setTimetableForm] = useState({
    department: '',
    year: '',
    semester: '',
    section: '',
    periodsPerDay: 7,
    workingDaysPerWeek: 5
  });
  const [existingTimetables, setExistingTimetables] = useState([]);
  const [timetablesLoading, setTimetablesLoading] = useState(false);

  useEffect(() => {
    fetchDepartments();
    fetchExistingTimetables();
  }, []);

  // Reset subject hours when generation status changes
  useEffect(() => {
    if (generationStatus?.subjects?.list) {
      const initialHours = {};
      generationStatus.subjects.list.forEach(subject => {
        initialHours[subject.name] = 0;
      });
      setSubjectHours(initialHours);
    }
  }, [generationStatus]);

  const fetchDepartments = async () => {
    try {
      setDepartmentsLoading(true);
      console.log('🔍 Fetching departments...');
      
      const response = await api.get('/admin/departments');
      console.log('✅ Departments fetched:', response.data);
      console.log('📊 Number of departments:', response.data.length);
      response.data.forEach((dept, index) => {
        console.log(`  ${index + 1}. ${dept.name} (${dept.code}) - ID: ${dept._id}`);
      });
      
      setDepartments(response.data || []);
      if (!response.data || response.data.length === 0) {
        toast.warning('No departments available. Please add departments first.');
      }
    } catch (error) {
      console.error('❌ Failed to fetch departments:', error);
      console.error('Error response:', error.response?.data);
      console.error('Status:', error.response?.status);
      setDepartments([]);
      toast.error('Failed to fetch departments from the server.');
    } finally {
      setDepartmentsLoading(false);
    }
  };

  const checkTimetableGeneration = async () => {
    try {
      setLoading(true);
      const response = await api.post('/admin/check-timetable-generation', {
        department: timetableForm.department,
        year: parseInt(timetableForm.year),
        semester: parseInt(timetableForm.semester),
        section: timetableForm.section,
        periodsPerDay: parseInt(timetableForm.periodsPerDay),
        workingDaysPerWeek: parseInt(timetableForm.workingDaysPerWeek)
      });
      
      setGenerationStatus(response.data);
      console.log('✅ Timetable generation check successful:', response.data);
    } catch (error) {
      console.error('❌ Failed to check timetable generation: ', error);
      toast.error('Failed to check timetable generation');
    } finally {
      setLoading(false);
    }
  };

  const checkPrerequisites = async () => {
    try {
      setLoading(true);
      setGenerationStatus(null);
      console.log('🔍 Checking prerequisites for:', timetableForm);
      
      const requestData = {
        department: timetableForm.department,
        year: parseInt(timetableForm.year),
        semester: parseInt(timetableForm.semester),
        section: timetableForm.section,
        periodsPerDay: parseInt(timetableForm.periodsPerDay),
        workingDaysPerWeek: parseInt(timetableForm.workingDaysPerWeek)
      };
      
      const response = await api.post('/admin/check-timetable-prerequisites', requestData);
      setGenerationStatus(response.data);
      
      console.log('✅ Prerequisites check result:', response.data);
      
      if (response.data.canGenerate) {
        toast.success('✅ All prerequisites met! Ready to generate timetable.');
      } else {
        toast.warning('⚠️ Issues found. Check the details below.');
      }
    } catch (error) {
      console.error('❌ Failed to check prerequisites:', error);
      toast.error(error.response?.data?.message || 'Failed to check prerequisites');
    } finally {
      setLoading(false);
    }
  };

  const generateTimetable = async () => {
    try {
      setIsGenerating(true);
      
      // Debug logging
      console.log('🔍 Frontend form data:', timetableForm);
      console.log('🔍 Subject hours:', subjectHours);
      
      // Pre-check: ensure valid data exists for the selected combination
      let precheckPassed = false;
      try {
        console.log('🔍 Pre-checking timetable generation prerequisites...');
        const checkResponse = await api.post('/admin/check-timetable-generation', {
          department: timetableForm.department,
          year: parseInt(timetableForm.year),
          semester: parseInt(timetableForm.semester),
          section: timetableForm.section,
          periodsPerDay: parseInt(timetableForm.periodsPerDay),
          workingDaysPerWeek: parseInt(timetableForm.workingDaysPerWeek)
        });
        
        // If the check returns data with subjects, allow generation
        if (
          checkResponse.data &&
          checkResponse.data.subjects &&
          checkResponse.data.subjects.list &&
          checkResponse.data.subjects.list.length > 0
        ) {
          precheckPassed = true;
          console.log('✅ Pre-check passed: Valid data found for the selected combination');
        } else {
          toast.error('❌ No valid subjects/faculty/rooms found for this Department, Year, Semester, and Section combination. Please check your selection.');
          setIsGenerating(false);
          return;
        }
      } catch (err) {
        console.error('❌ Pre-check failed:', err);
        toast.error(
          err.response?.data?.message ||
          '❌ No valid subjects/faculty/rooms found for this Department, Year, Semester, and Section combination. Please check your selection.'
        );
        setIsGenerating(false);
        return;
      }
      
      // Only proceed if pre-check passed
      if (!precheckPassed) {
        setIsGenerating(false);
        return;
      }
      
      const requestData = {
        department: timetableForm.department,
        year: parseInt(timetableForm.year),
        semester: parseInt(timetableForm.semester),
        section: timetableForm.section,
        periodsPerDay: parseInt(timetableForm.periodsPerDay),
        workingDaysPerWeek: parseInt(timetableForm.workingDaysPerWeek),
        subjectHours: subjectHours
      };
      
      console.log('🔍 Request data being sent:', requestData);
      
      const response = await api.post('/admin/generate-timetable', requestData);
      
      console.log('✅ Timetable generated successfully:', response.data);
      toast.success('Timetable generated successfully!');
      
      // Refresh existing timetables
      await fetchExistingTimetables();
      
      // Navigate to view the new timetable
      if (response.data._id) {
        navigate(`/admin/timetable/view/${response.data._id}`);
      }
    } catch (error) {
      console.error('❌ Failed to generate timetable: ', error);
      toast.error(error.response?.data?.message || 'Failed to generate timetable');
    } finally {
      setIsGenerating(false);
    }
  };

  const fetchExistingTimetables = async () => {
    try {
      setTimetablesLoading(true);
      console.log('🔍 Fetching existing timetables...');
      
      const response = await api.get('/admin/timetables');
      console.log('✅ Existing timetables:', response.data);
      setExistingTimetables(response.data);
    } catch (error) {
      console.error('❌ Failed to fetch existing timetables:', error);
      toast.error('Failed to fetch existing timetables');
    } finally {
      setTimetablesLoading(false);
    }
  };

  const viewTimetable = (timetableId) => {
    navigate(`/admin/timetable/view/${timetableId}`);
  };

  const deleteTimetable = async (timetableId, timetableInfo) => {
    if (!window.confirm(`Are you sure you want to delete the timetable for ${timetableInfo}?`)) {
      return;
    }

    try {
      await api.delete(`/admin/timetables/${timetableId}`);
      toast.success('Timetable deleted successfully!');
      fetchExistingTimetables(); // Refresh the list
    } catch (error) {
      console.error('❌ Failed to delete timetable:', error);
      toast.error(error.response?.data?.message || 'Failed to delete timetable');
    }
  };

  const isFormValid = () => {
    return timetableForm.department && 
           timetableForm.year && 
           timetableForm.semester && 
           timetableForm.section &&
           timetableForm.periodsPerDay >= 1 &&
           timetableForm.periodsPerDay <= 10 &&
           timetableForm.workingDaysPerWeek >= 1 &&
           timetableForm.workingDaysPerWeek <= 7;
  };

  // Build code-to-name map for department display
  const codeToName = useMemo(() => {
    const map = {};
    departments.forEach(dept => { map[dept.code] = dept.name; });
    return map;
  }, [departments]);

  const sections = getSections();

  return (
    <div className="timetable-generation">
      <div className="timetable-generation-container">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="timetable-generation-header"
        >
          <button
            onClick={() => navigate('/dashboard')}
            className="back-button"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Dashboard
          </button>
          <h1 className="timetable-generation-title">Timetable Generator</h1>
          <p className="timetable-generation-subtitle">Generate timetables for departments and sections</p>
        </motion.div>

        {/* Generation Form */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="timetable-generation-form"
        >
          <div className="form-card">
            <h2 className="form-title">Generate New Timetable</h2>
            
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Department</label>
                <select
                  value={timetableForm.department}
                  onChange={(e) => setTimetableForm({ ...timetableForm, department: e.target.value })}
                  className="form-select"
                >
                  <option value="">Select Department</option>
                  {departments.map(dept => (
                    <option key={dept._id} value={dept.name}>
                      {dept.name}
                    </option>
                  ))}
                </select>
              </div>
              
              <div className="form-group">
                <label className="form-label">Year</label>
                <select
                  value={timetableForm.year}
                  onChange={(e) => setTimetableForm({ ...timetableForm, year: e.target.value })}
                  className="form-select"
                >
                  <option value="">Select Year</option>
                  <option value="1">1st Year</option>
                  <option value="2">2nd Year</option>
                  <option value="3">3rd Year</option>
                  <option value="4">4th Year</option>
                </select>
              </div>
              
              <div className="form-group">
                <label className="form-label">Semester</label>
                <select
                  value={timetableForm.semester}
                  onChange={(e) => setTimetableForm({ ...timetableForm, semester: e.target.value })}
                  className="form-select"
                >
                  <option value="">Select Semester</option>
                  <option value="1">Semester 1</option>
                  <option value="2">Semester 2</option>
                  <option value="3">Semester 3</option>
                  <option value="4">Semester 4</option>
                  <option value="5">Semester 5</option>
                  <option value="6">Semester 6</option>
                  <option value="7">Semester 7</option>
                  <option value="8">Semester 8</option>
                </select>
              </div>
              
              <div className="form-group">
                <label className="form-label">Section</label>
                <select
                  value={timetableForm.section}
                  onChange={(e) => setTimetableForm({ ...timetableForm, section: e.target.value })}
                  className="form-select"
                >
                  <option value="">Select Section</option>
                  {sections.map(section => (
                    <option key={section} value={section}>
                      Section {section}
                    </option>
                  ))}
                </select>
              </div>
              
              <div className="form-group">
                <label className="form-label">Periods Per Day</label>
                <select
                  value={timetableForm.periodsPerDay}
                  onChange={(e) => setTimetableForm({ ...timetableForm, periodsPerDay: parseInt(e.target.value) })}
                  className="form-select"
                >
                  <option value="4">4 Periods</option>
                  <option value="5">5 Periods</option>
                  <option value="6">6 Periods</option>
                  <option value="7">7 Periods</option>
                  <option value="8">8 Periods</option>
                  <option value="9">9 Periods</option>
                  <option value="10">10 Periods</option>
                </select>
              </div>
              
              <div className="form-group">
                <label className="form-label">Working Days Per Week</label>
                <select
                  value={timetableForm.workingDaysPerWeek}
                  onChange={(e) => setTimetableForm({ ...timetableForm, workingDaysPerWeek: parseInt(e.target.value) })}
                  className="form-select"
                >
                  <option value="5">5 Days (Monday-Friday)</option>
                  <option value="6">6 Days (Monday-Saturday)</option>
                  <option value="7">7 Days (Monday-Sunday)</option>
                </select>
              </div>
            </div>

            <div className="form-actions">
              
              <button
                onClick={checkTimetableGeneration}
                disabled={!isFormValid() || loading}
                className="check-button"
              >
                {loading ? (
                  <>
                    <div className="loading w-4 h-4 mr-2"></div>
                    Checking...
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Check Generation
                  </>
                )}
              </button>
              
              <button
                onClick={generateTimetable}
                disabled={!generationStatus?.canGenerate || isGenerating}
                className="generate-button"
              >
                {isGenerating ? (
                  <>
                    <div className="loading w-4 h-4 mr-2"></div>
                    Generating...
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 mr-2" />
                    Generate Timetable
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.div>

        {/* Generation Status */}
        {generationStatus && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="generation-status"
          >
            <div className={`status-card ${generationStatus.canGenerate ? 'success' : 'warning'}`}>
              <div className="status-header">
                {generationStatus.canGenerate ? (
                  <CheckCircle className="w-6 h-6 text-green-600" />
                ) : (
                  <AlertTriangle className="w-6 h-6 text-yellow-600" />
                )}
                <h3 className="status-title">
                  {generationStatus.canGenerate ? 'Ready to Generate' : 'Issues Found'}
                </h3>
              </div>
              
              <p className="status-message">{generationStatus.message}</p>
              
              {/* Detailed Prerequisites Information */}
              {generationStatus.subjects && (
                <div className="prerequisites-details">
                  <div className="prerequisites-section">
                    <h4 className="prerequisites-title">
                      <BookOpen className="w-5 h-5 text-blue-600" />
                      Subjects ({generationStatus.subjects.total})
                    </h4>
                    {generationStatus.subjects.list.length > 0 ? (
                      <div className="subjects-list">
                        {generationStatus.subjects.list.map((subject, index) => (
                          <div key={index} className="subject-item">
                            <span className="subject-name">{subject.name}</span>
                            <span className="subject-code">({subject.code})</span>
                            <span className="subject-departments">
                              {Array.isArray(subject.departments) ? subject.departments.join(', ') : subject.departments}
                            </span>
                            <div className="subject-hours-input">
                              <label className="hours-label">Hours:</label>
                              <input
                                type="number"
                                min="0"
                                max="10"
                                value={subjectHours[subject.name] || 0}
                                onChange={(e) => setSubjectHours({
                                  ...subjectHours,
                                  [subject.name]: parseInt(e.target.value) || 0
                                })}
                                className="hours-input"
                                placeholder="0"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="no-data">No subjects found</p>
                    )}
                  </div>

                  <div className="prerequisites-section">
                    <h4 className="prerequisites-title">
                      <Users className="w-5 h-5 text-purple-600" />
                      Faculty ({generationStatus.faculty?.total || 0})
                    </h4>
                    {generationStatus.faculty?.list && generationStatus.faculty.list.length > 0 ? (
                      <div className="faculty-list">
                        {generationStatus.faculty.list.map((faculty, index) => (
                          <div key={index} className="faculty-item">
                            <div className="faculty-info">
                              <span className="faculty-name">{faculty.name}</span>
                              <span className="faculty-subjects">
                                Subjects: {faculty.subjects.join(', ')}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="no-data">No faculty found</p>
                    )}
                  </div>

                  <div className="prerequisites-section">
                    <h4 className="prerequisites-title">
                      <Building className="w-5 h-5 text-orange-600" />
                      Rooms ({generationStatus.rooms?.total || 0})
                    </h4>
                    {generationStatus.rooms?.list && generationStatus.rooms.list.length > 0 ? (
                      <div className="rooms-list">
                        {generationStatus.rooms.list.map((room, index) => (
                          <div key={index} className="room-item">
                            <span className="room-number">{room.roomNumber}</span>
                            <span className="room-capacity">Capacity: {room.capacity}</span>
                            {room.isLab && <span className="room-lab">Lab</span>}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="no-data">No rooms found</p>
                    )}
                  </div>
                </div>
              )}

              {generationStatus.summary && (
                <div className="status-summary">
                  <div className="summary-grid">
                    <div className="summary-item">
                      <BookOpen className="w-5 h-5 text-blue-600" />
                      <span className="summary-label">Subjects</span>
                      <span className="summary-value">{generationStatus.summary.subjects}</span>
                    </div>
                    <div className="summary-item">
                      <Users className="w-5 h-5 text-purple-600" />
                      <span className="summary-label">Faculty</span>
                      <span className="summary-value">{generationStatus.summary.faculty}</span>
                    </div>
                    <div className="summary-item">
                      <Building className="w-5 h-5 text-orange-600" />
                      <span className="summary-label">Rooms</span>
                      <span className="summary-value">{generationStatus.summary.rooms}</span>
                    </div>
                    <div className="summary-item">
                      <Clock className="w-5 h-5 text-green-600" />
                      <span className="summary-label">Periods Needed</span>
                      <span className="summary-value">{generationStatus.summary.totalPeriodsNeeded}</span>
                    </div>
                  </div>
                </div>
              )}
              
              {generationStatus.issues && generationStatus.issues.length > 0 && (
                <div className="status-issues">
                  <h4 className="issues-title">Issues to Resolve:</h4>
                  <ul className="issues-list">
                    {generationStatus.issues.map((issue, index) => (
                      <li key={index} className="issue-item">
                        <AlertTriangle className="w-4 h-4 text-yellow-500" />
                        {issue}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* Existing Timetables */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="existing-timetables"
        >
          <div className="timetables-header">
            <h2 className="timetables-title">Existing Timetables</h2>
            <button
              onClick={fetchExistingTimetables}
              disabled={timetablesLoading}
              className="refresh-button"
            >
              <RefreshCw className={`w-4 h-4 ${timetablesLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>

          {timetablesLoading ? (
            <div className="loading-state">
              <div className="loading"></div>
              <p>Loading timetables...</p>
            </div>
          ) : existingTimetables.length === 0 ? (
            <div className="empty-state">
              <Calendar className="w-12 h-12 text-gray-400" />
              <h3>No timetables found</h3>
              <p>Generate your first timetable using the form above.</p>
            </div>
          ) : (
            <div className="timetables-grid">
              {existingTimetables.map((timetable, index) => (
                <div key={timetable._id} className="timetable-card">
                  <div className="timetable-info">
                    <h3>{codeToName[timetable.department] || timetable.department} Year {timetable.year} Semester {timetable.semester} Section {timetable.section}</h3>
                    <p className="timetable-meta">
                      Generated by: {timetable.generatedBy?.name || 'Unknown'}
                    </p>
                  </div>
                  <div className="timetable-actions">
                    <button
                      onClick={() => navigate(`/admin/timetable/view/${timetable._id}`)}
                      className="view-button"
                    >
                      <Eye className="w-4 h-4" />
                      View
                    </button>
                    <button
                      onClick={() => deleteTimetable(timetable._id, `${codeToName[timetable.department] || timetable.department} Year ${timetable.year} Semester ${timetable.semester} Section ${timetable.section}`)}
                      className="delete-button"
                    >
                      <Trash2 className="w-4 h-4" />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default TimetableGeneration; 