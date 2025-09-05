const mongoose = require('mongoose');

// Period schema for section timetable
const periodSchema = new mongoose.Schema({
  period: Number,
  subject: String,
  faculty: String,
  facultyId: String,
  facultyEmail: String,
  room: String,
  time: String,
  year: Number,
  semester: Number,
  isLab: {
    type: Boolean,
    default: false
  },
  isLunch: {
    type: Boolean,
    default: false
  }
}, { _id: false });

// Period schema for faculty timetable
const facultyPeriodSchema = new mongoose.Schema({
  period: Number,
  subject: String,
  section: String,
  department: String,
  year: Number,
  semester: Number,
  room: String,
  time: String,
  isLab: {
    type: Boolean,
    default: false
  },
  isFree: {
    type: Boolean,
    default: false
  },
  isLunch: {
    type: Boolean,
    default: false
  }
}, { _id: false });

// Main timetable schema
const timetableSchema = new mongoose.Schema({
  department: {
    type: String,
    required: true
  },
  year: {
    type: Number,
    required: true
  },
  semester: {
    type: Number,
    required: true
  },
  section: {
    type: String,
    required: true
  },
  numberOfPeriodsPerDay: {
    type: Number,
    required: true
  },
  numberOfWorkingDays: {
    type: Number,
    required: true
  },
  // Dynamic timetable using a map of day => [periods]
  timetable: {
    type: Map,
    of: [periodSchema],
    required: true
  },
  facultyTimetables: [{
    facultyId: String,
    facultyName: String,
    timetable: {
      type: Map,
      of: [facultyPeriodSchema],
      required: true
    }
  }],
  generatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  generatedAt: {
    type: Date,
    default: Date.now
  },
  isActive: {
    type: Boolean,
    default: true
  }
});

// Unique constraint to prevent duplicate timetables per section
timetableSchema.index({ department: 1, year: 1, semester: 1, section: 1 }, { unique: true });

module.exports = mongoose.model('Timetable', timetableSchema);