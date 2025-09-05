const express = require('express');
const path = require('path');
const fs = require('fs');
const { auth, authorize } = require('../middleware/auth');
const Timetable = require('../models/Timetable');
const File = require('../models/File');

const router = express.Router();

router.use(auth);
router.use(authorize('student'));

// Get logged-in student's timetable
router.get('/my-timetable', async (req, res) => {
  try {
    const { department, year, semester, section } = req.user;

    console.log('🔍 Student timetable request:', {
      department,
      year,
      semester,
      section,
      userId: req.user._id,
      userName: req.user.name
    });

    const query = {
      department,
      year: Number(year),
      semester: Number(semester),
      section,
      isActive: true
    };

    console.log('🔍 Query:', query);

    const timetables = await Timetable.find(query);

    console.log('✅ Found timetables:', timetables.length);
    timetables.forEach((tt, index) => {
      console.log(`  Timetable ${index + 1}:`, {
        id: tt._id,
        department: tt.department,
        year: tt.year,
        semester: tt.semester,
        section: tt.section,
        hasTimetable: !!tt.timetable
      });
    });

    if (!timetables || timetables.length === 0) {
      return res.status(404).json({ message: 'No timetable found for your class.' });
    }

    res.json(timetables);
  } catch (error) {
    console.error('❌ Student timetable error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// View all active timetables
router.get('/timetables', async (req, res) => {
  try {
    const timetables = await Timetable.find({ isActive: true })
      .populate('generatedBy', 'name')
      .sort({ department: 1, year: 1, semester: 1, section: 1 });

    res.json(timetables);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// View specific timetable
router.get('/timetables/:id', async (req, res) => {
  try {
    const timetable = await Timetable.findById(req.params.id).populate('generatedBy', 'name');

    if (!timetable) {
      return res.status(404).json({ message: 'Timetable not found' });
    }

    res.json(timetable);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all uploaded files for student
router.get('/uploaded-files', async (req, res) => {
  try {
    const { department, year, semester, section } = req.user;

    const query = {
      department,
      year: Number(year),
      semester: Number(semester),
      section
    };

    const files = await File.find(query).sort({ uploadedAt: -1 });

    const baseUrl = req.protocol + '://' + req.get('host');

    const filesWithUrl = files.map(f => ({
      _id: f._id,
      name: f.name,
      url: `${baseUrl}/api/student/download-file/${path.basename(f.url)}`,
      uploadedAt: f.uploadedAt,
      uploaderName: f.uploaderName,
      uploaderTitle: f.uploaderTitle
    }));

    res.json({ files: filesWithUrl });
  } catch (err) {
    res.status(500).json({ message: 'Error fetching files', error: err.message });
  }
});

// ✅ Download a file securely
router.get('/download-file/:filename', async (req, res) => {
  try {
    const { filename } = req.params;
    const { department, year, semester, section } = req.user;

    // Decode URL-encoded filename
    const decodedFilename = decodeURIComponent(filename);

    // Check if file exists in DB with matching class
    const fileDoc = await File.findOne({
      url: { $regex: decodedFilename },
      department,
      year: Number(year),
      semester: Number(semester),
      section
    });

    if (!fileDoc) {
      return res.status(404).json({
        message: 'File not found or access denied. This file may not belong to your class.'
      });
    }

    const filePath = path.join(__dirname, '../../uploads', decodedFilename);

    // Check if file exists physically
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: 'File not found on server.' });
    }

    res.download(filePath, fileDoc.name); // This sets appropriate headers
  } catch (err) {
    console.error('Download error:', err);
    res.status(500).json({ message: 'Error downloading file', error: err.message });
  }
});

module.exports = router;
