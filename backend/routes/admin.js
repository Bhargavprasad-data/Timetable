const express = require('express');
const { body, validationResult } = require('express-validator');
const { auth, authorize } = require('../middleware/auth');
const Department = require('../models/Department');
const Subject = require('../models/Subject');
const User = require('../models/User');
const Room = require('../models/Room');
const Timetable = require('../models/Timetable');
const TimetableGenerator = require('../utils/timetableGeneratorDynamic');

const router = express.Router();

// Add sample data for testing (no auth required for initial setup)
router.post('/add-sample-data', async (req, res) => {
    try {
        // Add sample department
        const department = new Department({
            name: 'Computer Science Engineering',
            code: 'CSE',
            description: 'Computer Science and Engineering Department'
        });
        await department.save();

        // Add sample subjects (without year and semester)
        const subjects = [
            {
                name: 'Data Structures',
                code: 'CS201',
                department: 'CSE',
                periodsPerWeek: 4,
                isLab: false,
                description: 'Fundamental data structures and algorithms'
            },
            {
                name: 'Object Oriented Programming',
                code: 'CS202',
                department: 'CSE',
                periodsPerWeek: 3,
                isLab: true,
                labPeriods: 2,
                description: 'Object-oriented programming concepts'
            },
            {
                name: 'Database Management Systems',
                code: 'CS203',
                department: 'CSE',
                periodsPerWeek: 3,
                isLab: false,
                description: 'Database design and management'
            },
            {
                name: 'Computer Networks',
                code: 'CS204',
                department: 'CSE',
                periodsPerWeek: 3,
                isLab: false,
                description: 'Computer networking fundamentals'
            }
        ];

        for (const subjectData of subjects) {
            const subject = new Subject(subjectData);
            await subject.save();
        }

        // Add sample faculty
        const facultyMembers = [
            {
                name: 'Dr. John Smith',
                email: 'john.smith@college.edu',
                password: 'password123',
                role: 'faculty',
                departments: ['CSE'],
                title: 'Dr',
                facultyId: 'FAC001',
                subjects: ['Data Structures', 'Object Oriented Programming']
            },
            {
                name: 'Prof. Sarah Johnson',
                email: 'sarah.johnson@college.edu',
                password: 'password123',
                role: 'faculty',
                departments: ['CSE'],
                title: 'Prof',
                facultyId: 'FAC002',
                subjects: ['Database Management Systems', 'Computer Networks']
            },
            {
                name: 'Mr. David Wilson',
                email: 'david.wilson@college.edu',
                password: 'password123',
                role: 'faculty',
                departments: ['CSE'],
                title: 'Mr',
                facultyId: 'FAC003',
                subjects: ['Data Structures', 'Computer Networks']
            }
        ];

        for (const facultyData of facultyMembers) {
            const faculty = new User(facultyData);
            await faculty.save();
        }

        // Add sample rooms
        const rooms = [
            {
                roomNumber: 'CSE101',
                department: 'CSE',
                capacity: 60,
                isLab: false,
                isActive: true
            },
            {
                roomNumber: 'CSE102',
                department: 'CSE',
                capacity: 60,
                isLab: false,
                isActive: true
            },
            {
                roomNumber: 'CSE201',
                department: 'CSE',
                capacity: 60,
                isLab: false,
                isActive: true
            },
            {
                roomNumber: 'CSE202',
                department: 'CSE',
                capacity: 60,
                isLab: false,
                isActive: true
            },
            {
                roomNumber: 'CSE301',
                department: 'CSE',
                capacity: 60,
                isLab: false,
                isActive: true
            }
        ];

        for (const roomData of rooms) {
            const room = new Room(roomData);
            await room.save();
        }

        // Add admin user if it doesn't exist
        const existingAdmin = await User.findOne({ role: 'admin' });
        if (!existingAdmin) {
            const admin = new User({
                name: 'Admin User',
                email: 'admin@college.edu',
                password: 'admin123',
                role: 'admin',
                department: 'CSE'
            });
            await admin.save();
        }

        res.json({
            message: 'Sample data added successfully',
            summary: {
                departments: 1,
                subjects: subjects.length,
                faculty: facultyMembers.length,
                rooms: rooms.length,
                admin: existingAdmin ? 0 : 1
            }
        });

    } catch (error) {
        console.error('Add sample data error:', error);
        res.status(500).json({ 
            message: 'Error adding sample data',
            error: error.message 
        });
    }
});

// Apply auth middleware to all routes
router.use(auth);
router.use(authorize('admin'));

// ==================== DEPARTMENT MANAGEMENT ====================

// Add department
router.post('/departments', [
    body('name').trim().isLength({ min: 2 }).withMessage('Department name must be at least 2 characters'),
    body('code').trim().isLength({ min: 2 }).withMessage('Department code must be at least 2 characters'),
    body('description').optional().trim()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { name, code, description } = req.body;

        // Check if department already exists
        const existingDept = await Department.findOne({ 
            $or: [{ name }, { code }] 
        });
        
        if (existingDept) {
            return res.status(400).json({ message: 'Department with this name or code already exists' });
        }

        const department = new Department({ name, code, description });
        await department.save();

        res.status(201).json({
            message: 'Department added successfully',
            department
        });
    } catch (error) {
        console.error('Add department error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Get all departments
router.get('/departments', async (req, res) => {
    try {
        console.log('🔍 Fetching departments...');
        const departments = await Department.find().sort({ name: 1 });
        console.log('✅ Found', departments.length, 'departments');
        res.json(departments);
    } catch (error) {
        console.error('❌ Get departments error:', error);
        res.status(500).json({ 
            message: 'Failed to fetch departments',
            error: error.message 
        });
    }
});

// Update department
router.put('/departments/:id', [
    body('name').optional().trim().isLength({ min: 2 }),
    body('code').optional().trim().isLength({ min: 2 }),
    body('description').optional().trim()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const department = await Department.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        if (!department) {
            return res.status(404).json({ message: 'Department not found' });
        }

        res.json({
            message: 'Department updated successfully',
            department
        });
    } catch (error) {
        console.error('Update department error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Delete department
router.delete('/departments/:id', async (req, res) => {
    try {
        const department = await Department.findByIdAndDelete(req.params.id);
        
        if (!department) {
            return res.status(404).json({ message: 'Department not found' });
        }

        res.json({ message: 'Department deleted successfully' });
    } catch (error) {
        console.error('Delete department error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// ==================== SUBJECT MANAGEMENT ====================

// Add subject
router.post('/subjects', [
    body('name').trim().isLength({ min: 2 }).withMessage('Subject name must be at least 2 characters'),
    body('code').trim().isLength({ min: 2 }).withMessage('Subject code must be at least 2 characters'),
    body('departments').isArray({ min: 1 }).withMessage('At least one department is required'),
    body('year').isInt({ min: 1, max: 4 }).withMessage('Year must be between 1 and 4'),
    body('semester').isInt({ min: 1, max: 8 }).withMessage('Semester must be between 1 and 8'),
    body('sections').isArray({ min: 1 }).withMessage('At least one section is required'),
    body('periodsPerWeek').custom((value, { req }) => {
      if (req.body.isLab) {
        // For labs, periodsPerWeek is not required
        return true;
      }
      if (typeof value !== 'number' || value < 1 || value > 8) {
        throw new Error('Periods per week must be between 1 and 8');
      }
      return true;
    }),
    body('isLab').optional().isBoolean(),
    body('labPeriods').optional().isInt({ min: 0 }),
    body('description').optional().trim(),
    body('labs').optional().isArray().withMessage('Labs must be an array of strings'),
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { name, code, departments, year, semester, sections, periodsPerWeek, isLab, labPeriods, description, labs, isPeriod } = req.body;

        // Check if subject already exists
        const existingSubject = await Subject.findOne({ code });
        if (existingSubject) {
            return res.status(400).json({ message: 'Subject with this code already exists' });
        }

        // Ensure only one of isPeriod or isLab is true
        const periodFlag = isLab ? false : (isPeriod !== undefined ? isPeriod : true);
        const labFlag = !!isLab;

        const subject = new Subject({
            name,
            code,
            department: departments[0], // Keep for backward compatibility
            departments: departments || [],
            year,
            semester,
            sections: sections || ['A'], // Default to section A if not provided
            periodsPerWeek: periodFlag ? periodsPerWeek : 0,
            isPeriod: periodFlag,
            isLab: labFlag,
            labPeriods: labFlag ? labPeriods || 0 : 0,
            description,
            labs: labs || [],
        });

        await subject.save();

        res.status(201).json({
            message: 'Subject added successfully',
            subject
        });
    } catch (error) {
        console.error('Add subject error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Get all subjects
router.get('/subjects', async (req, res) => {
    try {
        console.log('🔍 Fetching subjects...');
        const subjects = await Subject.find().sort({ department: 1, year: 1, semester: 1 });
        console.log('✅ Found', subjects.length, 'subjects');
        const codeToName = await getDepartmentCodeToNameMap();
        const mappedSubjects = subjects.map(subject => {
          const mapped = subject.toObject();
          mapped.departmentName = codeToName[mapped.department] || mapped.department;
          if (Array.isArray(mapped.departments)) mapped.departments = mapped.departments.map(dep => codeToName[dep] || dep);
          return mapped;
        });
        res.json(mappedSubjects);
    } catch (error) {
        console.error('❌ Get subjects error:', error);
        res.status(500).json({ 
            message: 'Failed to fetch subjects',
            error: error.message 
        });
    }
});

// Update subject
router.put('/subjects/:id', async (req, res) => {
    try {
        console.log('🔍 Updating subject with data:', req.body);
        console.log('🔍 Subject ID:', req.params.id);

        // Prepare update data
        const updateData = { ...req.body };

        // Handle departments array properly
        if (updateData.departments && Array.isArray(updateData.departments)) {
            updateData.department = updateData.departments[0]; // Keep for backward compatibility
        }

        // Handle periodsPerWeek for labs
        if (updateData.isLab) {
            updateData.isPeriod = false;
            if (updateData.periodsPerWeek === undefined || updateData.periodsPerWeek === null) {
                updateData.periodsPerWeek = 0;
            }
        } else {
            updateData.isLab = false;
            updateData.labPeriods = 0;
        }

        // Convert string numbers to integers
        if (updateData.periodsPerWeek !== undefined) {
            updateData.periodsPerWeek = parseInt(updateData.periodsPerWeek);
        }
        if (updateData.year !== undefined) {
            updateData.year = parseInt(updateData.year);
        }
        if (updateData.semester !== undefined) {
            updateData.semester = parseInt(updateData.semester);
        }
        if (updateData.labPeriods !== undefined) {
            updateData.labPeriods = parseInt(updateData.labPeriods);
        }

        console.log('🔍 Processed update data:', updateData);

        const subject = await Subject.findByIdAndUpdate(
            req.params.id,
            updateData,
            { new: true, runValidators: false }
        );

        if (!subject) {
            return res.status(404).json({ message: 'Subject not found' });
        }

        console.log('✅ Updated subject:', subject);

        res.json({
            message: 'Subject updated successfully',
            subject
        });
    } catch (error) {
        console.error('❌ Update subject error:', error);
        res.status(500).json({ 
            message: 'Server error',
            error: error.message 
        });
    }
});

// Delete subject
router.delete('/subjects/:id', async (req, res) => {
    try {
        console.log('🗑️ Deleting subject with ID:', req.params.id);
        
        const subject = await Subject.findById(req.params.id);
        
        if (!subject) {
            console.log('❌ Subject not found:', req.params.id);
            return res.status(404).json({ message: 'Subject not found' });
        }

        console.log('🔍 Found subject to delete:', subject.name);

        // Delete the subject
        await Subject.findByIdAndDelete(req.params.id);

        // Remove subject from all faculty subject/lab arrays
        const updateResult = await User.updateMany(
          { role: 'faculty' },
          {
            $pull: {
              subjects: subject.name,
              labs: subject.name
            }
          }
        );

        console.log('✅ Subject deleted and removed from', updateResult.modifiedCount, 'faculty members');

        res.json({ 
            message: 'Subject deleted successfully and removed from all faculty assignments.',
            deletedSubject: subject.name,
            facultyUpdated: updateResult.modifiedCount
        });
    } catch (error) {
        console.error('❌ Delete subject error:', error);
        res.status(500).json({ 
            message: 'Server error',
            error: error.message 
        });
    }
});

// ==================== FACULTY MANAGEMENT ====================

// Add faculty
router.post('/faculty', [
    body('name').trim().isLength({ min: 2 }).withMessage('Name must be at least 2 characters'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('title').isIn(['Dr', 'Mr', 'Mrs', 'Ms', 'Prof']).withMessage('Valid title is required'),
    body('departments').isArray({ min: 1 }).withMessage('At least one department is required'),
    body('facultyId').trim().notEmpty().withMessage('Faculty ID is required'),
    body('subjects').optional().isArray().withMessage('Subjects must be an array'),
    body('labs').optional().isArray().withMessage('Labs must be an array of strings'),
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { name, email, password, title, departments, facultyId, subjects, labs } = req.body;

        // Check if user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: 'User with this email already exists' });
        }

        // Check if faculty ID already exists
        const existingFacultyId = await User.findOne({ facultyId });
        if (existingFacultyId) {
            return res.status(400).json({ message: 'Faculty with this ID already exists' });
        }

        // Process subjects to handle section-based format (e.g., "OS_A" -> "OS")
        const processedSubjects = subjects ? subjects.map(subject => {
            // Keep the full subject-section format for better tracking
            return subject;
        }) : [];

        const faculty = new User({
            name,
            email,
            password,
            role: 'faculty',
            title,
            departments: departments || [],
            facultyId,
            subjects: processedSubjects,
            labs: labs || [],
            facultyAssignments: req.body.facultyAssignments || [],
        });

        await faculty.save();

        res.status(201).json({
            message: 'Faculty added successfully',
            faculty: {
                id: faculty._id,
                title: faculty.title,
                name: faculty.name,
                email: faculty.email,
                departments: faculty.departments,
                facultyId: faculty.facultyId,
                subjects: faculty.subjects,
                labs: faculty.labs,
            }
        });
    } catch (error) {
        console.error('Add faculty error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Get all faculty
router.get('/faculty', async (req, res) => {
    try {
        console.log('🔍 Fetching faculty...');
        const faculty = await User.find({ role: 'faculty' }).select('-password');
        console.log('✅ Found', faculty.length, 'faculty members');
        const codeToName = await getDepartmentCodeToNameMap();
        const mappedFaculty = faculty.map(f => {
          const mapped = f.toObject();
          mapped.departmentName = codeToName[mapped.department] || mapped.department;
          if (Array.isArray(mapped.departments)) mapped.departments = mapped.departments.map(dep => codeToName[dep] || dep);
          return mapped;
        });
        res.json(mappedFaculty);
    } catch (error) {
        console.error('❌ Get faculty error:', error);
        res.status(500).json({ 
            message: 'Failed to fetch faculty',
            error: error.message 
        });
    }
});

// Update faculty
router.put('/faculty/:id', async (req, res) => {
    try {
        console.log('🔍 Updating faculty with data:', req.body);
        console.log('🔍 Faculty ID:', req.params.id);

        // Prepare update data
        const updateData = { ...req.body };

        // Process subjects to handle section-based format (e.g., "OS_A" -> "OS")
        if (updateData.subjects && Array.isArray(updateData.subjects)) {
            // Keep the full subject-section format for better tracking
            updateData.subjects = updateData.subjects;
        } else if (updateData.subjects && !Array.isArray(updateData.subjects)) {
            updateData.subjects = [];
        }
        
        // Ensure arrays are properly handled
        if (updateData.departments && !Array.isArray(updateData.departments)) {
            updateData.departments = [];
        }
        if (updateData.labs && !Array.isArray(updateData.labs)) {
            updateData.labs = [];
        }
        if (updateData.facultyAssignments && !Array.isArray(updateData.facultyAssignments)) {
            updateData.facultyAssignments = [];
        }

        console.log('🔍 Processed update data:', updateData);

        const faculty = await User.findByIdAndUpdate(
            req.params.id,
            updateData,
            { new: true, runValidators: false }
        ).select('-password');

        if (!faculty) {
            return res.status(404).json({ message: 'Faculty not found' });
        }

        console.log('✅ Updated faculty:', faculty.name);

        res.json({
            message: 'Faculty updated successfully',
            faculty
        });
    } catch (error) {
        console.error('❌ Update faculty error:', error);
        res.status(500).json({ 
            message: 'Server error',
            error: error.message 
        });
    }
});

// Delete faculty
router.delete('/faculty/:id', async (req, res) => {
    try {
        console.log('🗑️ Deleting faculty with ID:', req.params.id);
        
        const faculty = await User.findById(req.params.id);
        
        if (!faculty) {
            console.log('❌ Faculty not found:', req.params.id);
            return res.status(404).json({ message: 'Faculty not found' });
        }

        console.log('🔍 Found faculty to delete:', faculty.name);

        // Delete the faculty
        await User.findByIdAndDelete(req.params.id);

        console.log('✅ Faculty deleted successfully');

        res.json({ 
            message: 'Faculty deleted successfully',
            deletedFaculty: faculty.name
        });
    } catch (error) {
        console.error('❌ Delete faculty error:', error);
        res.status(500).json({ 
            message: 'Server error',
            error: error.message 
        });
    }
});

// Remove assigned subject from faculty
router.delete('/faculty/:id/subjects/:subjectName', async (req, res) => {
    try {
        const { id, subjectName } = req.params;
        
        const faculty = await User.findById(id);
        
        if (!faculty) {
            return res.status(404).json({ message: 'Faculty not found' });
        }

        if (!faculty.subjects || !faculty.subjects.includes(subjectName)) {
            return res.status(404).json({ message: 'Subject not assigned to this faculty' });
        }

        // Remove the subject from the faculty's subjects array
        faculty.subjects = faculty.subjects.filter(subject => subject !== subjectName);
        await faculty.save();

        res.json({ 
            message: 'Subject removed from faculty successfully',
            faculty: {
                id: faculty._id,
                name: faculty.name,
                subjects: faculty.subjects
            }
        });
    } catch (error) {
        console.error('Remove subject from faculty error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Remove assigned department from faculty
router.delete('/faculty/:id/departments/:departmentName', async (req, res) => {
    try {
        const { id, departmentName } = req.params;
        
        const faculty = await User.findById(id);
        
        if (!faculty) {
            return res.status(404).json({ message: 'Faculty not found' });
        }

        if (!faculty.departments || !faculty.departments.includes(departmentName)) {
            return res.status(404).json({ message: 'Department not assigned to this faculty' });
        }

        // Remove the department from the faculty's departments array
        faculty.departments = faculty.departments.filter(dept => dept !== departmentName);
        await faculty.save();

        res.json({ 
            message: 'Department removed from faculty successfully',
            faculty: {
                id: faculty._id,
                name: faculty.name,
                departments: faculty.departments
            }
        });
    } catch (error) {
        console.error('Remove department from faculty error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Remove assigned assignment from faculty
router.delete('/faculty/:id/assignments/:assignmentIndex', async (req, res) => {
    try {
        const { id, assignmentIndex } = req.params;
        
        const faculty = await User.findById(id);
        
        if (!faculty) {
            return res.status(404).json({ message: 'Faculty not found' });
        }

        if (!faculty.facultyAssignments || !faculty.facultyAssignments[assignmentIndex]) {
            return res.status(404).json({ message: 'Assignment not found' });
        }

        // Remove the assignment from the faculty's assignments array
        faculty.facultyAssignments.splice(parseInt(assignmentIndex), 1);
        await faculty.save();

        res.json({ 
            message: 'Assignment removed from faculty successfully',
            faculty: {
                id: faculty._id,
                name: faculty.name,
                facultyAssignments: faculty.facultyAssignments
            }
        });
    } catch (error) {
        console.error('Remove assignment from faculty error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// ==================== ROOM MANAGEMENT ====================

// Add room
router.post('/rooms', [
    body('roomNumber').trim().notEmpty().withMessage('Room number is required'),
    body('departments').isArray({ min: 1 }).withMessage('At least one department is required'),
    body('capacity').isInt({ min: 1 }).withMessage('Capacity must be at least 1'),
    body('isLab').optional().isBoolean(),
    body('labType').optional().trim()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { roomNumber, departments, capacity, isLab, labType } = req.body;

        // Check if room already exists
        const existingRoom = await Room.findOne({ roomNumber });
        if (existingRoom) {
            return res.status(400).json({ message: 'Room with this number already exists' });
        }

        const room = new Room({
            roomNumber,
            department: departments[0], // Keep backward compatibility
            departments: departments,
            capacity,
            roomAssignments: req.body.roomAssignments || []
        });

        await room.save();

        res.status(201).json({
            message: 'Room added successfully',
            room
        });
    } catch (error) {
        console.error('Add room error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Get all rooms
router.get('/rooms', async (req, res) => {
    try {
        console.log('🔍 Fetching rooms...');
        const rooms = await Room.find().sort({ department: 1, roomNumber: 1 });
        console.log('✅ Found', rooms.length, 'rooms');
        const codeToName = await getDepartmentCodeToNameMap();
        const mappedRooms = rooms.map(room => {
          const mapped = room.toObject();
          mapped.departmentName = codeToName[mapped.department] || mapped.department;
          return mapped;
        });
        res.json(mappedRooms);
    } catch (error) {
        console.error('❌ Get rooms error:', error);
        res.status(500).json({ 
            message: 'Failed to fetch rooms',
            error: error.message 
        });
    }
});

// Update room
router.put('/rooms/:id', async (req, res) => {
    try {
        console.log('🔍 Updating room with data:', req.body);
        console.log('🔍 Room ID:', req.params.id);

        // Prepare update data
        const updateData = { ...req.body };

        // Convert capacity to integer if provided
        if (updateData.capacity !== undefined) {
            updateData.capacity = parseInt(updateData.capacity);
        }

        console.log('🔍 Processed update data:', updateData);

        const room = await Room.findByIdAndUpdate(
            req.params.id,
            updateData,
            { new: true, runValidators: false }
        );

        if (!room) {
            return res.status(404).json({ message: 'Room not found' });
        }

        console.log('✅ Updated room:', room.roomNumber);

        res.json({
            message: 'Room updated successfully',
            room
        });
    } catch (error) {
        console.error('❌ Update room error:', error);
        res.status(500).json({ 
            message: 'Server error',
            error: error.message 
        });
    }
});

// Delete room
router.delete('/rooms/:id', async (req, res) => {
    try {
        console.log('🗑️ Deleting room with ID:', req.params.id);
        
        const room = await Room.findById(req.params.id);
        
        if (!room) {
            console.log('❌ Room not found:', req.params.id);
            return res.status(404).json({ message: 'Room not found' });
        }

        console.log('🔍 Found room to delete:', room.roomNumber);

        // Delete the room
        await Room.findByIdAndDelete(req.params.id);

        console.log('✅ Room deleted successfully');

        res.json({ 
            message: 'Room deleted successfully',
            deletedRoom: room.roomNumber
        });
    } catch (error) {
        console.error('❌ Delete room error:', error);
        res.status(500).json({ 
            message: 'Server error',
            error: error.message 
        });
    }
});

// ==================== DATA VALIDATION ====================

// Check timetable generation prerequisites
router.post('/check-timetable-prerequisites', [
    body('department').trim().notEmpty().withMessage('Department is required'),
    body('year').isInt({ min: 1, max: 4 }).withMessage('Year must be between 1 and 4'),
    body('semester').isInt({ min: 1, max: 8 }).withMessage('Semester must be between 1 and 8'),
    body('section').trim().notEmpty().withMessage('Section is required')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { department, year, semester, section } = req.body;

        // Get subjects for this semester
        const subjects = await Subject.find({
            $or: [
                { department: department },
                { departments: { $in: [department] } }
            ],
            year,
            semester
        });

        // Get faculty members who can teach these subjects
        const allFaculty = await User.find({ role: 'faculty' });
        const facultyMembers = allFaculty.filter(f => 
            f.departments && f.departments.includes(department) &&
            f.subjects && f.subjects.length > 0
        );

        // Check which subjects have faculty assigned
        const subjectsWithFaculty = subjects.filter(subject => {
            return facultyMembers.some(faculty => 
                faculty.subjects.includes(subject.name)
            );
        });

        const subjectsWithoutFaculty = subjects.filter(subject => {
            return !facultyMembers.some(faculty => 
                faculty.subjects.includes(subject.name)
            );
        });

        // Get rooms for this department
        const rooms = await Room.find({
            $or: [
                { department: department },
                { departments: { $in: [department] } }
            ],
            isActive: true
        });

        const result = {
            department,
            year,
            semester,
            section,
            canGenerate: subjects.length > 0 && facultyMembers.length > 0 && rooms.length > 0,
            subjects: {
                total: subjects.length,
                list: subjects.map(s => ({ 
                    name: s.name, 
                    code: s.code, 
                    departments: s.departments || [s.department],
                    periodsPerWeek: s.periodsPerWeek,
                    isLab: s.isLab
                })),
                withFaculty: subjectsWithFaculty.map(s => s.name),
                withoutFaculty: subjectsWithoutFaculty.map(s => s.name)
            },
            faculty: {
                total: facultyMembers.length,
                list: facultyMembers.map(f => ({ 
                    name: f.name, 
                    departments: f.departments, 
                    subjects: f.subjects 
                }))
            },
            rooms: {
                total: rooms.length,
                list: rooms.map(r => ({ roomNumber: r.roomNumber, capacity: r.capacity, isLab: r.isLab }))
            },
            issues: []
        };

        if (subjects.length === 0) {
            result.issues.push('No subjects found for this department, year, and semester');
        }
        if (facultyMembers.length === 0) {
            result.issues.push('No faculty found for this department');
        }
        if (subjectsWithoutFaculty.length > 0) {
            result.issues.push(`Subjects without faculty: ${subjectsWithoutFaculty.map(s => s.name).join(', ')}`);
        }
        if (rooms.length === 0) {
            result.issues.push('No rooms available for this department');
        }

        res.json(result);
    } catch (error) {
        console.error('Check timetable prerequisites error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// ==================== TIMETABLE GENERATION ====================

// Check if timetable generation is possible
router.post('/check-timetable-generation', [
    body('department').trim().notEmpty().withMessage('Department is required'),
    body('year').isInt({ min: 1, max: 4 }).withMessage('Year must be between 1 and 4'),
    body('semester').isInt({ min: 1, max: 8 }).withMessage('Semester must be between 1 and 8'),
    body('section').trim().notEmpty().withMessage('Section is required'),
    body('periodsPerDay').optional().isInt({ min: 4, max: 8 }).withMessage('Periods per day must be between 4 and 10'),
    body('workingDaysPerWeek').optional().isInt({ min: 5, max: 6 }).withMessage('Working days per week must be between 5 and 7')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { department, year, semester, section, periodsPerDay = 6, workingDaysPerWeek = 5 } = req.body;

        // Convert year and semester to numbers
        const yearNum = parseInt(year);
        const semesterNum = parseInt(semester);

        console.log('🔍 Debug check-timetable-generation:');
        console.log('  - department:', department);
        console.log('  - year:', year, '->', yearNum);
        console.log('  - semester:', semester, '->', semesterNum);

        // Get subjects for this semester and section (check both department field and departments array)
        const subjects = await Subject.find({
            $or: [
                { department: department },
                { departments: { $in: [department] } }
            ],
            year: yearNum,
            semester: semesterNum,
            sections: { $in: [section] } // Filter by section
        });

        console.log(`🔍 Found ${subjects.length} subjects for ${department} Year ${year} Semester ${semester} Section ${section}`);
        subjects.forEach(s => console.log(`  - ${s.name}: sections=${s.sections}, periods=${s.periodsPerWeek}`));

        console.log('🔍 Found subjects:', subjects.length);
        subjects.forEach(s => console.log(`  - ${s.name}: dept=${s.department}, year=${s.year}, sem=${s.semester}`));

        if (subjects.length === 0) {
            return res.status(400).json({ 
                message: `No subjects found for ${department} Year ${year} Semester ${semester} Section ${section}`,
                canGenerate: false,
                issues: ['No subjects found for this department/year/semester/section combination']
            });
        }

        // Get faculty members who can teach these subjects AND are assigned to this section
        const allFaculty = await User.find({ role: 'faculty' });
        console.log(`🔍 Checking ${allFaculty.length} total faculty for ${department} Year ${year} Semester ${semester} Section ${section}`);
        
        const facultyMembers = allFaculty.filter(f => {
            // Check if faculty has the department
            const hasDepartment = f.departments && f.departments.includes(department);
            
            // Check if faculty has the subjects
            const hasSubjects = f.subjects && f.subjects.some(subject => 
                subjects.map(s => s.name).includes(subject)
            );
            
            // Check if faculty has detailed assignments for this section
            const hasSectionAssignment = f.facultyAssignments && f.facultyAssignments.some(assignment => 
                assignment.department === department &&
                assignment.year === yearNum &&
                assignment.semester === semesterNum &&
                assignment.sections && assignment.sections.includes(section)
            );
            
            const isQualified = hasDepartment && hasSubjects && hasSectionAssignment;
            
            if (!isQualified) {
                console.log(`  ❌ ${f.name}: dept=${hasDepartment}, subjects=${hasSubjects}, section=${hasSectionAssignment}`);
            } else {
                console.log(`  ✅ ${f.name}: qualified for ${department} Y${year} S${semester} Section ${section}`);
            }
            
            return isQualified;
        });
        
        console.log(`🔍 Debug: Found ${allFaculty.length} total faculty, ${facultyMembers.length} matching faculty`);
        facultyMembers.forEach(f => {
            console.log(`   - ${f.name}: ${f.departments}, ${f.subjects}`);
        });

        if (facultyMembers.length === 0) {
            return res.status(400).json({ 
                message: `No faculty members assigned to ${department} Year ${year} Semester ${semester} Section ${section}. Please assign faculty to this section first.`,
                canGenerate: false,
                issues: ['No faculty members assigned to this department/year/semester/section combination']
            });
        }

        // Get available rooms assigned to this section
        const allRooms = await Room.find({
            $or: [
                { department: department },
                { departments: { $in: [department] } }
            ],
            isActive: true
        });
        
        console.log(`🔍 Checking ${allRooms.length} total rooms for ${department} Year ${year} Semester ${semester} Section ${section}`);
        
        // Filter rooms that have assignments for this section
        const rooms = allRooms.filter(room => {
            const hasSectionAssignment = room.roomAssignments && room.roomAssignments.some(assignment => 
                assignment.department === department &&
                assignment.year === yearNum &&
                assignment.semester === semesterNum &&
                assignment.sections && assignment.sections.includes(section)
            );
            
            if (!hasSectionAssignment) {
                console.log(`  ❌ ${room.roomNumber}: no assignment for ${department} Y${year} S${semester} Section ${section}`);
            } else {
                console.log(`  ✅ ${room.roomNumber}: assigned to ${department} Y${year} S${semester} Section ${section}`);
            }
            
            return hasSectionAssignment;
        });

        if (rooms.length === 0) {
            return res.status(400).json({ 
                message: `No rooms assigned to ${department} Year ${year} Semester ${semester} Section ${section}. Please assign rooms to this section first.`,
                canGenerate: false,
                issues: ['No rooms assigned to this department/year/semester/section combination']
            });
        }

        // Check for potential issues with dynamic periods
        const issues = [];
        const totalPeriodsNeeded = subjects.reduce((sum, subject) => sum + subject.periodsPerWeek, 0);
        const totalAvailablePeriods = periodsPerDay * workingDaysPerWeek; // Dynamic calculation

        if (totalPeriodsNeeded > totalAvailablePeriods) {
            issues.push(`Total periods needed (${totalPeriodsNeeded}) exceeds available periods (${totalAvailablePeriods})`);
        }

        // Check if each subject has faculty
        subjects.forEach(subject => {
            const availableFaculty = facultyMembers.filter(f => f.subjects.includes(subject.name));
            if (availableFaculty.length === 0) {
                issues.push(`No faculty available for subject: ${subject.name}`);
            }
        });

        // Comprehensive validation summary
        console.log(`\n📊 VALIDATION SUMMARY for ${department} Y${year} S${semester} Section ${section}:`);
        console.log(`  📚 Subjects: ${subjects.length} found`);
        console.log(`  👨‍🏫 Faculty: ${facultyMembers.length} qualified`);
        console.log(`  🏫 Rooms: ${rooms.length} assigned`);
        console.log(`  ⏰ Total periods needed: ${totalPeriodsNeeded}`);
        console.log(`  📅 Total available periods: ${totalAvailablePeriods}`);
        
        if (issues.length > 0) {
            console.log(`  ❌ Issues found: ${issues.length}`);
            issues.forEach(issue => console.log(`    - ${issue}`));
        } else {
            console.log(`  ✅ All prerequisites met - timetable generation possible`);
        }
        
        res.json({
            canGenerate: issues.length === 0,
            message: issues.length === 0 ? 'Timetable generation is possible' : 'Issues found',
            issues,
            summary: {
                subjects: subjects.length,
                faculty: facultyMembers.length,
                rooms: rooms.length,
                totalPeriodsNeeded,
                totalAvailablePeriods,
                periodsPerDay,
                workingDaysPerWeek
            },
            subjects: {
                total: subjects.length,
                list: subjects.map(s => ({ name: s.name, periodsPerWeek: s.periodsPerWeek, isLab: s.isLab }))
            },
            faculty: {
                total: facultyMembers.length,
                list: facultyMembers.map(f => ({ name: f.name, subjects: f.subjects }))
            },
            rooms: {
                total: rooms.length,
                list: rooms.map(r => ({ name: r.roomNumber, isLab: r.isLab }))
            }
        });

    } catch (error) {
        console.error('Check timetable generation error:', error);
        res.status(500).json({ 
            message: 'Error checking timetable generation',
            error: error.message 
        });
    }
});

// Generate timetable for a specific section
router.post('/generate-timetable', [
    body('department').trim().notEmpty().withMessage('Department is required'),
    body('year').isInt({ min: 1, max: 4 }).withMessage('Year must be between 1 and 4'),
    body('semester').isInt({ min: 1, max: 8 }).withMessage('Semester must be between 1 and 8'),
    body('section').trim().notEmpty().withMessage('Section is required'),
    body('periodsPerDay').isInt({ min: 4, max: 8 }).withMessage('Periods per day must be between 4 and 8'),
    body('workingDaysPerWeek').isInt({ min: 5, max: 6 }).withMessage('Working days per week must be between 5 and 6'),
    body('subjectHours').optional().isObject().withMessage('Subject hours must be an object')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { department, year, semester, section, periodsPerDay = 7, workingDaysPerWeek = 5, subjectHours = {} } = req.body;
        
        // Debug logging
        console.log('🔍 Request body:', req.body);
        console.log('🔍 Extracted values:');
        console.log('  - department:', department);
        console.log('  - year:', year);
        console.log('  - semester:', semester);
        console.log('  - section:', section);
        console.log('  - periodsPerDay:', periodsPerDay);
        console.log('  - workingDaysPerWeek:', workingDaysPerWeek);
        console.log('  - subjectHours:', subjectHours);

        // Check if timetable already exists for this section
        const existingTimetable = await Timetable.findOne({
            department,
            year,
            semester,
            section
        });

        if (existingTimetable) {
            return res.status(400).json({ 
                message: 'Timetable already exists for this section. Please delete the existing one first.' 
            });
        }

        // Generate timetable with dynamic parameters
        const generator = new TimetableGenerator(periodsPerDay, workingDaysPerWeek);
        const { timetable, facultyTimetables: initialFacultyTimetables } = await generator.generateTimetable(
            department, year, semester, section, [], periodsPerDay, workingDaysPerWeek, subjectHours
        );

        // Always regenerate facultyTimetables from the main timetable and current faculty list
        const allFaculty = await User.find({ role: 'faculty' });
        const facultyMembers = allFaculty.filter(f =>
            f.departments && f.departments.includes(department) &&
            f.subjects && f.subjects.some(subject =>
                Object.values(timetable).flat().some(slot => slot && slot.subject === subject)
            )
        );
        const facultyTimetables = generator.generateFacultyTimetables(timetable, facultyMembers);

        // Ensure values are not undefined
        const finalPeriodsPerDay = periodsPerDay || 7;
        const finalWorkingDaysPerWeek = workingDaysPerWeek || 5;
        
        console.log('🔍 Final values for timetable creation:');
        console.log('  - finalPeriodsPerDay:', finalPeriodsPerDay);
        console.log('  - finalWorkingDaysPerWeek:', finalWorkingDaysPerWeek);
        
        // Save timetable to database
        const newTimetable = new Timetable({
            department,
            year,
            semester,
            section,
            timetable,
            facultyTimetables,
            generatedBy: req.user._id,
            numberOfPeriodsPerDay: finalPeriodsPerDay,
            numberOfWorkingDays: finalWorkingDaysPerWeek
        });

        await newTimetable.save();
        console.log('✅ New timetable saved with ID:', newTimetable._id);
        
        // Ensure the timetable is immediately available for faculty and students
        console.log('🔄 Timetable data is now live and available for faculty and students');
        console.log('📊 Generated timetable details:');
        console.log(`   - Department: ${department}`);
        console.log(`   - Year: ${year}, Semester: ${semester}, Section: ${section}`);
        console.log(`   - Periods per day: ${periodsPerDay}`);
        console.log(`   - Working days per week: ${workingDaysPerWeek}`);
        console.log(`   - Total slots: ${periodsPerDay * workingDaysPerWeek}`);
        
        res.status(201).json({
            message: 'Timetable generated successfully and is now live',
            _id: newTimetable._id, // For frontend redirect
            timetable: newTimetable,
            summary: {
                department,
                year,
                semester,
                section,
                periodsPerDay,
                workingDaysPerWeek,
                totalSlots: periodsPerDay * workingDaysPerWeek,
                generatedAt: new Date()
            }
        });

    } catch (error) {
        console.error('Generate timetable error:', error);
        res.status(500).json({ 
            message: 'Error generating timetable',
            error: error.message 
        });
    }
});

// Get all timetables
router.get('/timetables', async (req, res) => {
    try {
        const timetables = await Timetable.find({ isActive: true })
            .populate('generatedBy', 'name')
            .sort({ department: 1, year: 1, semester: 1, section: 1 });
        const codeToName = await getDepartmentCodeToNameMap();
        const mappedTimetables = timetables.map(tt => {
          const mapped = tt.toObject();
          mapped.departmentName = codeToName[mapped.department] || mapped.department;
          return mapped;
        });
        res.json(mappedTimetables);
    } catch (error) {
        console.error('Get timetables error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Get specific timetable by ID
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

// Delete timetable
router.delete('/timetables/:id', async (req, res) => {
    try {
        const timetable = await Timetable.findByIdAndDelete(req.params.id);
        
        if (!timetable) {
            return res.status(404).json({ message: 'Timetable not found' });
        }

        res.json({ message: 'Timetable deleted successfully' });
    } catch (error) {
        console.error('Delete timetable error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Utility to build code-to-name map
async function getDepartmentCodeToNameMap() {
  const departments = await Department.find();
  const map = {};
  departments.forEach(dept => { map[dept.code] = dept.name; });
  return map;
}

module.exports = router; 