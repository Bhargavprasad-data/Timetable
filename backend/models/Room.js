const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema({
    roomNumber: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    department: {
        type: String,
        required: true
    },
    departments: [{
        type: String
    }],

    capacity: {
        type: Number,
        required: true,
        min: 1
    },
    isLab: {
        type: Boolean,
        default: false
    },
    labType: {
        type: String,
        trim: true
    },
    // Room-specific assignments with department, semester, year, and section
    roomAssignments: [{
        year: Number,
        semester: Number,
        sections: [String], // Array of sections like ['A', 'B']
        department: String
    }],
    isActive: {
        type: Boolean,
        default: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Room', roomSchema); 