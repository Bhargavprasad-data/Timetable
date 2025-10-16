# 📅 Timetable Management System

A comprehensive web-based timetable management system built with React.js (frontend) and Node.js (backend) that allows educational institutions to create, manage, and export timetables efficiently.

## 🌟 Features

### 📊 **Timetable Management**
- **Dynamic Timetable Generation**: Create timetables with configurable periods per day and working days
- **Real-time Editing**: Modify individual slots with subject, faculty, and room assignments
- **Multi-role Support**: Admin, Faculty, and Student dashboards with role-specific features
- **Department-wise Organization**: Organize timetables by department, year, semester, and section

### 📋 **Subject-Faculty-Room Tracking**
- **Comprehensive Details Table**: Display subject assignments with faculty and room information
- **Lab Management**: Special handling for laboratory sessions with lab names
- **Room Allocation**: Track room numbers and lab assignments
- **Faculty Assignment**: Link subjects to assigned faculty members

### 📄 **PDF Export System**
- **Professional PDF Generation**: Export timetables with complete formatting
- **Multi-page Support**: Handle large timetables across multiple PDF pages
- **Complete Content Export**: Includes header, main timetable, subject details, and signature fields
- **Clean Layout**: Optimized for printing with proper borders and spacing

### 👥 **User Management**
- **Authentication System**: Secure login with role-based access control
- **Multiple User Roles**: Admin, Faculty, and Student with different permissions
- **Profile Management**: User settings and password management

### 📈 **Additional Features**
- **Attendance Tracking**: Monitor student attendance for each subject
- **Faculty Notes**: Allow faculty to add notes and announcements
- **File Management**: Upload and manage course materials
- **Free Hours Tracking**: View faculty availability and free periods
- **Statistics Dashboard**: Overview of timetable utilization and metrics

## 🏗️ Project Structure

```
timetables/
├── backend/                 # Node.js Backend
│   ├── middleware/         # Authentication & validation middleware
│   │   └── auth.js
│   ├── models/            # Database models
│   │   ├── Attendance.js
│   │   ├── Department.js
│   │   ├── FacultyNote.js
│   │   ├── File.js
│   │   ├── Room.js
│   │   ├── Subject.js
│   │   ├── Timetable.js
│   │   └── User.js
│   ├── routes/            # API routes
│   │   ├── admin.js       # Admin management routes
│   │   ├── attendance.js  # Attendance tracking
│   │   ├── auth.js        # Authentication routes
│   │   ├── faculty.js     # Faculty-specific routes
│   │   ├── public.js      # Public routes
│   │   ├── student.js     # Student-specific routes
│   │   └── timetable.js   # Timetable CRUD operations
│   ├── utils/
│   │   └── timetableGeneratorDynamic.js  # Timetable generation logic
│   ├── mockDatabase.js    # Mock data for development
│   └── server.js          # Express server setup
│
├── frontend/              # React.js Frontend
│   ├── public/           # Static files
│   │   ├── index.html
│   │   ├── manifest.json
│   │   └── sw.js        # Service worker for PWA
│   ├── src/
│   │   ├── components/   # Reusable components
│   │   │   ├── AttendanceModal.js
│   │   │   ├── Chart.js
│   │   │   ├── ConfirmDialog.js
│   │   │   ├── ErrorBoundary.js
│   │   │   ├── Loading.js
│   │   │   ├── Navbar.js
│   │   │   ├── Notification.js
│   │   │   ├── Pagination.js
│   │   │   ├── ProgressBar.js
│   │   │   ├── ProtectedRoute.js
│   │   │   ├── SearchBox.js
│   │   │   ├── StatisticsCard.js
│   │   │   ├── TimetableNotification.js
│   │   │   └── TimetablePDF.js         # PDF export component
│   │   ├── context/      # React context
│   │   │   └── AuthContext.js
│   │   ├── pages/        # Main application pages
│   │   │   ├── AdminDashboard.js       # Admin control panel
│   │   │   ├── AdminManagement.js      # User management
│   │   │   ├── AttendancePage.js       # Attendance tracking
│   │   │   ├── FacultyAttendancePage.js
│   │   │   ├── FacultyDashboard.js     # Faculty dashboard
│   │   │   ├── FacultyFreeHours.js     # Faculty schedule view
│   │   │   ├── FacultyGroupList.js     # Group management
│   │   │   ├── FacultyNotes.js         # Faculty announcements
│   │   │   ├── ForgotPasswordPage.js   # Password recovery
│   │   │   ├── Home.js                 # Landing page
│   │   │   ├── Login.js                # Authentication
│   │   │   ├── NotFound.js             # 404 page
│   │   │   ├── OtherFacultyFreeHours.js
│   │   │   ├── Register.js             # User registration
│   │   │   ├── ResetPasswordPage.js    # Password reset
│   │   │   ├── Settings.js             # User settings
│   │   │   ├── StudentAttendancePage.js
│   │   │   ├── StudentDashboard.js     # Student dashboard
│   │   │   ├── StudentFilesPage.js     # Course materials
│   │   │   ├── TimetableGeneration.js  # Timetable creation
│   │   │   └── TimetableView.js        # Timetable display & PDF export
│   │   ├── utils/        # Utility functions
│   │   │   ├── api.js    # API client
│   │   │   ├── exportUtils.js  # Export utilities
│   │   │   └── helpers.js      # Helper functions
│   │   ├── App.js        # Main app component
│   │   ├── index.js      # React entry point
│   │   └── index.css     # Global styles
│   ├── package.json      # Frontend dependencies
│   └── package-lock.json
│
├── uploads/              # File upload storage
└── README.md            # This file
```

## 🚀 Getting Started

### Prerequisites

- **Node.js** (v16 or higher)
- **npm** or **yarn**
- **MongoDB** (for database)
- **Git** (for version control)

### Installation

1. **Clone the Repository**
   ```bash
   git clone <repository-url>
   cd timetables
   ```

2. **Install Backend Dependencies**
   ```bash
   cd backend
   npm install
   ```

3. **Install Frontend Dependencies**
   ```bash
   cd ../frontend
   npm install
   ```

4. **Environment Setup**
   Create a `.env` file in the backend directory:
   ```env
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/timetables
   JWT_SECRET=your_jwt_secret_key
   NODE_ENV=development
   ```

5. **Start the Application**
   
   **Backend Server:**
   ```bash
   cd backend
   npm start
   ```
   
   **Frontend Development Server:**
   ```bash
   cd frontend
   npm start
   ```

6. **Access the Application**
   - Frontend: `http://localhost:3000`
   - Backend API: `http://localhost:5000`

## 🔧 Key Technologies

### **Frontend**
- **React.js**: Component-based UI framework
- **React Router**: Client-side routing
- **Framer Motion**: Smooth animations and transitions
- **Lucide React**: Modern icon library
- **React Toastify**: Toast notifications
- **jsPDF**: PDF generation
- **html2canvas**: HTML to canvas conversion for PDF export

### **Backend**
- **Node.js**: Runtime environment
- **Express.js**: Web framework
- **MongoDB**: Database
- **Mongoose**: MongoDB object modeling
- **JWT**: Authentication tokens
- **Multer**: File upload handling
- **bcryptjs**: Password hashing

## 📋 Usage Guide

### **For Administrators**

1. **Login** with admin credentials
2. **Navigate to Admin Dashboard** to access management features
3. **Create Timetables**:
   - Go to "Timetable Generation"
   - Configure department, year, semester, section
   - Set periods per day and working days
   - Add subjects, faculty, and rooms
   - Generate the timetable

4. **Manage Users**:
   - Add/Edit faculty and student accounts
   - Assign roles and permissions
   - Monitor user activities

5. **Export Timetables**:
   - Open any timetable in "Timetable View"
   - Click "Save as PDF" to download
   - PDF includes: Header, Main timetable, Subject details, Signature fields

### **For Faculty**

1. **Login** with faculty credentials
2. **View Personal Dashboard** with assigned subjects
3. **Check Free Hours** to see availability
4. **Manage Attendance** for assigned subjects
5. **Add Notes** and announcements for students
6. **Upload Files** and course materials

### **For Students**

1. **Login** with student credentials
2. **View Personal Timetable** for your section
3. **Check Attendance** records
4. **Access Course Materials** uploaded by faculty
5. **View Announcements** and faculty notes

## 🎨 PDF Export Features

The system includes a sophisticated PDF export system with the following features:

### **PDF Content Structure**
1. **Header Section**:
   - Department, Year, Semester, Section information
   - Generation date and metadata
   - Professional formatting

2. **Main Timetable Grid**:
   - Complete weekly schedule
   - Color-coded cells for different activities
   - Lunch breaks and free periods clearly marked
   - Subject, faculty, and room information

3. **Subject-Faculty-Room Details Table**:
   - Comprehensive list of all subjects
   - Assigned faculty members
   - Room numbers and lab assignments
   - Duplicate-free entries

4. **Signature Fields**:
   - HOD signature section
   - Principal signature section
   - Professional layout for official use

### **Technical Implementation**
- **Separate PDF Component**: Clean rendering without display conflicts
- **Multi-page Support**: Handles large timetables across multiple pages
- **Optimized Styling**: Print-friendly fonts, colors, and spacing
- **No Duplication**: Resolved double-table issues with isolated rendering

## 🔐 Security Features

- **JWT Authentication**: Secure token-based authentication
- **Role-based Access Control**: Different permissions for admin, faculty, students
- **Password Hashing**: bcrypt for secure password storage
- **Protected Routes**: Frontend route protection based on user roles
- **File Upload Security**: Validated file uploads with size limits

## 🌐 API Endpoints

### **Authentication**
- `POST /auth/login` - User login
- `POST /auth/register` - User registration
- `POST /auth/forgot-password` - Password recovery
- `POST /auth/reset-password` - Password reset

### **Timetables**
- `GET /timetable` - Get all timetables
- `GET /timetable/:id` - Get specific timetable
- `POST /timetable` - Create new timetable
- `PUT /timetable/:id` - Update timetable
- `DELETE /timetable/:id` - Delete timetable
- `PATCH /timetable/update-slot` - Update individual slot

### **Admin**
- `GET /admin/users` - Get all users
- `GET /admin/faculty` - Get faculty list
- `POST /admin/users` - Create user
- `PUT /admin/users/:id` - Update user
- `DELETE /admin/users/:id` - Delete user

### **Attendance**
- `GET /attendance/:timetableId` - Get attendance records
- `POST /attendance` - Mark attendance
- `PUT /attendance/:id` - Update attendance

## 🤝 Contributing

1. **Fork the repository**
2. **Create a feature branch**: `git checkout -b feature/new-feature`
3. **Make your changes** and commit: `git commit -m 'Add new feature'`
4. **Push to the branch**: `git push origin feature/new-feature`
5. **Submit a Pull Request**

### **Development Guidelines**
- Follow React best practices and hooks usage
- Use meaningful component and function names
- Add comments for complex logic
- Test thoroughly before submitting
- Follow the existing code style and structure

## 🐛 Troubleshooting

### **Common Issues**

1. **PDF Export Not Working**:
   - Ensure all dependencies are installed
   - Check browser console for errors
   - Verify timetable data is properly loaded

2. **Authentication Issues**:
   - Check JWT token validity
   - Verify backend server is running
   - Clear browser localStorage if needed

3. **Database Connection Issues**:
   - Ensure MongoDB is running
   - Check connection string in .env file
   - Verify database permissions

4. **File Upload Issues**:
   - Check upload directory permissions
   - Verify file size limits
   - Ensure multer middleware is configured

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 👨‍💻 Authors

- **Development Team** - Initial work and ongoing maintenance

## 🙏 Acknowledgments

- React.js community for excellent documentation
- Express.js team for the robust backend framework
- MongoDB for reliable database solutions
- All contributors who helped improve this system

---

## 📞 Support

For support, email bhargavvana80@gmail.com or create an issue in the repository.

**Happy Scheduling! 📅✨**
