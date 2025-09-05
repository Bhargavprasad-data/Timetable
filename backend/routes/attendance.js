const express = require('express');
const Attendance = require('../models/Attendance');
const User = require('../models/User');
const Timetable = require('../models/Timetable');
const { auth, authorize } = require('../middleware/auth');
const router = express.Router();

// Apply authentication to all routes
router.use(auth);

// Apply faculty-only authorization to specific routes (not all routes)
// Remove the global faculty authorization
// router.use(authorize('faculty')); - Remove this line

// Get attendance summary for current student - Student only
router.get('/my-attendance', authorize('student'), async (req, res) => {
  try {
    const student = req.user;
    if (!student || student.role !== 'student') {
      return res.status(403).json({ message: 'Only students can access their attendance.' });
    }

    // Get attendance records for this student
    const records = await Attendance.find({
      studentId: student._id,
      department: student.department,
      year: student.year,
      semester: student.semester,
      section: student.section
    }).sort({ date: -1 });

    if (records.length === 0) {
      return res.json({
        total: 0,
        present: 0,
        percentage: 0,
        dailySummary: {},
        subjectSummary: {},
        monthlySummary: {},
        records: []
      });
    }

    // --- Daily summary (with percentage) ---
    const dailySummary = {};
    records.forEach(r => {
      const dateStr = r.date.toISOString().slice(0, 10);
      if (!dailySummary[dateStr]) dailySummary[dateStr] = { total: 0, present: 0, absent: 0, periods: [] };
      dailySummary[dateStr].total++;
      if (r.status === 'Present') dailySummary[dateStr].present++;
      if (r.status === 'Absent') dailySummary[dateStr].absent++;
      dailySummary[dateStr].periods.push({ period: r.period, subject: r.subject, status: r.status });
    });
    
    // Add percentage for each day
    Object.keys(dailySummary).forEach(dateStr => {
      const d = dailySummary[dateStr];
      d.percentage = d.total > 0 ? (d.present / d.total) * 100 : 0;
    });

    // --- Monthly summary (average of daily percentages) ---
    const monthlySummary = {};
    Object.entries(dailySummary).forEach(([dateStr, d]) => {
      const [y, m] = dateStr.split('-');
      const key = `${y}-${m}`;
      if (!monthlySummary[key]) monthlySummary[key] = { days: 0, sumPercent: 0 };
      monthlySummary[key].days++;
      monthlySummary[key].sumPercent += d.percentage;
    });
    Object.keys(monthlySummary).forEach(k => {
      const m = monthlySummary[k];
      m.percentage = m.days > 0 ? (m.sumPercent / m.days) : 0;
    });

    // --- Subject-wise summary ---
    const subjectSummary = {};
    records.forEach(r => {
      if (!subjectSummary[r.subject]) subjectSummary[r.subject] = { total: 0, present: 0, absent: 0 };
      subjectSummary[r.subject].total++;
      if (r.status === 'Present') subjectSummary[r.subject].present++;
      if (r.status === 'Absent') subjectSummary[r.subject].absent++;
    });
    Object.keys(subjectSummary).forEach(sub => {
      const s = subjectSummary[sub];
      s.percentage = s.total > 0 ? (s.present / s.total) * 100 : 0;
    });

    // --- Overall summary (average of daily percentages) ---
    const allDailyPercentages = Object.values(dailySummary).map(d => d.percentage);
    const percentage = allDailyPercentages.length > 0 ? (allDailyPercentages.reduce((a, b) => a + b, 0) / allDailyPercentages.length) : 0;
    const total = allDailyPercentages.length; // number of days
    const present = Object.values(dailySummary).reduce((acc, d) => acc + d.present, 0);

    res.json({
      total,
      present,
      percentage,
      dailySummary,
      subjectSummary,
      monthlySummary,
      records
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching attendance', error: error.message });
  }
});

// Get students for a class slot - Faculty only
router.get('/students-for-slot', authorize('faculty'), async (req, res) => {
  const { department, year, semester, section } = req.query;
  
  console.log('🔍 Fetching students for slot:', { department, year, semester, section });
  
  try {
    const query = {
      role: 'student',
      department,
      year: parseInt(year),
      semester: parseInt(semester),
      section
    };
    
    console.log('🔍 Query:', query);
    
    const students = await User.find(query).select('-password');
    console.log('✅ Found students:', students.length);
    console.log('✅ Students:', students.map(s => ({ name: s.name, email: s.email })));
    
    res.json(students);
  } catch (error) {
    console.error('❌ Error fetching students:', error);
    res.status(500).json({ message: 'Error fetching students', error: error.message });
  }
});

// Mark attendance for a class - Faculty only
router.post('/mark', authorize('faculty'), async (req, res) => {
  const { records } = req.body; // Array of {studentId, facultyId, subject, date, period, status, department, year, semester, section}
  
  console.log('📝 Attendance marking request received:', { 
    facultyId: req.user._id, 
    facultyName: req.user.name,
    recordsCount: records ? records.length : 0 
  });
  
  if (!records || !Array.isArray(records) || records.length === 0) {
    return res.status(400).json({ message: 'No attendance records provided' });
  }
  
  try {
    const faculty = req.user;
    if (!faculty || faculty.role !== 'faculty') {
      return res.status(403).json({ message: 'Only faculty can mark attendance.' });
    }
    
    // Date validation: Check if the requested date is valid
    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const todayEnd = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59, 999);
    
    for (const rec of records) {
      // Validate required fields
      if (!rec.studentId || !rec.subject || !rec.date || !rec.period || !rec.department || !rec.year || !rec.semester || !rec.section) {
        console.error('❌ Missing required fields in attendance record:', rec);
        return res.status(400).json({ 
          message: 'Missing required fields in attendance record',
          missingFields: Object.keys(rec).filter(key => !rec[key])
        });
      }
      
      const requestedDate = new Date(rec.date);
      const requestedDateStart = new Date(requestedDate.getFullYear(), requestedDate.getMonth(), requestedDate.getDate());
      const todayDateOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      // Block future dates (allow only today and previous days)
      if (requestedDateStart > todayDateOnly) {
        return res.status(400).json({ 
          message: `Cannot mark attendance for future dates. Requested: ${requestedDate.toDateString()}, Today: ${today.toDateString()}` 
        });
      }
      
      // Allow current day and previous days (24-hour access)
      console.log(`📅 Date validation - Requested: ${requestedDate.toDateString()}, Today: ${today.toDateString()}`);
      
      // Timetable validation: check if this faculty is scheduled for this class/period
      const dateObj = new Date(rec.date);
      const dayOfWeek = dateObj.toLocaleString('en-US', { weekday: 'long' }).toLowerCase();
      const timetableDoc = await Timetable.findOne({
        department: rec.department,
        year: rec.year,
        semester: rec.semester,
        section: rec.section,
        isActive: true
      });
      if (!timetableDoc) {
        console.log('No timetable found for:', rec.department, rec.year, rec.semester, rec.section);
        return res.status(400).json({ message: `No timetable found for ${rec.department} ${rec.year} ${rec.semester} ${rec.section}` });
      }
      console.log('[Attendance Debug] Using timetable _id:', timetableDoc._id);
      console.log('[Attendance Debug] Day of week:', dayOfWeek);
      console.log('[Attendance Debug] Period requested:', rec.period);
      
      // Check if there are any slots for this day
      const slots = timetableDoc.timetable[dayOfWeek];
      console.log('[Attendance Debug] Available slots for', dayOfWeek + ':', slots ? slots.length : 0);
      if (slots) {
        console.log('[Attendance Debug] Slot details:', slots.map(s => s ? { period: s.period, subject: s.subject } : 'null'));
      }
      console.log('[Attendance Debug] Data from frontend:', {
        period: rec.period,
        department: rec.department,
        year: rec.year,
        semester: rec.semester,
        section: rec.section,
        dayOfWeek
      });
      
      // Allow marking attendance even if no slots for this specific day
      // This allows faculty to mark attendance for any day as long as the timetable exists
      // Faculty can mark attendance for current and previous days at any time (12am to 11:59pm)
      if (!slots || !Array.isArray(slots) || slots.length === 0) {
        console.log('No slots found for day:', dayOfWeek, '- but allowing attendance marking anyway');
        // Don't return error, just log and continue
      } else {
        // If slots exist for this day, check if the period exists
        const slot = slots.find(s => s && (s.period === rec.period || s.period === parseInt(rec.period) || s.period === rec.period.toString()));
        if (!slot) {
          console.log('No scheduled class for period:', rec.period, 'on', dayOfWeek, '- but allowing attendance marking anyway');
          // Don't return error, just log and continue
        } else {
          console.log('✅ Found matching slot for period', rec.period, 'on', dayOfWeek);
        }
      }
      // No checks for subject. Allow marking attendance for any subject, regardless of the slot's subject.
      // Upsert attendance record
      try {
        const attendanceRecord = await Attendance.findOneAndUpdate(
          {
            studentId: rec.studentId,
            subject: rec.subject,
            date: new Date(new Date(rec.date).setHours(0,0,0,0)),
            period: rec.period,
            department: rec.department,
            year: rec.year,
            semester: rec.semester,
            section: rec.section
          },
          rec,
          { upsert: true, new: true, setDefaultsOnInsert: true }
        );
        console.log(`✅ Attendance marked for student ${rec.studentId}, subject ${rec.subject}, period ${rec.period}`);
      } catch (attendanceError) {
        console.error('❌ Error saving attendance record:', attendanceError);
        throw new Error(`Failed to save attendance for student ${rec.studentId}: ${attendanceError.message}`);
      }
    }
    
    // Log successful attendance marking with details
    const studentCount = records.length;
    const department = records[0]?.department;
    const year = records[0]?.year;
    const semester = records[0]?.semester;
    const section = records[0]?.section;
    
    console.log(`🎉 Attendance marked successfully for ${studentCount} students in ${department} ${year}-${semester} ${section}`);
    
    res.json({ 
      message: 'Attendance marked successfully',
      details: {
        studentCount,
        department,
        year,
        semester,
        section,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Error marking attendance', error: error.message });
  }
});

// Get attendance summary for a student (day, month, semester)
router.get('/student-summary/:id', async (req, res) => {
  const { month, year, semester } = req.query; // month: 1-12, year: 2024, semester: 1/2
  const studentId = req.params.id;
  
  // Add authorization check - allow faculty or the student themselves
  if (req.user.role !== 'faculty' && req.user._id.toString() !== studentId) {
    return res.status(403).json({ message: 'Unauthorized access to attendance data' });
  }
  
  if (!studentId || studentId === 'undefined') {
    return res.status(400).json({ message: 'Invalid or missing student ID.' });
  }
  try {
    const match = { studentId };
    if (month && year) {
      match.date = {
        $gte: new Date(`${year}-${month}-01`),
        $lt: new Date(`${year}-${parseInt(month) + 1}-01`)
      };
    }
    if (semester) {
      // For semester, get 4 months (assuming Jan-Apr or Aug-Nov)
      // You can adjust this logic as per your academic calendar
      const semMonths = semester == 1 ? [1,2,3,4] : [8,9,10,11];
      match['$expr'] = { $in: [{ $month: '$date' }, semMonths] };
    }
    const records = await Attendance.find(match);

    // --- Daily summary (with percentage) ---
    const dailySummary = {};
    Object.values(records).forEach(r => {
      const dateStr = r.date.toISOString().slice(0, 10);
      if (!dailySummary[dateStr]) dailySummary[dateStr] = { total: 0, present: 0, absent: 0, periods: [] };
      dailySummary[dateStr].total++;
      if (r.status === 'Present') dailySummary[dateStr].present++;
      if (r.status === 'Absent') dailySummary[dateStr].absent++;
      dailySummary[dateStr].periods.push({ period: r.period, subject: r.subject, status: r.status });
    });
    // Add percentage for each day
    Object.keys(dailySummary).forEach(dateStr => {
      const d = dailySummary[dateStr];
      d.percentage = d.total > 0 ? (d.present / d.total) * 100 : 0;
    });

    // --- Monthly summary (average of daily percentages) ---
    const monthlySummary = {};
    Object.entries(dailySummary).forEach(([dateStr, d]) => {
      const [y, m] = dateStr.split('-');
      const key = `${y}-${m}`;
      if (!monthlySummary[key]) monthlySummary[key] = { days: 0, sumPercent: 0 };
      monthlySummary[key].days++;
      monthlySummary[key].sumPercent += d.percentage;
    });
    Object.keys(monthlySummary).forEach(k => {
      const m = monthlySummary[k];
      m.percentage = m.days > 0 ? (m.sumPercent / m.days) : 0;
    });

    // --- Subject-wise summary (unchanged) ---
    const subjectSummary = {};
    records.forEach(r => {
      if (!subjectSummary[r.subject]) subjectSummary[r.subject] = { total: 0, present: 0, absent: 0 };
      subjectSummary[r.subject].total++;
      if (r.status === 'Present') subjectSummary[r.subject].present++;
      if (r.status === 'Absent') subjectSummary[r.subject].absent++;
    });
    Object.keys(subjectSummary).forEach(sub => {
      const s = subjectSummary[sub];
      s.percentage = s.total > 0 ? (s.present / s.total) * 100 : 0;
    });

    // --- Overall summary (average of daily percentages) ---
    const allDailyPercentages = Object.values(dailySummary).map(d => d.percentage);
    const percentage = allDailyPercentages.length > 0 ? (allDailyPercentages.reduce((a, b) => a + b, 0) / allDailyPercentages.length) : 0;
    const total = allDailyPercentages.length; // number of days
    const present = Object.values(dailySummary).reduce((acc, d) => acc + d.present, 0);

    res.json({
      total,
      present,
      percentage,
      dailySummary,
      subjectSummary,
      monthlySummary,
      records
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching summary', error: error.message });
  }
});

module.exports = router;