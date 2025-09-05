const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    title: {
        type: String,
        enum: ['Dr', 'Mr', 'Mrs', 'Ms', 'Prof'],
        required: function() { return this.role === 'faculty'; }
    },
    name: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true
    },
    password: {
        type: String,
        required: true,
        minlength: 6
    },
    role: {
        type: String,
        enum: ['student', 'faculty', 'admin'],
        required: true
    },
    department: {
        type: String,
        required: function() { return this.role === 'student'; }
    },
    departments: [{
        type: String
    }],
    year: {
        type: Number,
        required: function() { return this.role === 'student'; }
    },
    semester: {
        type: Number,
        required: function() { return this.role === 'student'; }
    },
    section: {
        type: String,
        required: function() { return this.role === 'student'; }
    },
    facultyId: {
        type: String,
        required: function() { return this.role === 'faculty'; }
    },
    subjects: [{
        type: String
    }],
    labs: [{
        type: String
    }],
    // Faculty-specific assignments with year, semester, and section
    facultyAssignments: [{
        subject: String,
        year: Number,
        semester: Number,
        sections: [String], // Array of sections like ['A', 'B']
        department: String
    }],
    createdAt: {
        type: Date,
        default: Date.now
    },
    emailNotification: {
        type: Boolean,
        default: true
    },
    pushNotification: {
        type: Boolean,
        default: false
    },
    pushSubscriptions: [{
        endpoint: String,
        keys: {
            p256dh: String,
            auth: String
        }
    }],
    publications: [{
        title: String,
        journal: String,
        year: String,
        type: String // 'journal' or 'conference'
    }],
    researchAreas: [{
        area: String,
        progress: Number // percent
    }],
    officeHours: {
        type: String,
        default: ''
    },
    resetPasswordToken: {
        type: String
    },
    resetPasswordExpires: {
        type: Date
    }
});

// Hash password before saving
userSchema.pre('save', async function(next) {
    if (!this.isModified('password')) return next();
    
    try {
        const salt = await bcrypt.genSalt(10);
        this.password = await bcrypt.hash(this.password, salt);
        next();
    } catch (error) {
        next(error);
    }
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema); 