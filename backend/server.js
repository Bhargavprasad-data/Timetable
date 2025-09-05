const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const MockDatabase = require('./mockDatabase');

// Load environment variables
dotenv.config();

const app = express();

// Security middleware
app.use(helmet());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
// app.use('/api/', limiter); // Temporarily disabled for testing

// Middleware - More permissive CORS for development
app.use(cors({
  origin: true, // Allow all origins in development
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'Origin'],
  exposedHeaders: ['Content-Length', 'X-Requested-With']
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Handle preflight requests more comprehensively
app.options('*', (req, res) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS, PATCH');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, Accept, Origin');
  res.header('Access-Control-Allow-Credentials', 'true');
  res.sendStatus(200);
});

// Serve static files from React app
app.use(express.static(path.join(__dirname, '../frontend/build')));

// Serve uploaded files statically
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Database connection and mock database setup
let mockDb = null;
let useMockDb = false;

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/timetables', {
    useNewUrlParser: true,
    useUnifiedTopology: true,
})
.then(() => {
    console.log('✅ Connected to MongoDB');
    useMockDb = false;
})
.catch(err => {
    console.error('❌ MongoDB connection error:', err);
    console.log('⚠️  Using in-memory storage for development');
    mockDb = new MockDatabase();
    useMockDb = true;
});

// Add connection error handler
mongoose.connection.on('error', (err) => {
    console.error('❌ MongoDB connection error:', err);
    if (!useMockDb) {
        console.log('🔄 Switching to mock database');
        mockDb = new MockDatabase();
        useMockDb = true;
    }
});

mongoose.connection.on('disconnected', () => {
    console.log('⚠️  MongoDB disconnected');
    if (!useMockDb) {
        console.log('🔄 Switching to mock database');
        mockDb = new MockDatabase();
        useMockDb = true;
    }
});

// Import routes
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const facultyRoutes = require('./routes/faculty');
const studentRoutes = require('./routes/student');
const timetableRoutes = require('./routes/timetable');
const publicRoutes = require('./routes/public');
const attendanceRoutes = require('./routes/attendance');

// Sample data setup route (no auth required)
const Department = require('./models/Department');
const Subject = require('./models/Subject');
const User = require('./models/User');
const Room = require('./models/Room');

app.post('/api/setup-sample-data', async (req, res) => {
    try {
        console.log('📤 Setting up sample data...');
        
        if (useMockDb) {
            // Use mock database
            console.log('🔄 Using mock database for sample data setup');
            const summary = mockDb.setupSampleData();
            console.log('✅ Sample data setup completed in mock database');
            
            return res.json({
                message: 'Sample data added successfully (mock database)',
                summary: summary
            });
        }
        
        // Check database connection
        if (mongoose.connection.readyState !== 1) {
            console.error('❌ Database not connected');
            return res.status(500).json({ 
                message: 'Database not connected. Please ensure MongoDB is running.',
                error: 'Database connection failed'
            });
        }

        // Add sample department if it doesn't exist
        let department = await Department.findOne({ name: 'Computer Science Engineering' });
        if (!department) {
            department = new Department({
                name: 'Computer Science Engineering',
                code: 'CSE',
                description: 'Computer Science and Engineering Department'
            });
            await department.save();
            console.log('✅ Department added');
        } else {
            console.log('✅ Department already exists');
        }

        // Add sample subjects if they don't exist
        const subjects = [
            {
                name: 'Data Structures',
                code: 'CS201',
                department: 'CSE',
                departments: ['CSE'],
                year: 2,
                semester: 3,
                periodsPerWeek: 4,
                isLab: false,
                labPeriods: 0,
                description: 'Fundamental data structures and algorithms'
            },
            {
                name: 'Object Oriented Programming',
                code: 'CS202',
                department: 'CSE',
                departments: ['CSE'],
                year: 2,
                semester: 3,
                periodsPerWeek: 3,
                isLab: true,
                labPeriods: 2,
                description: 'Object-oriented programming concepts'
            },
            {
                name: 'Database Management Systems',
                code: 'CS203',
                department: 'CSE',
                departments: ['CSE'],
                year: 3,
                semester: 5,
                periodsPerWeek: 3,
                isLab: false,
                labPeriods: 0,
                description: 'Database design and management'
            },
            {
                name: 'Computer Networks',
                code: 'CS204',
                department: 'CSE',
                departments: ['CSE'],
                year: 3,
                semester: 5,
                periodsPerWeek: 3,
                isLab: false,
                labPeriods: 0,
                description: 'Computer networking fundamentals'
            }
        ];

        for (const subjectData of subjects) {
            const existingSubject = await Subject.findOne({ code: subjectData.code });
            if (!existingSubject) {
                const subject = new Subject(subjectData);
                await subject.save();
                console.log(`✅ Subject ${subjectData.name} added`);
            } else {
                console.log(`✅ Subject ${subjectData.name} already exists`);
            }
        }

        // Add sample faculty if they don't exist
        const facultyMembers = [
            {
                name: 'Dr. John Smith',
                email: 'john.smith@college.edu',
                password: 'password123',
                role: 'faculty',
                department: 'CSE',
                title: 'Dr',
                facultyId: 'FAC001',
                subjects: ['Data Structures', 'Object Oriented Programming']
            },
            {
                name: 'Prof. Sarah Johnson',
                email: 'sarah.johnson@college.edu',
                password: 'password123',
                role: 'faculty',
                department: 'CSE',
                title: 'Prof',
                facultyId: 'FAC002',
                subjects: ['Database Management Systems', 'Computer Networks']
            }
        ];

        for (const facultyData of facultyMembers) {
            const existingFaculty = await User.findOne({ email: facultyData.email });
            if (!existingFaculty) {
                const faculty = new User(facultyData);
                await faculty.save();
                console.log(`✅ Faculty ${facultyData.name} added`);
            } else {
                console.log(`✅ Faculty ${facultyData.name} already exists`);
            }
        }

        // Add sample rooms if they don't exist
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
            }
        ];

        for (const roomData of rooms) {
            const existingRoom = await Room.findOne({ roomNumber: roomData.roomNumber });
            if (!existingRoom) {
                const room = new Room(roomData);
                await room.save();
                console.log(`✅ Room ${roomData.roomNumber} added`);
            } else {
                console.log(`✅ Room ${roomData.roomNumber} already exists`);
            }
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
            console.log('✅ Admin user added');
        } else {
            console.log('✅ Admin user already exists');
        }

        console.log('🎉 Sample data setup completed successfully');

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
        console.error('❌ Add sample data error:', error);
        res.status(500).json({ 
            message: 'Error adding sample data',
            error: error.message 
        });
    }
});

// Test endpoint to verify connection
app.get('/api/test', (req, res) => {
  res.json({ message: 'Backend is working!', timestamp: new Date().toISOString() });
});

// Use routes
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/faculty', facultyRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/timetable', timetableRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/attendance', attendanceRoutes);

// Add CORS headers to all responses
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS, PATCH');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, Accept, Origin');
  res.header('Access-Control-Allow-Credentials', 'true');
  next();
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : {}
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Serve React app for any other routes (only in production)
if (process.env.NODE_ENV === 'production') {
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/build', 'index.html'));
  });
}

const PORT = process.env.PORT || 5002;

const server = app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🔗 API: http://localhost:${PORT}/api`);
    console.log(`🌐 Frontend: http://localhost:3000`);
}).on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.log(`⚠️  Port ${PORT} is already in use. Please stop the existing server or use a different port.`);
        console.log(`💡 You can kill the existing process with: npx kill-port ${PORT}`);
        process.exit(1);
    } else {
        console.error('❌ Server error:', err);
        process.exit(1);
    }
}); 