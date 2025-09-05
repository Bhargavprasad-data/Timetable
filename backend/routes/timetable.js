const express = require('express');
const Timetable = require('../models/Timetable');
const Room = require('../models/Room');
const mongoose = require('mongoose');

const router = express.Router();

// List all rooms (for timetable slot editing)
router.get('/rooms', async (req, res) => {
  try {
    const rooms = await Room.find({ isActive: true }).sort({ roomNumber: 1 });
    res.json(rooms);
  } catch (error) {
    console.error('Get rooms error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all timetables
router.get('/', async (req, res) => {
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

// Get timetable by ID
router.get('/:id', async (req, res) => {
    try {
        console.log('🔍 Fetching timetable by ID:', req.params.id);
        const timetable = await Timetable.findById(req.params.id)
            .populate('generatedBy', 'name');
        console.log('🔍 Timetable found:', timetable);
        if (!timetable) {
            return res.status(404).json({ message: 'Timetable not found' });
        }
        res.json(timetable);
    } catch (error) {
        console.error('Get timetable error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Duplicate route for /admin/timetables/:id for compatibility
router.get('/admin/timetables/:id', async (req, res) => {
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

// Alias route for /timetables/:id for compatibility
router.get('/timetables/:id', async (req, res) => {
    try {
        console.log('🔄 Alias: Fetching timetable by ID:', req.params.id);
        const timetable = await Timetable.findById(req.params.id)
            .populate('generatedBy', 'name');
        console.log('🔄 Alias: Timetable found:', timetable);
        if (!timetable) {
            return res.status(404).json({ message: 'Timetable not found' });
        }
        res.json(timetable);
    } catch (error) {
        console.error('Get timetable error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// PATCH endpoint to update a specific slot in a timetable
router.patch('/update-slot', async (req, res) => {
    const { timetableId, day, period, subject, faculty, facultyId, room } = req.body;
    try {
        // Validate required fields
        if (!timetableId || !day || !period || !subject || !faculty) {
            return res.status(400).json({ message: 'Missing required fields.' });
        }

        // Defensive check for valid ObjectId
        if (!mongoose.Types.ObjectId.isValid(timetableId)) {
            return res.status(400).json({ message: 'Invalid timetableId.' });
        }

        // Validate day
        const validDays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
        if (!validDays.includes(day)) {
            return res.status(400).json({ message: 'Invalid day.' });
        }

        // Validate period
        if (typeof period !== 'number' || period < 1 || period > 7) {
            return res.status(400).json({ message: 'Invalid period.' });
        }

        const timetableDoc = await Timetable.findById(timetableId);
        if (!timetableDoc) return res.status(404).json({ message: 'Timetable not found' });

        // Check slot exists, and if not, expand the array to length 7 with nulls
        if (!timetableDoc.timetable[day] || !Array.isArray(timetableDoc.timetable[day])) {
            timetableDoc.timetable[day] = Array(7).fill(null);
        }
        while (timetableDoc.timetable[day].length < 7) {
            timetableDoc.timetable[day].push(null);
        }

        // Now safe to update the slot
        const slotIndex = period - 1;
        if (slotIndex < 0 || slotIndex > 6) {
            return res.status(400).json({ message: 'Invalid period.' });
        }
        if (!timetableDoc.timetable[day][slotIndex]) {
            timetableDoc.timetable[day][slotIndex] = {};
        }
        const slot = timetableDoc.timetable[day][slotIndex];
        slot.subject = subject;
        slot.faculty = faculty;
        if (facultyId !== undefined) slot.facultyId = facultyId;
        if (room !== undefined) slot.room = room;

        await timetableDoc.save();
        res.json({ message: 'Slot updated', timetable: timetableDoc.timetable });
    } catch (err) {
        console.error('Error updating slot:', err, 'Request body:', req.body);
        res.status(500).json({ message: 'Error updating slot', error: err.message });
    }
});

module.exports = router; 