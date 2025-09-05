const express = require('express');
const Department = require('../models/Department');
const Timetable = require('../models/Timetable');
const router = express.Router();

// Public: Get all departments (no auth)
router.get('/departments', async (req, res) => {
  try {
    const departments = await Department.find().sort({ name: 1 });
    res.json(departments);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch departments', error: error.message });
  }
});

// Public: Get timetable count (no auth)
router.get('/timetable-count', async (req, res) => {
  try {
    const count = await Timetable.countDocuments({ isActive: true });
    res.json({ count });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch timetable count', error: error.message });
  }
});

module.exports = router; 