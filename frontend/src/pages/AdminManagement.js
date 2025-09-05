import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { toast } from 'react-toastify';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Save, 
  X,
  ArrowLeft
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../utils/api';
import './AdminManagement.css';

const AdminManagement = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingItem, setEditingItem] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ isPeriod: true });
  const [availableSubjects, setAvailableSubjects] = useState([]);
  const [availableDepartments, setAvailableDepartments] = useState([]);
  const [availableFaculty, setAvailableFaculty] = useState([]);

  const navigate = useNavigate();
  const { type } = useParams();

  const getTypeConfig = (isEditing = false) => {
    console.log('🔧 Generating type config with:', {
      availableSubjects: availableSubjects.length,
      availableDepartments: availableDepartments.length,
      isEditing
    });
    
    return {
    departments: {
      title: 'Department Management',
      endpoint: '/admin/departments',
      fields: [
        { name: 'name', label: 'Department Name', type: 'text', required: true },
        { name: 'code', label: 'Department Code', type: 'text', required: true },
        { name: 'description', label: 'Description', type: 'textarea', required: false }
      ]
    },
    subjects: {
      title: 'Subject Management',
      endpoint: '/admin/subjects',
      fields: [
        { name: 'name', label: 'Subject Name', type: 'text', required: true },
        { name: 'code', label: 'Subject Code', type: 'text', required: true },
        { name: 'departments', label: 'Departments', type: 'multiselect', options: availableDepartments
          .map(dept => ({ value: dept.name, label: `${dept.name} (${dept.code})` })), required: true },
        { name: 'year', label: 'Year', type: 'select', options: [1, 2, 3, 4], required: true },
        { name: 'semester', label: 'Semester', type: 'select', options: [1, 2, 3, 4, 5, 6, 7, 8], required: true },
        { name: 'sections', label: 'Sections', type: 'multiselect', options: [
          { value: 'A', label: 'Section A' },
          { value: 'B', label: 'Section B' },
          { value: 'C', label: 'Section C' },
          { value: 'D', label: 'Section D' },
          { value: 'E', label: 'Section E' }
        ], required: true },
        { name: 'isPeriod', label: 'Is Period', type: 'checkbox', required: false, default: true, onChange: (formData, setFormData) => {
          if (!formData.isPeriod) setFormData({ ...formData, isLab: true });
          else setFormData({ ...formData, isLab: false });
        } },
        { name: 'periodsPerWeek', label: 'Periods per Week', type: 'number', min: 1, max: 8, required: true, showWhen: 'isPeriod' },
        { name: 'isLab', label: 'Is Lab', type: 'checkbox', required: false, onChange: (formData, setFormData) => {
          if (formData.isLab) setFormData({ ...formData, isPeriod: false });
          else setFormData({ ...formData, isPeriod: true });
        } },
        { name: 'labPeriods', label: 'Lab Periods per Week', type: 'number', min: 0, max: 4, required: false, showWhen: 'isLab' },
        { name: 'labs', label: 'Labs', type: 'customLabSelect', showWhen: 'isLab' },
        { name: 'description', label: 'Description', type: 'textarea', required: false }
      ]
    },
    faculty: {
      title: 'Faculty Management',
      endpoint: '/admin/faculty',
      fields: [
        { name: 'title', label: 'Title', type: 'select', options: ['Dr', 'Mr', 'Mrs'], required: true },
        { name: 'name', label: 'Name', type: 'text', required: true },
        { name: 'email', label: 'Email', type: 'email', required: true },
        { name: 'password', label: 'Password', type: 'password', required: true },
        { name: 'facultyId', label: 'Faculty ID', type: 'text', required: true },
        { name: 'facultyAssignments', label: '📋 Faculty Assignments', type: 'customFacultyAssignment' }
      ]
    },
    rooms: {
      title: 'Room Management',
      endpoint: '/admin/rooms',
      fields: [
        { name: 'roomNumber', label: 'Room Number', type: 'text', required: true },
        { name: 'capacity', label: 'Capacity', type: 'number', min: 1, required: true },
        { name: 'roomAssignments', label: '📋 Room Assignments', type: 'customRoomAssignment' }
      ]
    }
  };
  };

  const typeConfig = useMemo(() => getTypeConfig(!!editingItem), [editingItem, availableSubjects, availableDepartments]);

  const config = useMemo(() => typeConfig[type], [typeConfig, type]);

  const fetchItems = async () => {
    try {
      setLoading(true);
      console.log('🔍 Fetching items from:', config.endpoint);
      
      // Check if user is authenticated
      const token = localStorage.getItem('token');
      if (!token) {
        console.error('❌ No authentication token found');
        toast.error('Please login to access this page');
        return;
      }

      const response = await api.get(config.endpoint);
      console.log('✅ Fetch successful:', response.data.length, 'items');
      setItems(response.data);
    } catch (error) {
      console.error(`❌ Failed to fetch ${type}:`, error);
      console.error('Error response:', error.response?.data);
      console.error('Status:', error.response?.status);
      
      if (error.response?.status === 401) {
        toast.error('Authentication failed. Please login again.');
      } else if (error.response?.status === 403) {
        toast.error('Access denied. Admin privileges required.');
      } else {
        toast.error(`Failed to fetch ${type}: ${error.response?.data?.message || error.message}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailableData = async () => {
    try {
      console.log('🔍 Fetching available data...');
      
      // Fetch available subjects for faculty assignment
      const subjectsResponse = await api.get('/admin/subjects');
      console.log('✅ Available subjects:', subjectsResponse.data.length);
      setAvailableSubjects(subjectsResponse.data);
      
      // Fetch available departments
      const departmentsResponse = await api.get('/admin/departments');
      console.log('✅ Available departments:', departmentsResponse.data.length);
      setAvailableDepartments(departmentsResponse.data);
      
      // Fetch available faculty
      const facultyResponse = await api.get('/admin/faculty');
      setAvailableFaculty(facultyResponse.data);
      console.log('✅ Available faculty:', facultyResponse.data.length);
      
      console.log('✅ Available data fetched successfully');
    } catch (error) {
      console.error('❌ Failed to fetch available data:', error);
    }
  };

  useEffect(() => {
    if (type && config && config.endpoint) {
      fetchItems();
      fetchAvailableData();
    }
  }, [type]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      let processedData = { ...formData };
      
      if (type === 'faculty') {
        // Handle faculty assignments
        if (!processedData.facultyAssignments) {
          processedData.facultyAssignments = [];
        }
        
        // Extract departments and subjects from assignments for backward compatibility
        const allDepartments = new Set();
        const allSubjects = new Set();
        
        processedData.facultyAssignments.forEach(assignment => {
          if (assignment.department) {
            allDepartments.add(assignment.department);
          }
          if (assignment.subject) {
            allSubjects.add(assignment.subject);
          }
        });
        
        processedData.departments = Array.from(allDepartments);
        processedData.subjects = Array.from(allSubjects);

        // Only send password if not editing or if password is non-empty
        if (editingItem && (!processedData.password || processedData.password === '')) {
          delete processedData.password;
        }
      }
      
      if (type === 'subjects') {
        if (processedData.periodsPerWeek) {
          processedData.periodsPerWeek = parseInt(processedData.periodsPerWeek);
        }
        if (processedData.year) {
          processedData.year = parseInt(processedData.year);
        }
        if (processedData.semester) {
          processedData.semester = parseInt(processedData.semester);
        }
        if (processedData.labPeriods) {
          processedData.labPeriods = parseInt(processedData.labPeriods);
        } else if (processedData.isLab && !processedData.labPeriods) {
          processedData.labPeriods = 0;
        }
        
        // Handle departments array for subjects
        if (Array.isArray(processedData.departments)) {
          processedData.departments = processedData.departments;
        } else if (typeof processedData.departments === 'string' && processedData.departments.trim()) {
          processedData.departments = processedData.departments.split(',').map(s => s.trim()).filter(s => s);
        } else if (!processedData.departments) {
          processedData.departments = [];
        }
        
        // Debug logging for departments
        console.log('🔍 Processing departments for subject:', {
          original: processedData.departments,
          isArray: Array.isArray(processedData.departments),
          length: processedData.departments?.length
        });
      }
      
      if (type === 'rooms') {
        if (processedData.capacity) {
          processedData.capacity = parseInt(processedData.capacity);
        }
        
        // Handle room assignments
        if (!processedData.roomAssignments) {
          processedData.roomAssignments = [];
        }
        
        // Extract departments from assignments for backward compatibility
        const allDepartments = new Set();
        processedData.roomAssignments.forEach(assignment => {
          if (assignment.department) {
            allDepartments.add(assignment.department);
          }
        });
        processedData.departments = Array.from(allDepartments);
        

      }

      console.log('📤 Submitting data:', processedData);

      if (editingItem) {
        console.log('🔄 Updating item:', editingItem._id);
        await api.put(`${config.endpoint}/${editingItem._id}`, processedData);
        toast.success(`${config.title} updated successfully`);
      } else {
        console.log('➕ Adding new item');
        await api.post(config.endpoint, processedData);
        toast.success(`${config.title} added successfully`);
      }
      
      setShowForm(false);
      setEditingItem(null);
      setFormData({});
      fetchItems();
    } catch (error) {
      console.error(`❌ Failed to ${editingItem ? 'update' : 'add'} ${type}:`, error);
      console.error('Error response:', error.response?.data);
      console.error('Status:', error.response?.status);
      
      if (error.response?.status === 401) {
        toast.error('Authentication failed. Please login again.');
      } else if (error.response?.status === 403) {
        toast.error('Access denied. Admin privileges required.');
      } else {
        toast.error(error.response?.data?.message || `Failed to ${editingItem ? 'update' : 'add'} ${type}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = () => {
    setEditingItem(null);
    setFormData({ isPeriod: true });
    setShowForm(true);
    fetchAvailableData(); // Already present, ensures both departments and subjects are fetched
  };

  const handleEdit = (item) => {
    setEditingItem(item);
    let formDataToSet = { ...item };
    
    if (type === 'faculty') {
      // Handle faculty assignments
      if (!item.facultyAssignments) {
        formDataToSet.facultyAssignments = [];
      }
      
      // For backward compatibility, if no assignments exist, create them from old data
      if (!item.facultyAssignments || item.facultyAssignments.length === 0) {
        const assignments = [];
        
        if (item.subjects && item.subjects.length > 0) {
          item.subjects.forEach(subject => {
            assignments.push({
              subject: subject,
              year: 3, // Default values
              semester: 5,
              department: item.departments ? item.departments[0] : 'Cyber Security',
              sections: ['A']
            });
          });
        }
        
        formDataToSet.facultyAssignments = assignments;
      }
    }
    
    if (type === 'subjects') {
      console.log('🔍 Loading subject for edit:', {
        item: item,
        departments: item.departments,
        department: item.department,
        isArray: Array.isArray(item.departments)
      });
      
      if (Array.isArray(item.departments)) {
        formDataToSet.departments = item.departments; // Keep as array for multiselect
      } else if (item.department) {
        // Handle legacy single department field
        formDataToSet.departments = [item.department];
      }
      
      console.log('🔍 Form data set for subject:', formDataToSet.departments);
    }
    
    if (type === 'rooms') {
      // Handle room assignments
      if (!item.roomAssignments) {
        formDataToSet.roomAssignments = [];
      }
      
      // For backward compatibility, if no assignments exist, create them from old data
      if (!item.roomAssignments || item.roomAssignments.length === 0) {
        const assignments = [];
        
        if (item.departments && item.departments.length > 0) {
          assignments.push({
            year: 3, // Default values
            semester: 5,
            department: item.departments[0],
            sections: ['A']
          });
        }
        
        formDataToSet.roomAssignments = assignments;
      }
      

    }
    
    setFormData(formDataToSet);
    setShowForm(true);
    fetchAvailableData(); // Already present, ensures both departments and subjects are fetched
  };

  const handleDelete = async (id) => {
    if (window.confirm(`Are you sure you want to delete this ${type.slice(0, -1)}?`)) {
      try {
        console.log('🗑️ Deleting item:', id);
        await api.delete(`${config.endpoint}/${id}`);
        toast.success(`${config.title} deleted successfully`);
        fetchItems();
      } catch (error) {
        console.error(`❌ Failed to delete ${type}:`, error);
        console.error('Error response:', error.response?.data);
        console.error('Status:', error.response?.status);
        
        if (error.response?.status === 401) {
          toast.error('Authentication failed. Please login again.');
        } else if (error.response?.status === 403) {
          toast.error('Access denied. Admin privileges required.');
        } else if (error.response?.status === 404) {
          toast.error(`${type.slice(0, -1)} not found`);
        } else {
          toast.error(error.response?.data?.message || `Failed to delete ${type}`);
        }
      }
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingItem(null);
    setFormData({});
  };

  const handleRemoveSubject = async (facultyId, subjectName) => {
    if (window.confirm(`Are you sure you want to remove "${subjectName}" from this faculty?`)) {
      try {
        console.log('🗑️ Removing subject:', subjectName, 'from faculty:', facultyId);
        await api.delete(`/admin/faculty/${facultyId}/subjects/${encodeURIComponent(subjectName)}`);
        toast.success(`Subject "${subjectName}" removed successfully`);
        fetchItems(); // Refresh the list
      } catch (error) {
        console.error('❌ Failed to remove subject:', error);
        console.error('Error response:', error.response?.data);
        console.error('Status:', error.response?.status);
        
        if (error.response?.status === 401) {
          toast.error('Authentication failed. Please login again.');
        } else if (error.response?.status === 403) {
          toast.error('Access denied. Admin privileges required.');
        } else if (error.response?.status === 404) {
          toast.error('Faculty or subject not found');
        } else {
          toast.error(error.response?.data?.message || `Failed to remove subject "${subjectName}"`);
        }
      }
    }
  };

  const handleRemoveDepartment = async (facultyId, departmentName) => {
    if (window.confirm(`Are you sure you want to remove "${departmentName}" from this faculty?`)) {
      try {
        console.log('🗑️ Removing department:', departmentName, 'from faculty:', facultyId);
        await api.delete(`/admin/faculty/${facultyId}/departments/${encodeURIComponent(departmentName)}`);
        toast.success(`Department "${departmentName}" removed successfully`);
        fetchItems(); // Refresh the list
      } catch (error) {
        console.error('❌ Failed to remove department:', error);
        console.error('Error response:', error.response?.data);
        console.error('Status:', error.response?.status);
        
        if (error.response?.status === 401) {
          toast.error('Authentication failed. Please login again.');
        } else if (error.response?.status === 403) {
          toast.error('Access denied. Admin privileges required.');
        } else if (error.response?.status === 404) {
          toast.error('Faculty or department not found');
        } else {
          toast.error(error.response?.data?.message || `Failed to remove department "${departmentName}"`);
        }
      }
    }
  };

  const handleRemoveAssignment = async (facultyId, assignmentIndex) => {
    if (window.confirm(`Are you sure you want to remove this assignment?`)) {
      try {
        console.log('🗑️ Removing assignment index:', assignmentIndex, 'from faculty:', facultyId);
        await api.delete(`/admin/faculty/${facultyId}/assignments/${assignmentIndex}`);
        toast.success(`Assignment removed successfully`);
        fetchItems(); // Refresh the list
      } catch (error) {
        console.error('❌ Failed to remove assignment:', error);
        console.error('Error response:', error.response?.data);
        console.error('Status:', error.response?.status);
        
        if (error.response?.status === 401) {
          toast.error('Authentication failed. Please login again.');
        } else if (error.response?.status === 403) {
          toast.error('Access denied. Admin privileges required.');
        } else if (error.response?.status === 404) {
          toast.error('Faculty or assignment not found');
        } else {
          toast.error(error.response?.data?.message || `Failed to remove assignment`);
        }
      }
    }
  };

  const renderFormField = (field) => {
    const { name, label, type: fieldType, required, options, min, max } = field;
    
    switch (fieldType) {
      case 'select':
        // Special handling for labType field with custom option
        if (name === 'labType') {
          return (
            <div className="form-group">
              <label className="form-label">{label}</label>
              <select
                name={name}
                value={formData[name] || ''}
                onChange={(e) => setFormData({ ...formData, [name]: e.target.value })}
                className="form-select"
                required={required}
              >
                <option value="">Select {label}</option>
                {options.map(option => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
              {(formData[name] === 'Custom' || formData[name] === '+ Add New Lab') && (
                <div className="mt-2">
                  <input
                    type="text"
                    name="customLabType"
                    placeholder={formData[name] === '+ Add New Lab' ? "Enter new lab name (e.g., Einstein, Newton, Tesla)" : "Enter custom lab name"}
                    value={formData.customLabType || ''}
                    onChange={(e) => setFormData({ ...formData, customLabType: e.target.value })}
                    className="form-input"
                    required={required}
                  />
                  {formData[name] === '+ Add New Lab' && (
                    <p className="text-sm text-gray-600 mt-1">
                      💡 Hint: Add descriptive lab names like "Einstein Lab", "Newton Lab", or "Tesla Lab"
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        }
        
        return (
          <div className="form-group">
            <label className="form-label">{label}</label>
            <select
              name={name}
              value={formData[name] || ''}
              onChange={(e) => setFormData({ ...formData, [name]: e.target.value })}
              className="form-select"
              required={required}
            >
              <option value="">Select {label}</option>
              {options.map(option => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </div>
        );
      
      case 'multiselect':
        return (
          <div className="form-group">
            <label className="form-label">{label}</label>
            <div className="multiselect-container">
              {options.map(option => (
                <label key={option.value} className="multiselect-option">
                  <input
                    type="checkbox"
                    checked={formData[name]?.includes(option.value) || false}
                    onChange={(e) => {
                      const currentSubjects = formData[name] || [];
                      if (e.target.checked) {
                        setFormData({ ...formData, [name]: [...currentSubjects, option.value] });
                      } else {
                        setFormData({ ...formData, [name]: currentSubjects.filter(subject => subject !== option.value) });
                      }
                    }}
                    className="multiselect-checkbox"
                  />
                  <span className="multiselect-label">{option.label}</span>
                </label>
              ))}
            </div>
          </div>
        );
      
      case 'textarea':
        return (
          <div className="form-group">
            <label className="form-label">{label}</label>
            <textarea
              name={name}
              value={formData[name] || ''}
              onChange={(e) => setFormData({ ...formData, [name]: e.target.value })}
              className="form-input"
              rows="3"
              required={required}
            />
          </div>
        );
      
      case 'checkbox':
        if (name === 'isPeriod' || name === 'isLab') {
          return (
            <div className="form-group">
              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  name={name}
                  checked={!!formData[name]}
                  onChange={(e) => {
                    if (name === 'isPeriod') {
                      setFormData({ ...formData, isPeriod: e.target.checked, isLab: false });
                    } else {
                      setFormData({ ...formData, isLab: e.target.checked, isPeriod: false });
                    }
                  }}
                  className="form-checkbox"
                />
                <span className="form-label">{label}</span>
              </label>
            </div>
          );
        }
        return (
          <div className="form-group">
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                name={name}
                checked={formData[name] || false}
                onChange={(e) => setFormData({ ...formData, [name]: e.target.checked })}
                className="form-checkbox"
              />
              <span className="form-label">{label}</span>
            </label>
          </div>
        );
      
      case 'number':
        return (
          <div className="form-group">
            <label className="form-label">{label}</label>
            <input
              type="number"
              name={name}
              value={formData[name] || ''}
              onChange={(e) => setFormData({ ...formData, [name]: e.target.value })}
              className="form-input"
              min={min}
              max={max}
              required={required}
            />
          </div>
        );
      
      case 'customLabSelect':
        // Predefined labs
        const predefinedLabs = ['Raman', 'Bose', 'Gauss'];
        return (
          <div className="form-group">
            <label className="form-label">{label}</label>
            <div className="multiselect-container">
              {predefinedLabs.map(lab => (
                <label key={lab} className="multiselect-option">
                  <input
                    type="checkbox"
                    checked={formData.labs?.includes(lab) || false}
                    onChange={e => {
                      const currentLabs = formData.labs || [];
                      if (e.target.checked) {
                        setFormData({ ...formData, labs: [...currentLabs, lab] });
                      } else {
                        setFormData({ ...formData, labs: currentLabs.filter(l => l !== lab) });
                      }
                    }}
                    className="multiselect-checkbox"
                  />
                  <span className="multiselect-label">{lab}</span>
                </label>
              ))}
              {/* Custom labs */}
              {formData.labs && formData.labs.filter(lab => !predefinedLabs.includes(lab)).map(lab => (
                <label key={lab} className="multiselect-option">
                  <input
                    type="checkbox"
                    checked={true}
                    onChange={() => {
                      setFormData({ ...formData, labs: formData.labs.filter(l => l !== lab) });
                    }}
                    className="multiselect-checkbox"
                  />
                  <span className="multiselect-label">{lab}</span>
                </label>
              ))}
            </div>
            <div className="mt-2 flex items-center gap-2">
              <input
                type="text"
                placeholder="Add custom lab name"
                value={formData.newLabName || ''}
                onChange={e => setFormData({ ...formData, newLabName: e.target.value })}
                className="form-input"
                style={{ width: 180 }}
              />
              <button
                type="button"
                className="btn btn-primary"
                style={{ padding: '0.25rem 0.75rem', fontSize: '0.9em' }}
                onClick={() => {
                  if (formData.newLabName && !formData.labs?.includes(formData.newLabName)) {
                    setFormData({
                      ...formData,
                      labs: [...(formData.labs || []), formData.newLabName],
                      newLabName: ''
                    });
                  }
                }}
              >
                + Add
              </button>
            </div>
          </div>
        );
      
      case 'customFacultyAssignment':
        return (
          <div className="form-group">
            <label className="form-label">{label}</label>
            <div className="faculty-assignments-container">
              {formData.facultyAssignments && formData.facultyAssignments.map((assignment, index) => (
                <div key={index} className="assignment-form-card">
                  <div className="assignment-form-header">
                    <h4>Assignment #{index + 1}</h4>
                    <button
                      type="button"
                      onClick={() => {
                        const newAssignments = formData.facultyAssignments.filter((_, i) => i !== index);
                        setFormData({ ...formData, facultyAssignments: newAssignments });
                      }}
                      className="remove-assignment-btn"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="assignment-form-grid">
                    <div className="form-field-group">
                      <label className="form-field-label">📚 Subject</label>
                      <select
                        value={assignment.subject || ''}
                        onChange={e => {
                          const newAssignments = [...formData.facultyAssignments];
                          newAssignments[index].subject = e.target.value;
                          setFormData({ ...formData, facultyAssignments: newAssignments });
                        }}
                        className="form-input"
                      >
                        <option value="">Select Subject</option>
                        {availableSubjects.map(subject => (
                          <option key={subject._id} value={subject.name}>
                            {subject.name} ({subject.code})
                          </option>
                        ))}
                      </select>
                    </div>
                    
                    <div className="form-field-group">
                      <label className="form-field-label">📅 Year</label>
                      <select
                        value={assignment.year || ''}
                        onChange={e => {
                          const newAssignments = [...formData.facultyAssignments];
                          newAssignments[index].year = parseInt(e.target.value);
                          setFormData({ ...formData, facultyAssignments: newAssignments });
                        }}
                        className="form-input"
                      >
                        <option value="">Select Year</option>
                        {[1, 2, 3, 4].map(year => (
                          <option key={year} value={year}>Year {year}</option>
                        ))}
                      </select>
                    </div>
                    
                    <div className="form-field-group">
                      <label className="form-field-label">📖 Semester</label>
                      <select
                        value={assignment.semester || ''}
                        onChange={e => {
                          const newAssignments = [...formData.facultyAssignments];
                          newAssignments[index].semester = parseInt(e.target.value);
                          setFormData({ ...formData, facultyAssignments: newAssignments });
                        }}
                        className="form-input"
                      >
                        <option value="">Select Semester</option>
                        {[1, 2, 3, 4, 5, 6, 7, 8].map(sem => (
                          <option key={sem} value={sem}>Semester {sem}</option>
                        ))}
                      </select>
                    </div>
                    
                    <div className="form-field-group">
                      <label className="form-field-label">🏢 Department</label>
                      <select
                        value={assignment.department || ''}
                        onChange={e => {
                          const newAssignments = [...formData.facultyAssignments];
                          newAssignments[index].department = e.target.value;
                          setFormData({ ...formData, facultyAssignments: newAssignments });
                        }}
                        className="form-input"
                      >
                        <option value="">Select Department</option>
                        {availableDepartments.map(dept => (
                          <option key={dept._id} value={dept.name}>
                            {dept.name} ({dept.code})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  
                  <div className="form-field-group">
                    <label className="form-field-label">📋 Sections</label>
                    <div className="sections-selection">
                      {['A', 'B', 'C', 'D', 'E'].map(section => (
                        <label key={section} className="section-option">
                          <input
                            type="checkbox"
                            checked={assignment.sections?.includes(section) || false}
                            onChange={e => {
                              const newAssignments = [...formData.facultyAssignments];
                              if (!newAssignments[index].sections) newAssignments[index].sections = [];
                              if (e.target.checked) {
                                newAssignments[index].sections.push(section);
                              } else {
                                newAssignments[index].sections = newAssignments[index].sections.filter(s => s !== section);
                              }
                              setFormData({ ...formData, facultyAssignments: newAssignments });
                            }}
                          />
                          <span className="section-option-text">Section {section}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={() => {
                  const newAssignments = [...(formData.facultyAssignments || []), {
                    subject: '',
                    year: '',
                    semester: '',
                    department: '',
                    sections: []
                  }];
                  setFormData({ ...formData, facultyAssignments: newAssignments });
                }}
                className="add-assignment-btn"
              >
                ➕ Add New Assignment
              </button>
            </div>
          </div>
        );
      
      case 'customRoomAssignment':
        return (
          <div className="form-group">
            <label className="form-label">{label}</label>
            <div className="room-assignments-container">
              {formData.roomAssignments && formData.roomAssignments.map((assignment, index) => (
                <div key={index} className="assignment-form-card">
                  <div className="assignment-form-header">
                    <h4>Assignment #{index + 1}</h4>
                    <button
                      type="button"
                      onClick={() => {
                        const newAssignments = formData.roomAssignments.filter((_, i) => i !== index);
                        setFormData({ ...formData, roomAssignments: newAssignments });
                      }}
                      className="remove-assignment-btn"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="assignment-form-grid">
                    <div className="form-field-group">
                      <label className="form-field-label">📅 Year</label>
                      <select
                        value={assignment.year || ''}
                        onChange={e => {
                          const newAssignments = [...formData.roomAssignments];
                          newAssignments[index].year = parseInt(e.target.value);
                          setFormData({ ...formData, roomAssignments: newAssignments });
                        }}
                        className="form-input"
                      >
                        <option value="">Select Year</option>
                        {[1, 2, 3, 4].map(year => (
                          <option key={year} value={year}>Year {year}</option>
                        ))}
                      </select>
                    </div>
                    
                    <div className="form-field-group">
                      <label className="form-field-label">📖 Semester</label>
                      <select
                        value={assignment.semester || ''}
                        onChange={e => {
                          const newAssignments = [...formData.roomAssignments];
                          newAssignments[index].semester = parseInt(e.target.value);
                          setFormData({ ...formData, roomAssignments: newAssignments });
                        }}
                        className="form-input"
                      >
                        <option value="">Select Semester</option>
                        {[1, 2, 3, 4, 5, 6, 7, 8].map(sem => (
                          <option key={sem} value={sem}>Semester {sem}</option>
                        ))}
                      </select>
                    </div>
                    
                    <div className="form-field-group">
                      <label className="form-field-label">🏢 Department</label>
                      <select
                        value={assignment.department || ''}
                        onChange={e => {
                          const newAssignments = [...formData.roomAssignments];
                          newAssignments[index].department = e.target.value;
                          setFormData({ ...formData, roomAssignments: newAssignments });
                        }}
                        className="form-input"
                      >
                        <option value="">Select Department</option>
                        {availableDepartments.map(dept => (
                          <option key={dept._id} value={dept.name}>
                            {dept.name} ({dept.code})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  
                  <div className="form-field-group">
                    <label className="form-field-label">📋 Sections</label>
                    <div className="sections-selection">
                      {['A', 'B', 'C', 'D', 'E'].map(section => (
                        <label key={section} className="section-option">
                          <input
                            type="checkbox"
                            checked={assignment.sections?.includes(section) || false}
                            onChange={e => {
                              const newAssignments = [...formData.roomAssignments];
                              if (!newAssignments[index].sections) newAssignments[index].sections = [];
                              if (e.target.checked) {
                                newAssignments[index].sections.push(section);
                              } else {
                                newAssignments[index].sections = newAssignments[index].sections.filter(s => s !== section);
                              }
                              setFormData({ ...formData, roomAssignments: newAssignments });
                            }}
                          />
                          <span className="section-option-text">Section {section}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={() => {
                  const newAssignments = [...(formData.roomAssignments || []), {
                    year: '',
                    semester: '',
                    department: '',
                    sections: []
                  }];
                  setFormData({ ...formData, roomAssignments: newAssignments });
                }}
                className="add-assignment-btn"
              >
                ➕ Add New Assignment
              </button>
            </div>
          </div>
        );
      
      default:
        // Add hint for Department Code field only in Department form
        return (
          <div className="form-group">
            <label className="form-label">{label}</label>
            <input
              type={fieldType}
              name={name}
              value={formData[name] || ''}
              onChange={(e) => setFormData({ ...formData, [name]: e.target.value })}
              className="form-input"
              required={name === 'password' ? required && !editingItem : required}
              placeholder={name === 'code' && type === 'departments' ? 'e.g. CSE, ECE, EEE, MECH' : ''}
            />
            {name === 'code' && type === 'departments' && (
              <p className="text-sm text-gray-600 mt-1">
                💡 Hint: Use a short, unique code like <b>CSE</b>, <b>ECE</b>, <b>EEE</b>, <b>MECH</b>
              </p>
            )}
          </div>
        );
    }
  };

  // Build code-to-name map for department display
  const codeToName = useMemo(() => {
    const map = {};
    availableDepartments.forEach(dept => { map[dept.code] = dept.name; map[dept.name] = dept.name; });
    return map;
  }, [availableDepartments]);

  if (!config) {
    return <div>Invalid management type</div>;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="loading"></div>
      </div>
    );
  }

  return (
    <div className="admin-management">
      <div className="admin-management-container">
        {/* Header */}
        <div className="admin-management-header">
          <button
            onClick={() => navigate('/dashboard')}
            className="back-button"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Dashboard
          </button>
          <h1 className="admin-management-title" style={{ flex: 1, textAlign: 'center' }}>{config.title}</h1>
          <button
            onClick={() => setShowForm(true)}
            className="add-button"
          >
            <Plus className="w-4 h-4" />
            Add {type.slice(0, -1)}
          </button>
        </div>

        {/* Items List */}
        <div className="admin-management-content">
          {items.length === 0 ? (
            <div className="empty-state">
              <p>No {type} found. Click "Add {type.slice(0, -1)}" to get started.</p>
            </div>
          ) : (
            <div className="items-grid">
              {items
                .map((item) => (
                <div key={item._id} className="item-card">
                  <div className="item-content">
                    <h3 className="item-title">{type === 'faculty' ? (item.title ? item.title + ' ' : '') + item.name : (item.name || item.roomNumber)}</h3>
                    <p className="item-subtitle">
                      {item.email || item.code || item.department}
                    </p>
                    {type === 'subjects' && (item.departments || item.department) && (
                      <span className="item-detail-badge department" style={{ background: '#d1fae5', color: '#059669', display: 'block', marginBottom: 8 }}>
                        Departments: {Array.isArray(item.departments) ? item.departments.join(', ') : item.department}
                      </span>
                    )}
                    {type === 'subjects' && (
                      <div className="item-details">
                        <span className="item-detail-badge year">
                          Year: {item.year}
                        </span>
                        <span className="item-detail-badge semester">
                          Semester: {item.semester}
                        </span>
                        {item.sections && Array.isArray(item.sections) && (
                          <span className="item-detail-badge sections">
                            Sections: {item.sections.join(', ')}
                          </span>
                        )}
                        {item.isPeriod && (
                          <span className="item-detail-badge periods">
                            Periods: {item.periodsPerWeek}/week
                          </span>
                        )}
                        {item.isLab && !item.isPeriod && (
                          <span className="item-detail-badge lab">
                            Lab ({item.labPeriods} periods)
                          </span>
                        )}
                        {item.isLab && item.labs && Array.isArray(item.labs) && item.labs.length > 0 && (
                          <span className="item-detail-badge lab-names">
                            Lab Names: {item.labs.join(', ')}
                          </span>
                        )}
                      </div>
                    )}
                                        {type === 'faculty' && (
                      <div className="item-details">
                        {/* Department Summary from Assignments */}
                        {item.facultyAssignments && Array.isArray(item.facultyAssignments) && item.facultyAssignments.length > 0 && (
                          <div className="department-summary">
                            <span className="item-detail-badge departments">
                              🏢 Departments: {Array.from(new Set(item.facultyAssignments.map(a => a.department))).join(', ')}
                            </span>
                          </div>
                        )}
                        
                        {/* Faculty Assignments with Year, Semester, Section */}
                        {item.facultyAssignments && Array.isArray(item.facultyAssignments) && item.facultyAssignments.length > 0 && (
                          <div className="faculty-assignments">
                            <span className="item-detail-badge assignments">
                              📋 Detailed Assignments:
                            </span>
                            <div className="assignments-list">
                              {item.facultyAssignments.map((assignment, index) => (
                                <div key={index} className="assignment-card">
                                  <div className="assignment-header">
                                    <span className="assignment-subject">{assignment.subject}</span>
                                    <button
                                      onClick={() => handleRemoveAssignment(item._id, index)}
                                      className="remove-assignment-btn"
                                      title="Remove this assignment"
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  </div>
                                  <div className="assignment-details-grid">
                                    <div className="detail-item">
                                      <span className="detail-label">📅 Year:</span>
                                      <span className="detail-value">{assignment.year}</span>
                                    </div>
                                    <div className="detail-item">
                                      <span className="detail-label">📚 Semester:</span>
                                      <span className="detail-value">{assignment.semester}</span>
                                    </div>
                                    <div className="detail-item">
                                      <span className="detail-label">🏢 Department:</span>
                                      <span className="detail-value">{assignment.department}</span>
                                    </div>
                                    <div className="detail-item">
                                      <span className="detail-label">📋 Sections:</span>
                                      <span className="detail-value sections-badge">
                                        {assignment.sections.map(section => (
                                          <span key={section} className="section-tag">{section}</span>
                                        ))}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                    {type === 'rooms' && (
                      <div className="item-details">
                        <span className="item-detail-badge capacity">
                          Capacity: {item.capacity}
                        </span>
                        
                        {/* Room Assignments */}
                        {item.roomAssignments && Array.isArray(item.roomAssignments) && item.roomAssignments.length > 0 && (
                          <div className="room-assignments">
                            <span className="item-detail-badge assignments">
                              📋 Room Assignments:
                            </span>
                            <div className="assignments-list">
                              {item.roomAssignments.map((assignment, index) => (
                                <div key={index} className="assignment-card">
                                  <div className="assignment-header">
                                    <span className="assignment-subject">Assignment #{index + 1}</span>
                                  </div>
                                  <div className="assignment-details-grid">
                                    <div className="detail-item">
                                      <span className="detail-label">📅 Year:</span>
                                      <span className="detail-value">{assignment.year}</span>
                                    </div>
                                    <div className="detail-item">
                                      <span className="detail-label">📖 Semester:</span>
                                      <span className="detail-value">{assignment.semester}</span>
                                    </div>
                                    <div className="detail-item">
                                      <span className="detail-label">🏢 Department:</span>
                                      <span className="detail-value">{assignment.department}</span>
                                    </div>
                                    <div className="detail-item">
                                      <span className="detail-label">📋 Sections:</span>
                                      <span className="detail-value sections-badge">
                                        {assignment.sections.map(section => (
                                          <span key={section} className="section-tag">{section}</span>
                                        ))}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                    {item.description && (
                      <p className="item-description">{item.description}</p>
                    )}
                  </div>
                  <div className="item-actions">
                    <button
                      onClick={() => handleEdit(item)}
                      className="edit-button"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(item._id)}
                      className="delete-button"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Form Modal */}
        {showForm && (
          <div className="modal-overlay">
            <div className="modal-content">
              <div className="modal-header">
                <h2 className="modal-title">
                  {editingItem ? 'Edit' : 'Add'} {type.slice(0, -1)}
                </h2>
                <button onClick={handleCancel} className="modal-close">
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <form onSubmit={handleSubmit} className="modal-form">
                {config.fields.map((field) => {
                  // Check if field should be shown based on conditional logic
                  if (field.showWhen) {
                    const dependentField = field.showWhen;
                    const shouldShow = formData[dependentField];
                    
                    if (!shouldShow) {
                      return null; // Don't render this field
                    }
                  }
                  
                  return (
                    <div key={field.name}>
                      {renderFormField(field)}
                    </div>
                  );
                })}
                
                <div className="modal-actions">
                  <button type="button" onClick={handleCancel} className="cancel-button">
                    Cancel
                  </button>
                  <button type="submit" className="save-button">
                    <Save className="w-4 h-4" />
                    {editingItem ? 'Update' : 'Save'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminManagement; 