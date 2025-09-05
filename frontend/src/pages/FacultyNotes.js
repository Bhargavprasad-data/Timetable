import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import { 
  BookOpen, 
  Save, 
  Edit, 
  Trash2, 
  Calendar, 
  Clock, 
  User,
  Plus,
  Search,
  Filter
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import './FacultyNotes.css';

const FacultyNotes = () => {
  const { user } = useAuth();
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingNote, setEditingNote] = useState(null);
  const [filterDate, setFilterDate] = useState('');
  const [subjects, setSubjects] = useState([]);

  // Form state
  const [formData, setFormData] = useState({
    subject: '',
    department: '',
    year: '',
    semester: '',
    section: '',
    period: '',
    topics: '',
    notes: '',
    completionStatus: 'Completed',
    nextClassPlan: ''
  });

  useEffect(() => {
    fetchNotes();
    fetchSubjects();
  }, [filterDate]);

  const fetchSubjects = async () => {
    try {
      // First try to get subjects from faculty's timetable
      const response = await api.get('/faculty/my-timetable');
      const timetable = response.data.timetable;
      const uniqueSubjects = new Set();
      
      if (timetable && timetable.timetable) {
        Object.values(timetable.timetable).forEach(day => {
          if (Array.isArray(day)) {
            day.forEach(slot => {
              if (slot && slot.subject && slot.subject !== 'Free' && slot.subject !== 'Lunch Break') {
                // Clean up subject names - remove any section suffixes
                const cleanSubject = slot.subject.replace(/_[A-Z]$/, '').trim();
                uniqueSubjects.add(cleanSubject);
              }
            });
          }
        });
      }
      
      if (uniqueSubjects.size > 0) {
        setSubjects(Array.from(uniqueSubjects).sort());
        return;
      }
      
      // Fallback to admin subjects if no subjects found in timetable
      const adminResponse = await api.get('/admin/subjects');
      const subjectsData = adminResponse.data;
      const subjectNames = subjectsData.map(subject => subject.name);
      setSubjects(subjectNames);
    } catch (error) {
      console.error('Error fetching subjects:', error);
      // Set some default subjects if all else fails
      setSubjects(['Mathematics', 'Physics', 'Computer Science', 'English', 'Chemistry']);
    }
  };

  const fetchNotes = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const params = {};
      if (filterDate) params.date = filterDate;
      
      const response = await api.get('/faculty/notes', { params });
      setNotes(response.data.notes || []);
    } catch (error) {
      console.error('Error fetching notes:', error);
      setError('Failed to fetch notes');
      toast.error('Failed to fetch notes');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      if (editingNote) {
        await api.put(`/faculty/notes/${editingNote._id}`, {
          topics: formData.topics,
          notes: formData.notes,
          completionStatus: formData.completionStatus,
          nextClassPlan: formData.nextClassPlan
        });
        toast.success('Note updated successfully!');
      } else {
        await api.post('/faculty/notes', formData);
        toast.success('Note saved successfully!');
      }
      
      resetForm();
      fetchNotes();
    } catch (error) {
      console.error('Error saving note:', error);
      toast.error(error.response?.data?.message || 'Failed to save note');
    }
  };

  const handleEdit = (note) => {
    setEditingNote(note);
    setFormData({
      subject: note.subject,
      department: note.department,
      year: note.year.toString(),
      semester: note.semester.toString(),
      section: note.section,
      period: note.period.toString(),
      topics: note.topics,
      notes: note.notes,
      completionStatus: note.completionStatus,
      nextClassPlan: note.nextClassPlan
    });
    setShowForm(true);
  };

  const handleDelete = async (noteId) => {
    if (!window.confirm('Are you sure you want to delete this note?')) {
      return;
    }
    
    try {
      await api.delete(`/faculty/notes/${noteId}`);
      toast.success('Note deleted successfully!');
      fetchNotes();
    } catch (error) {
      console.error('Error deleting note:', error);
      toast.error('Failed to delete note');
    }
  };

  const resetForm = () => {
    setFormData({
      subject: '',
      department: '',
      year: '',
      semester: '',
      section: '',
      period: '',
      topics: '',
      notes: '',
      completionStatus: 'Completed',
      nextClassPlan: ''
    });
    setEditingNote(null);
    setShowForm(false);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Completed': return 'text-green-600 bg-green-100';
      case 'Partially Completed': return 'text-yellow-600 bg-yellow-100';
      case 'Not Started': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };



  if (loading && notes.length === 0) {
    return (
      <div className="faculty-notes">
        <div className="loading-container">
          <div className="loading"></div>
          <p>Loading notes...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="faculty-notes">
      <div className="faculty-notes-container">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="page-header"
        >
          <div className="header-content">
            <div className="header-title">
              <BookOpen className="w-8 h-8 text-blue-600" />
              <h1>Faculty Notes</h1>
            </div>
            <p>Track daily class topics and notes for your subjects</p>
          </div>
          
          <button
            onClick={() => setShowForm(true)}
            className="add-note-button"
          >
            <Plus className="w-4 h-4" />
            Add New Note
          </button>
        </motion.div>

                 {/* Filters */}
         <motion.div
           initial={{ opacity: 0, y: 20 }}
           animate={{ opacity: 1, y: 0 }}
           transition={{ delay: 0.1 }}
           className="filters-section"
         >
           <div className="filters">
             <div className="filter-group">
               <label>Date:</label>
               <input
                 type="date"
                 value={filterDate}
                 onChange={(e) => setFilterDate(e.target.value)}
                 className="filter-input"
               />
             </div>
             
             <button
               onClick={() => {
                 setFilterDate('');
               }}
               className="clear-filters-button"
             >
               Clear Filters
             </button>
           </div>
         </motion.div>

        {/* Add/Edit Form */}
        {showForm && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="note-form-section"
          >
            <div className="note-form-card">
              <div className="form-header">
                <h2>{editingNote ? 'Edit Note' : 'Add New Note'}</h2>
                <button onClick={resetForm} className="close-button">×</button>
              </div>
              
              <form onSubmit={handleSubmit} className="note-form">
                                 <div className="form-grid">
                   <div className="form-group">
                     <label>Subject *</label>
                                           <select
                        value={formData.subject}
                        onChange={(e) => setFormData({...formData, subject: e.target.value})}
                        required
                        className="form-select"
                      >
                        <option value="">Select Subject</option>
                        {subjects.map(subject => (
                          <option key={subject} value={subject}>{subject}</option>
                        ))}
                      </select>
                   </div>
                  
                  <div className="form-group">
                    <label>Department</label>
                    <input
                      type="text"
                      value={formData.department}
                      onChange={(e) => setFormData({...formData, department: e.target.value})}
                      className="form-input"
                      placeholder="e.g., Computer Science"
                    />
                  </div>
                  
                  <div className="form-group">
                    <label>Year</label>
                    <input
                      type="number"
                      value={formData.year}
                      onChange={(e) => setFormData({...formData, year: e.target.value})}
                      className="form-input"
                      placeholder="e.g., 3"
                      min="1"
                      max="4"
                    />
                  </div>
                  
                  <div className="form-group">
                    <label>Semester</label>
                    <input
                      type="number"
                      value={formData.semester}
                      onChange={(e) => setFormData({...formData, semester: e.target.value})}
                      className="form-input"
                      placeholder="e.g., 5"
                      min="1"
                      max="8"
                    />
                  </div>
                  
                  <div className="form-group">
                    <label>Section</label>
                    <input
                      type="text"
                      value={formData.section}
                      onChange={(e) => setFormData({...formData, section: e.target.value})}
                      className="form-input"
                      placeholder="e.g., A"
                    />
                  </div>
                  
                  <div className="form-group">
                    <label>Period</label>
                    <input
                      type="number"
                      value={formData.period}
                      onChange={(e) => setFormData({...formData, period: e.target.value})}
                      className="form-input"
                      placeholder="e.g., 1"
                      min="1"
                      max="8"
                    />
                  </div>
                </div>
                
                <div className="form-group">
                  <label>Topics Covered *</label>
                  <textarea
                    value={formData.topics}
                    onChange={(e) => setFormData({...formData, topics: e.target.value})}
                    required
                    className="form-textarea"
                    placeholder="What topics did you cover in this class?"
                    rows="3"
                  />
                </div>
                
                <div className="form-group">
                  <label>Additional Notes</label>
                  <textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({...formData, notes: e.target.value})}
                    className="form-textarea"
                    placeholder="Any additional notes, observations, or comments..."
                    rows="3"
                  />
                </div>
                
                <div className="form-group">
                  <label>Completion Status</label>
                  <select
                    value={formData.completionStatus}
                    onChange={(e) => setFormData({...formData, completionStatus: e.target.value})}
                    className="form-select"
                  >
                    <option value="Completed">Completed</option>
                    <option value="Partially Completed">Partially Completed</option>
                    <option value="Not Started">Not Started</option>
                  </select>
                </div>
                
                <div className="form-group">
                  <label>Next Class Plan</label>
                  <textarea
                    value={formData.nextClassPlan}
                    onChange={(e) => setFormData({...formData, nextClassPlan: e.target.value})}
                    className="form-textarea"
                    placeholder="What do you plan to cover in the next class?"
                    rows="2"
                  />
                </div>
                
                <div className="form-actions">
                  <button type="button" onClick={resetForm} className="cancel-button">
                    Cancel
                  </button>
                  <button type="submit" className="save-button">
                    <Save className="w-4 h-4" />
                    {editingNote ? 'Update Note' : 'Save Note'}
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        )}

        {/* Notes List */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="notes-section"
        >
          {error && (
            <div className="error-message">
              {error}
            </div>
          )}
          
          {notes.length === 0 ? (
            <div className="empty-state">
              <BookOpen className="w-16 h-16 text-gray-400" />
              <h3>No notes found</h3>
              <p>Start by adding your first class note</p>
            </div>
          ) : (
            <div className="notes-grid">
              {notes.map((note) => (
                <motion.div
                  key={note._id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="note-card"
                >
                  <div className="note-header">
                    <div className="note-title">
                      <h3>{note.subject}</h3>
                      <span className={`status-badge ${getStatusColor(note.completionStatus)}`}>
                        {note.completionStatus}
                      </span>
                    </div>
                    <div className="note-actions">
                      <button
                        onClick={() => handleEdit(note)}
                        className="edit-button"
                        title="Edit note"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(note._id)}
                        className="delete-button"
                        title="Delete note"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  
                  <div className="note-meta">
                    <div className="meta-item">
                      <Calendar className="w-4 h-4" />
                      <span>{new Date(note.date).toLocaleDateString()}</span>
                    </div>
                    <div className="meta-item">
                      <Clock className="w-4 h-4" />
                      <span>Period {note.period}</span>
                    </div>
                    <div className="meta-item">
                      <User className="w-4 h-4" />
                      <span>{note.department} {note.year}-{note.semester} {note.section}</span>
                    </div>
                  </div>
                  
                  <div className="note-content">
                    <div className="content-section">
                      <h4>Topics Covered:</h4>
                      <p>{note.topics}</p>
                    </div>
                    
                    {note.notes && (
                      <div className="content-section">
                        <h4>Additional Notes:</h4>
                        <p>{note.notes}</p>
                      </div>
                    )}
                    
                    {note.nextClassPlan && (
                      <div className="content-section">
                        <h4>Next Class Plan:</h4>
                        <p>{note.nextClassPlan}</p>
                      </div>
                    )}
                  </div>
                  
                  <div className="note-footer">
                    <span className="timestamp">
                      Created: {new Date(note.createdAt).toLocaleString()}
                    </span>
                    {note.updatedAt !== note.createdAt && (
                      <span className="timestamp">
                        Updated: {new Date(note.updatedAt).toLocaleString()}
                      </span>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default FacultyNotes; 