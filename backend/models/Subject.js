const mongoose = require('mongoose');

const subjectSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    code: {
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
    year: {
        type: Number,
        required: true
    },
    semester: {
        type: Number,
        required: true
    },
    sections: [{
        type: String,
        default: ['A'] // Default to section A
    }],
    periodsPerWeek: {
        type: Number,
        min: 0,
        max: 8,
        required: function() { return !this.isLab; }, // Only required for non-labs
        default: 0
    },
    isPeriod: {
        type: Boolean,
        default: true
    },
    isLab: {
        type: Boolean,
        default: false
    },
    labPeriods: {
        type: Number,
        default: 0
    },
    labs: [{
        type: String
    }],
    labFaculty: [{
        type: String // or ObjectId if you want to reference User
    }],
    description: {
        type: String,
        trim: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Subject', subjectSchema); 