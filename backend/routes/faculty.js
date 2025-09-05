const express = require('express');
const { auth, authorize } = require('../middleware/auth');
const Timetable = require('../models/Timetable');
const TimetableGenerator = require('../utils/timetableGeneratorDynamic');
const multer = require('multer');
const path = require('path');
const File = require('../models/File');
const User = require('../models/User');
const FacultyNote = require('../models/FacultyNote');

const router = express.Router();

// Apply auth middleware to all routes
router.use(auth);
router.use(authorize('faculty'));

// Set up multer for local uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, '../../uploads'));
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});
const upload = multer({ storage });

// Get faculty's personal timetable
router.get('/my-timetable', async (req, res) => {
    try {
        // Find all main timetables (all sections)
        const timetables = await Timetable.find({
            isActive: true
        });
        
        console.log('🔍 Found timetables:', timetables.length);
        
        if (timetables.length === 0) {
            return res.status(404).json({ message: 'No timetables found' });
        }
        
        // Get dynamic parameters from the first timetable
        const firstTimetable = timetables[0];
        const periodsPerDay = firstTimetable.numberOfPeriodsPerDay || 7;
        const workingDaysPerWeek = firstTimetable.numberOfWorkingDays || 5;
        
        console.log('📊 Timetable parameters:', {
            periodsPerDay,
            workingDaysPerWeek,
            department: firstTimetable.department,
            year: firstTimetable.year,
            semester: firstTimetable.semester
        });
        
        // Generate days dynamically
        const allDays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
        const days = allDays.slice(0, workingDaysPerWeek);
        
        // Only generate for the current faculty
        const facultyList = [{
            facultyId: req.user.facultyId,
            _id: req.user._id,
            name: req.user.name
        }];
        
        console.log('👨‍🏫 Current faculty:', {
            facultyId: req.user.facultyId,
            _id: req.user._id,
            name: req.user.name,
            email: req.user.email,
            department: req.user.department
        });
        
        // Debug: Log timetable data structure
        timetables.forEach((tt, index) => {
            console.log(`📅 Timetable ${index + 1}:`, {
                id: tt._id,
                department: tt.department,
                section: tt.section,
                timetableKeys: Object.keys(tt.timetable || {}),
                sampleDay: tt.timetable?.monday ? tt.timetable.monday.length : 0
            });
        });
        
        // Create faculty timetable directly from the main timetable data
        const facultyTimetable = {
            facultyId: req.user.facultyId,
            facultyName: req.user.name,
            department: req.user.department,
            departments: req.user.departments,
            timetable: {}
        };
        
        // Process each day
        days.forEach(day => {
            facultyTimetable.timetable[day] = [];
            
            // Initialize all periods as free
            for (let period = 0; period < periodsPerDay; period++) {
                facultyTimetable.timetable[day][period] = {
                    period: period + 1,
                    subject: 'Free',
                    section: '',
                    department: '',
                    room: '',
                    time: getTimeSlot(period, periodsPerDay),
                    isFree: true,
                    isLunch: false,
                    year: '',
                    semester: ''
                };
            }
            
            // Check each timetable for faculty assignments
            timetables.forEach(timetable => {
                // Handle both Map and regular object timetable structure
                const timetableData = timetable.timetable;
                let daySlots = null;
                
                // Check if it's a Map or regular object
                if (timetableData instanceof Map) {
                    daySlots = timetableData.get(day);
                } else if (timetableData && timetableData[day]) {
                    daySlots = timetableData[day];
                }
                
                if (daySlots && daySlots.length > 0) {
                    console.log(`🔍 Processing ${day} for timetable ${timetable.department}-${timetable.year}-${timetable.semester}-${timetable.section}:`, daySlots.length, 'slots');
                    
                    daySlots.forEach((slot, periodIndex) => {
                        // Check if this slot is assigned to the current faculty
                        // Match by facultyId, faculty name, or faculty email
                        const isFacultySlot = slot && (
                            slot.facultyId === req.user.facultyId ||
                            slot.faculty === req.user.name ||
                            slot.facultyEmail === req.user.email ||
                            (slot.faculty && slot.faculty.includes(req.user.name))
                        );
                        
                        if (isFacultySlot) {
                            console.log(`✅ Found faculty slot for ${req.user.name}:`, {
                                day,
                                period: periodIndex + 1,
                                subject: slot.subject,
                                faculty: slot.faculty,
                                facultyId: slot.facultyId
                            });
                            
                            // Found a class for this faculty
                            facultyTimetable.timetable[day][periodIndex] = {
                                period: periodIndex + 1,
                                subject: slot.subject,
                                section: timetable.section,
                                department: timetable.department,
                                room: slot.room,
                                time: getTimeSlot(periodIndex, periodsPerDay),
                                isFree: false,
                                isLunch: !!slot.isLunch,
                                year: slot.year || '',
                                semester: slot.semester || '',
                                faculty: slot.faculty,
                                facultyId: slot.facultyId,
                                facultyEmail: slot.facultyEmail
                            };
                        }
                    });
                }
            });
            
            // Add lunch period
            if (periodsPerDay >= 4) {
                facultyTimetable.timetable[day][3] = {
                    period: 4,
                    subject: 'Lunch Break',
                    section: '',
                    department: '',
                    room: '',
                    time: '12:00-1:00',
                    isFree: false,
                    isLunch: true,
                    year: '',
                    semester: ''
                };
            }
        });
        
        // Calculate freeHours and teachingHours for this faculty
        let freeHours = 0;
        let teachingHours = 0;
        days.forEach(day => {
          if (facultyTimetable.timetable[day]) {
            facultyTimetable.timetable[day].forEach(slot => {
              if (
                slot &&
                (slot.isFree ||
                  (typeof slot.subject === 'string' && slot.subject.trim().toLowerCase() === 'free'))
              ) {
                freeHours++;
              } else if (
                slot &&
                !slot.isFree &&
                typeof slot.subject === 'string' &&
                slot.subject.trim() !== '' &&
                slot.subject.trim().toLowerCase() !== 'free' &&
                !slot.isLunch
              ) {
                teachingHours++;
              }
            });
          }
        });
        
        console.log('📊 Final faculty timetable summary:', {
            freeHours,
            teachingHours,
            totalSlots: days.length * periodsPerDay
        });
        
        res.json({
            faculty: {
                id: req.user._id,
                name: req.user.name,
                email: req.user.email,
                department: req.user.department,
                facultyId: req.user.facultyId,
                subjects: req.user.subjects
            },
            timetable: facultyTimetable,
            freeHours,
            teachingHours,
            periodsPerDay,
            workingDaysPerWeek
        });
    } catch (error) {
        console.error('Get faculty timetable error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Get all timetables (read-only for faculty)
router.get('/timetables', async (req, res) => {
    try {
        const timetables = await Timetable.find({ isActive: true })
            .populate('generatedBy', 'name')
            .sort({ department: 1, year: 1, semester: 1, section: 1 });
        
        res.json(timetables);
    } catch (error) {
        console.error('Get timetables error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Get specific timetable
router.get('/timetables/:id', async (req, res) => {
    try {
        const timetable = await Timetable.findById(req.params.id)
            .populate('generatedBy', 'name');
        
        if (!timetable) {
            return res.status(404).json({ message: 'Timetable not found' });
        }

        res.json(timetable);
    } catch (error) {
        console.error('Get timetable error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Get all departments for the logged-in faculty
router.get('/my-departments', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user || user.role !== 'faculty') return res.status(403).json({ message: 'Not a faculty user' });
    // Support both single and multiple departments
    let departments = [];
    if (user.departments && user.departments.length > 0) {
      departments = user.departments;
    } else if (user.department) {
      departments = [user.department];
    }
    res.json({ departments });
  } catch (err) {
    res.status(500).json({ message: 'Error fetching departments' });
  }
});

// Upload a file (faculty only)
router.post('/upload-file', auth, upload.single('file'), async (req, res) => {
  try {
    if (!req.user || req.user.role !== 'faculty') return res.status(403).json({ message: 'Not a faculty user' });
    const { department, year, semester, section } = req.body;
    if (!department || !year || !semester || !section || !req.file) return res.status(400).json({ message: 'Missing department, year, semester, section, or file' });
    
    const fileDoc = new File({
      name: req.file.originalname,
      url: `/uploads/${req.file.filename}`,
      department,
      year: parseInt(year),
      semester: parseInt(semester),
      section,
      uploader: req.user._id,
      uploaderName: req.user.name,
      uploaderTitle: req.user.title || 'Faculty',
      mimetype: req.file.mimetype,
      size: req.file.size
    });
    await fileDoc.save();
    res.json({ message: 'File uploaded', file: fileDoc });
  } catch (err) {
    res.status(500).json({ message: 'File upload failed', error: err.message });
  }
});

// List files for a department, year, semester, section
router.get('/files', auth, async (req, res) => {
  try {
    const { department, year, semester, section } = req.query;
    console.log('🔍 Fetching files for:', { department, year, semester, section });
    
    if (!department || !year || !semester || !section) {
      console.log('❌ Missing required parameters');
      return res.status(400).json({ message: 'Missing department, year, semester, or section' });
    }
    
    const files = await File.find({ 
      department, 
      year: parseInt(year), 
      semester: parseInt(semester), 
      section 
    }).sort({ uploadedAt: -1 });
    
    console.log(`✅ Found ${files.length} files for ${department} ${year}-${semester} ${section}`);
    
    // Add absolute URL if needed
    const baseUrl = req.protocol + '://' + req.get('host');
    const filesWithUrl = files.map(f => ({
      _id: f._id,
      name: f.name,
      url: f.url.startsWith('http') ? f.url : baseUrl + f.url,
      uploadedAt: f.uploadedAt,
      uploaderName: f.uploaderName,
      uploaderTitle: f.uploaderTitle
    }));
    
    res.json({ files: filesWithUrl });
  } catch (err) {
    console.error('❌ Error fetching files:', err);
    res.status(500).json({ message: 'Error fetching files', error: err.message });
  }
});

// List all (department, year, semester, section) groups for this faculty
router.get('/my-groups', auth, async (req, res) => {
  try {
    // Find all timetables
    const timetables = await Timetable.find({ isActive: true });
    const facultyId = req.user.facultyId || req.user._id.toString();
    const groups = new Set();
    timetables.forEach(tt => {
      const { department, year, semester, section, timetable } = tt;
      if (!timetable) return;
      Object.values(timetable).forEach(daySlots => {
        if (!Array.isArray(daySlots)) return;
        daySlots.forEach(slot => {
          if (slot && (slot.facultyId === facultyId || slot.facultyId === req.user._id.toString())) {
            groups.add(`${department}|${year}|${semester}|${section}`);
          }
        });
      });
    });
    const groupList = Array.from(groups).map(str => {
      const [department, year, semester, section] = str.split('|');
      return { department, year: Number(year), semester: Number(semester), section };
    });
    res.json({ groups: groupList });
  } catch (err) {
    res.status(500).json({ message: 'Error fetching faculty groups', error: err.message });
  }
});

// Get individual faculty timetable
router.get('/timetable/:facultyId', auth, async (req, res) => {
  try {
    const { facultyId } = req.params;
    const timetables = await Timetable.find({ isActive: true });
    
    // Find timetable where this faculty is assigned
    let facultyTimetable = null;
    for (const timetable of timetables) {
      const { timetable: slots } = timetable;
      if (!slots) continue;
      
      for (const day of Object.values(slots)) {
        if (!Array.isArray(day)) continue;
        for (const slot of day) {
          if (slot && (slot.facultyId === facultyId || slot.facultyId === req.params.facultyId)) {
            facultyTimetable = timetable;
            break;
          }
        }
        if (facultyTimetable) break;
      }
      if (facultyTimetable) break;
    }
    
    if (!facultyTimetable) {
      return res.status(404).json({ message: 'No timetable found for this faculty' });
    }
    
    res.json({ timetable: facultyTimetable.timetable });
  } catch (err) {
    res.status(500).json({ message: 'Error fetching faculty timetable', error: err.message });
  }
});

// List all faculty and their free hours/timetables
router.get('/all-faculty-free-hours', auth, async (req, res) => {
  try {
    const timetables = await Timetable.find({ isActive: true });
    
    console.log('🔍 All faculty free hours - Found timetables:', timetables.length);
    
    if (timetables.length === 0) {
      console.log('❌ No timetables found for all faculty free hours');
      return res.json({ facultyFreeHours: [] });
    }
    
    // Get dynamic parameters from the first timetable
    const firstTimetable = timetables[0];
    const periodsPerDay = firstTimetable.periodsPerDay || 7;
    const workingDaysPerWeek = firstTimetable.workingDaysPerWeek || 5;
    
    console.log('📊 All faculty free hours - Timetable parameters:', {
      periodsPerDay,
      workingDaysPerWeek,
      department: firstTimetable.department,
      year: firstTimetable.year,
      semester: firstTimetable.semester
    });
    
    // Generate days dynamically
    const allDays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    const days = allDays.slice(0, workingDaysPerWeek);
    
    const users = await User.find({ role: 'faculty' });
    
    console.log('👨‍🏫 All faculty free hours - Found faculty users:', users.length);
    
    const facultyList = users.map(f => ({
      facultyId: f.facultyId || f._id.toString(),
      _id: f._id,
      name: f.name,
      email: f.email,
      department: f.department,
      departments: f.departments
    }));
    
    // Debug: Log faculty list
    facultyList.forEach((faculty, index) => {
      console.log(`👨‍🏫 Faculty ${index + 1}:`, {
        facultyId: faculty.facultyId,
        _id: faculty._id,
        name: faculty.name,
        department: faculty.department
      });
    });
    
    // Generate faculty timetables directly from timetable data
    const result = facultyList.map(faculty => {
      console.log(`🔍 Processing faculty: ${faculty.name} (${faculty.facultyId})`);
      
      const facultyTimetable = {
        facultyId: faculty.facultyId,
        facultyName: faculty.name,
        department: faculty.department,
        departments: faculty.departments,
        timetable: {}
      };
      
      let freeHours = 0;
      let teachingHours = 0;
      
      // Process each day
      days.forEach(day => {
        facultyTimetable.timetable[day] = [];
        
        // Initialize all periods as free
        for (let period = 0; period < periodsPerDay; period++) {
          facultyTimetable.timetable[day][period] = {
            period: period + 1,
            subject: 'Free',
            section: '',
            department: '',
            room: '',
            time: getTimeSlot(period),
            isFree: true,
            isLunch: false,
            year: '',
            semester: ''
          };
          freeHours++;
        }
        
        // Check each timetable for faculty assignments
        timetables.forEach(timetable => {
          console.log(`📅 Checking timetable: ${timetable.department} ${timetable.year}-${timetable.semester} ${timetable.section}`);
          
          // Handle both Map and regular object timetable structure
          const timetableData = timetable.timetable;
          let daySlots = null;
          
          // Check if it's a Map or regular object
          if (timetableData instanceof Map) {
            daySlots = timetableData.get(day);
            console.log(`🗺️ Map timetable data for ${day}:`, daySlots ? daySlots.length : 'null');
          } else if (timetableData && timetableData[day]) {
            daySlots = timetableData[day];
            console.log(`📋 Object timetable data for ${day}:`, daySlots ? daySlots.length : 'null');
          } else {
            console.log(`❌ No timetable data found for ${day}`);
          }
          
          if (daySlots && daySlots.length > 0) {
            daySlots.forEach((slot, periodIndex) => {
              // Debug: Log slot details for faculty matching
              console.log(`🔍 Checking slot ${periodIndex + 1} for ${faculty.name}:`, {
                slotFacultyId: slot?.facultyId,
                slotFaculty: slot?.faculty,
                slotFacultyEmail: slot?.facultyEmail,
                facultyId: faculty.facultyId,
                facultyName: faculty.name,
                subject: slot?.subject
              });
              
              // Check if this slot is assigned to the current faculty
              // Match by facultyId, faculty name, or faculty email
              const isFacultySlot = slot && (
                slot.facultyId === faculty.facultyId ||
                slot.faculty === faculty.name ||
                slot.facultyEmail === faculty.email ||
                (slot.faculty && slot.faculty.includes(faculty.name))
              );
              
              if (isFacultySlot) {
                console.log(`✅ Found faculty slot for ${faculty.name}:`, {
                  day,
                  period: periodIndex + 1,
                  subject: slot.subject,
                  faculty: slot.faculty,
                  facultyId: slot.facultyId
                });
                
                // Found a class for this faculty
                facultyTimetable.timetable[day][periodIndex] = {
                  period: periodIndex + 1,
                  subject: slot.subject,
                  section: timetable.section,
                  department: timetable.department,
                  room: slot.room,
                  time: getTimeSlot(periodIndex),
                  isFree: false,
                  isLunch: !!slot.isLunch,
                  isLab: !!slot.isLab,
                  year: slot.year || '',
                  semester: slot.semester || '',
                  faculty: slot.faculty,
                  facultyId: slot.facultyId,
                  facultyEmail: slot.facultyEmail
                };
                
                // Update counts
                if (slot.isLunch) {
                  // Lunch doesn't count as teaching or free
                  freeHours--;
                } else {
                  freeHours--;
                  teachingHours++;
                }
              }
            });
          }
        });
        
        // Add lunch period
        if (periodsPerDay >= 4) {
          facultyTimetable.timetable[day][3] = {
            period: 4,
            subject: 'Lunch Break',
            section: '',
            department: '',
            room: '',
            time: '12:00-1:00',
            isFree: false,
            isLunch: true,
            year: '',
            semester: ''
          };
        }
      });
      
      // Debug: Log individual faculty summary
      console.log(`📊 Faculty ${faculty.name}: ${teachingHours} teaching, ${freeHours} free hours`);
      
      return {
        facultyId: faculty.facultyId,
        facultyName: faculty.name,
        department: faculty.department,
        departments: faculty.departments,
        freeHours,
        teachingHours,
        timetable: facultyTimetable.timetable
      };
    });
    
    console.log('✅ All faculty free hours - Sending result with', result.length, 'faculty');
    
    res.json({ facultyFreeHours: result });
  } catch (err) {
    console.error('❌ All faculty free hours error:', err);
    res.status(500).json({ message: 'Error fetching all faculty free hours', error: err.message });
  }
});

// List all available department, year, semester, section combinations (admin/master data)
router.get('/all-available-groups', auth, async (req, res) => {
  try {
    console.log('🔍 Fetching all available groups...');
    
    // Get all active timetables
    const timetables = await Timetable.find({ isActive: true });
    console.log(`📊 Found ${timetables.length} active timetables`);
    
    const groupSet = new Set();
    timetables.forEach(tt => {
      if (tt.department && tt.year && tt.semester && tt.section) {
        groupSet.add(`${tt.department}|${tt.year}|${tt.semester}|${tt.section}`);
        console.log(`✅ Added group: ${tt.department} ${tt.year}-${tt.semester} ${tt.section}`);
      }
    });
    
    const groupList = Array.from(groupSet).map(str => {
      const [department, year, semester, section] = str.split('|');
      return { department, year: Number(year), semester: Number(semester), section };
    });
    
    console.log(`📋 Returning ${groupList.length} unique groups`);
    res.json({ groups: groupList });
  } catch (err) {
    console.error('❌ Error fetching groups:', err);
    res.status(500).json({ message: 'Error fetching all available groups', error: err.message });
  }
});

// Helper function to get time slot
function getTimeSlot(index, periodsPerDay = 7) {
    const timeSlots = [];
    
    for (let i = 0; i < periodsPerDay; i++) {
        let startHour, endHour;
        
        // Handle lunch period (12:00-1:00) at period 4 (index 3)
        if (i === 3 && periodsPerDay >= 4) {
            startHour = 12;
            endHour = 1;
        } else if (i >= 4 && periodsPerDay >= 4) {
            // After lunch, continue from 1 PM
            startHour = 1 + (i - 4);
            endHour = startHour + 1;
        } else {
            // Before lunch, start from 9 AM
            startHour = 9 + i;
            endHour = startHour + 1;
        }
        
        // Ensure proper time format
        const endHourFormatted = endHour === 1 && startHour === 12 ? 1 : endHour;
        timeSlots.push(`${startHour}:00-${endHourFormatted}:00`);
    }
    
    return timeSlots[index] || '';
}

// ==================== FACULTY NOTES ROUTES ====================

// Create a new faculty note
router.post('/notes', async (req, res) => {
  try {
    const { subject, department, year, semester, section, period, topics, notes, completionStatus, nextClassPlan } = req.body;
    
    const facultyNote = new FacultyNote({
      facultyId: req.user._id,
      facultyName: req.user.name,
      subject,
      department,
      year: parseInt(year),
      semester: parseInt(semester),
      section,
      period: parseInt(period),
      date: new Date(),
      topics,
      notes,
      completionStatus,
      nextClassPlan
    });
    
    await facultyNote.save();
    
    console.log('✅ Faculty note created:', {
      faculty: req.user.name,
      subject,
      department,
      year,
      semester,
      section,
      period,
      date: new Date()
    });
    
    res.status(201).json({
      message: 'Note saved successfully',
      note: facultyNote
    });
  } catch (error) {
    console.error('❌ Error creating faculty note:', error);
    res.status(500).json({ message: 'Error saving note', error: error.message });
  }
});

// Get all notes for a faculty member
router.get('/notes', async (req, res) => {
  try {
    const { subject, department, year, semester, section, date } = req.query;
    
    const query = { facultyId: req.user._id };
    
    if (subject) query.subject = subject;
    if (department) query.department = department;
    if (year) query.year = parseInt(year);
    if (semester) query.semester = parseInt(semester);
    if (section) query.section = section;
    if (date) {
      const dateObj = new Date(date);
      query.date = {
        $gte: new Date(dateObj.setHours(0, 0, 0, 0)),
        $lt: new Date(dateObj.setHours(23, 59, 59, 999))
      };
    }
    
    const notes = await FacultyNote.find(query)
      .sort({ date: -1, createdAt: -1 });
    
    res.json({ notes });
  } catch (error) {
    console.error('❌ Error fetching faculty notes:', error);
    res.status(500).json({ message: 'Error fetching notes', error: error.message });
  }
});

// Get a specific note by ID
router.get('/notes/:id', async (req, res) => {
  try {
    const note = await FacultyNote.findOne({
      _id: req.params.id,
      facultyId: req.user._id
    });
    
    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }
    
    res.json({ note });
  } catch (error) {
    console.error('❌ Error fetching faculty note:', error);
    res.status(500).json({ message: 'Error fetching note', error: error.message });
  }
});

// Update a faculty note
router.put('/notes/:id', async (req, res) => {
  try {
    const { topics, notes, completionStatus, nextClassPlan } = req.body;
    
    const note = await FacultyNote.findOneAndUpdate(
      {
        _id: req.params.id,
        facultyId: req.user._id
      },
      {
        topics,
        notes,
        completionStatus,
        nextClassPlan,
        updatedAt: new Date()
      },
      { new: true }
    );
    
    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }
    
    console.log('✅ Faculty note updated:', {
      faculty: req.user.name,
      subject: note.subject,
      date: note.date
    });
    
    res.json({
      message: 'Note updated successfully',
      note
    });
  } catch (error) {
    console.error('❌ Error updating faculty note:', error);
    res.status(500).json({ message: 'Error updating note', error: error.message });
  }
});

// Delete a faculty note
router.delete('/notes/:id', async (req, res) => {
  try {
    const note = await FacultyNote.findOneAndDelete({
      _id: req.params.id,
      facultyId: req.user._id
    });
    
    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }
    
    console.log('✅ Faculty note deleted:', {
      faculty: req.user.name,
      subject: note.subject,
      date: note.date
    });
    
    res.json({ message: 'Note deleted successfully' });
  } catch (error) {
    console.error('❌ Error deleting faculty note:', error);
    res.status(500).json({ message: 'Error deleting note', error: error.message });
  }
});

module.exports = router; 