const express = require('express');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const { auth } = require('../middleware/auth');
const nodemailer = require('nodemailer');
const webpush = require('web-push');
const crypto = require('crypto');

// Configure Nodemailer with better error handling
let transporter;

function initializeTransporter() {
  try {
    // Check if email credentials are properly configured
    const emailUser = process.env.EMAIL_USER;
    const emailPass = process.env.EMAIL_PASS;
    
    if (!emailUser || !emailPass || emailUser === 'your-email@gmail.com' || emailPass === 'your-gmail-app-password') {
      console.log('📧 Using mock email service (no real email credentials configured)');
      console.log('📧 Forgot password will work with reset URLs logged to console');
      console.log('📧 To enable real email in production:');
      console.log('   1. Set EMAIL_USER environment variable to your Gmail address');
      console.log('   2. Set EMAIL_PASS environment variable to your Gmail app password');
      console.log('   3. Enable 2-factor authentication on your Gmail account');
      console.log('   4. Generate an app password from Google Account settings');
      transporter = {
        sendMail: async (mailOptions) => {
          console.log('📧 Mock email sent:', {
            to: mailOptions.to,
            subject: mailOptions.subject,
            resetUrl: mailOptions.html ? mailOptions.html.match(/href="([^"]+)"/)?.[1] : 'No URL found'
          });
          return { messageId: 'mock-message-id' };
        }
      };
    } else {
      transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: emailUser,
          pass: emailPass
        }
      });
      
      console.log('✅ Real email service configured successfully');
      console.log('📧 Forgot password emails will be sent to users');
    }
  } catch (error) {
    console.error('❌ Email transporter configuration failed:', error);
    console.log('📧 Using mock email service instead');
    transporter = {
      sendMail: async (mailOptions) => {
        console.log('📧 Mock email sent:', {
          to: mailOptions.to,
          subject: mailOptions.subject,
          resetUrl: mailOptions.html ? mailOptions.html.match(/href="([^"]+)"/)?.[1] : 'No URL found'
        });
        return { messageId: 'mock-message-id' };
      }
    };
  }
}

// Initialize transporter
initializeTransporter();

function sendMail(to, subject, text, html) {
  if (!transporter) {
    throw new Error('Email service not configured. Please set EMAIL_USER and EMAIL_PASS environment variables.');
  }
  return transporter.sendMail({
    from: process.env.EMAIL_USER || 'noreply@timetable-app.com',
    to,
    subject,
    text,
    html
  });
}

// Configure VAPID keys (replace with your real keys in production)
webpush.setVapidDetails(
  'mailto:admin@timetable-app.com',
  'BJaxWK5yqNISdDlpprMlruZZnDl8a5NXkJkWWnNMsktHPCAzvNkpW4Xm3l5HSYPmW7TCDGEIFqf3-AWNvS_TcdU',
  '5MotWE7AcxyaQniH-8LbnL7kUR__HmIDU_ZsaMWvuzY'
);

// Utility to send push notifications to a user if opted in
async function sendPushToUser(user, payload) {
  if (!user.pushNotification || !user.pushSubscriptions || user.pushSubscriptions.length === 0) return;
  for (const sub of user.pushSubscriptions) {
    try {
      await webpush.sendNotification(sub, JSON.stringify(payload));
    } catch (err) {
      // Ignore errors for now
    }
  }
}

const router = express.Router();

// Social Login Routes
// Google OAuth
router.post('/google', async (req, res) => {
  try {
    const { token, role } = req.body;
    
    console.log('Google login request:', { token: !!token, role });
    
    if (!token) {
      return res.status(400).json({ message: 'Google token is required' });
    }

    // Default to student if no role provided
    const userRole = role || 'student';
    
    if (!['student', 'faculty', 'admin'].includes(userRole)) {
      return res.status(400).json({ message: 'Valid role is required (student, faculty, or admin)' });
    }

    // In a real implementation, you would verify the Google token here
    // For now, we'll simulate the Google user data
    const googleUser = {
      email: `google_${Date.now()}@example.com`,
      name: 'Google User'
    };

    // Check if user exists
    let user = await User.findOne({ email: googleUser.email });
    
    if (!user) {
      // Create new user with required fields based on role
      const userData = {
        name: googleUser.name,
        email: googleUser.email,
        role: userRole,
        password: crypto.randomBytes(32).toString('hex') // Random password for social login
      };

      // Add role-specific required fields
      if (userRole === 'student') {
        userData.department = 'Computer Science Engineering';
        userData.year = 1;
        userData.semester = 1;
        userData.section = 'A';
        userData.emailNotification = true;
        userData.pushNotification = false;
      } else if (userRole === 'faculty') {
        userData.title = 'Dr';
        userData.departments = ['Computer Science Engineering'];
        userData.facultyId = `FAC${Date.now()}`;
        userData.subjects = [];
        userData.emailNotification = true;
        userData.pushNotification = false;
      } else if (userRole === 'admin') {
        // Admin doesn't have specific required fields
        userData.emailNotification = true;
        userData.pushNotification = false;
      }

      console.log('Creating user with data:', userData);

      try {
        user = new User(userData);
        await user.save();
        console.log('User created successfully:', user._id);
      } catch (saveError) {
        console.error('User save error:', saveError);
        return res.status(400).json({ 
          message: 'Failed to create user',
          error: saveError.message,
          details: saveError.errors
        });
      }
    }

    // Generate JWT token
    const jwtToken = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '24h' }
    );

    res.json({
      message: 'Google login successful',
      token: jwtToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (error) {
    console.error('Google login error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// GitHub OAuth
router.post('/github', async (req, res) => {
  try {
    const { token, role } = req.body;
    
    console.log('GitHub login request:', { token: !!token, role });
    
    if (!token) {
      return res.status(400).json({ message: 'GitHub token is required' });
    }

    // Default to student if no role provided
    const userRole = role || 'student';
    
    if (!['student', 'faculty', 'admin'].includes(userRole)) {
      return res.status(400).json({ message: 'Valid role is required (student, faculty, or admin)' });
    }

    // In a real implementation, you would verify the GitHub token here
    // For now, we'll simulate the GitHub user data
    const githubUser = {
      email: `github_${Date.now()}@example.com`,
      name: 'GitHub User'
    };

    // Check if user exists
    let user = await User.findOne({ email: githubUser.email });
    
    if (!user) {
      // Create new user with required fields based on role
      const userData = {
        name: githubUser.name,
        email: githubUser.email,
        role: userRole,
        password: crypto.randomBytes(32).toString('hex') // Random password for social login
      };

      // Add role-specific required fields
      if (userRole === 'student') {
        userData.department = 'Computer Science Engineering';
        userData.year = 1;
        userData.semester = 1;
        userData.section = 'A';
        userData.emailNotification = true;
        userData.pushNotification = false;
      } else if (userRole === 'faculty') {
        userData.title = 'Dr';
        userData.departments = ['Computer Science Engineering'];
        userData.facultyId = `FAC${Date.now()}`;
        userData.subjects = [];
        userData.emailNotification = true;
        userData.pushNotification = false;
      } else if (userRole === 'admin') {
        // Admin doesn't have specific required fields
        userData.emailNotification = true;
        userData.pushNotification = false;
      }

      console.log('Creating user with data:', userData);

      try {
        user = new User(userData);
        await user.save();
        console.log('User created successfully:', user._id);
      } catch (saveError) {
        console.error('User save error:', saveError);
        return res.status(400).json({ 
          message: 'Failed to create user',
          error: saveError.message,
          details: saveError.errors
        });
      }
    }

    // Generate JWT token
    const jwtToken = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '24h' }
    );

    res.json({
      message: 'GitHub login successful',
      token: jwtToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (error) {
    console.error('GitHub login error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Register user
router.post('/register', [
    body('name').trim().isLength({ min: 2 }).withMessage('Name must be at least 2 characters'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('role').isIn(['student', 'faculty', 'admin']).withMessage('Valid role is required'),
    body('department').optional().trim(),
    body('departments').optional().isArray(),
    body('year').optional().isInt({ min: 1, max: 4 }),
    body('semester').optional().isInt({ min: 1, max: 8 }),
    body('section').optional().trim(),
    body('title').optional().isIn(['Dr', 'Mr', 'Mrs', 'Ms', 'Prof']),
    body('facultyId').optional().trim(),
    body('subjects').optional().isArray(),
    body('emailNotification').optional().isBoolean(),
    body('pushNotification').optional().isBoolean()
], async (req, res) => {
    try {
        console.log('📝 Register endpoint received body:', req.body);
        console.log('📝 Validation errors:', validationResult(req).array());
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            console.log('❌ Validation errors:', errors.array());
            res.status(400).json({ 
                message: 'Validation failed',
                errors: errors.array() 
            });
            return;
        }

        const { 
            name, 
            email, 
            password, 
            role, 
            department, 
            departments, 
            year, 
            semester, 
            section, 
            title, 
            facultyId, 
            subjects,
            emailNotification,
            pushNotification
        } = req.body;

        // Check if user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            res.status(400).json({ message: 'User with this email already exists' });
            return;
        }

        // Validate role-specific fields
        if (role === 'student') {
            if (!department) {
                res.status(400).json({ message: 'Department is required for students' });
                return;
            }
            if (!year || isNaN(year)) {
                res.status(400).json({ message: 'Year is required for students and must be a number' });
                return;
            }
            if (!semester || isNaN(semester)) {
                res.status(400).json({ message: 'Semester is required for students and must be a number' });
                return;
            }
            if (!section) {
                res.status(400).json({ message: 'Section is required for students' });
                return;
            }
        } else if (role === 'faculty') {
            // Accept both department (string) and departments (array) for robustness
            let facultyDepartments = departments;
            if ((!departments || departments.length === 0) && department) {
                facultyDepartments = [department];
            }
            if (!title || !facultyDepartments || facultyDepartments.length === 0 || !facultyId) {
                res.status(400).json({ 
                    message: 'Title, departments, and faculty ID are required for faculty' 
                });
                return;
            }
            // Overwrite departments with the robust value
            req.body.departments = facultyDepartments;
        }

        // Create user object
        const userData = {
            name,
            email,
            password,
            role
        };

        if (role === 'student') {
            // Save department as name (not code)
            userData.department = department;
            userData.year = parseInt(year);
            userData.semester = parseInt(semester);
            userData.section = section;
            userData.emailNotification = emailNotification;
            userData.pushNotification = pushNotification;
        } else if (role === 'faculty') {
            userData.title = title;
            userData.departments = req.body.departments || [];
            userData.facultyId = facultyId;
            userData.subjects = subjects || [];
            userData.emailNotification = emailNotification;
            userData.pushNotification = pushNotification;
        }

        const user = new User(userData);
        await user.save();

        // Generate JWT token
        const token = jwt.sign(
            { userId: user._id, role: user.role },
            process.env.JWT_SECRET || 'your-secret-key',
            { expiresIn: '24h' }
        );

        // Return user data (without password)
        const userResponse = {
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            department: user.department,
            departments: user.departments,
            year: user.year,
            semester: user.semester,
            section: user.section,
            title: user.title,
            facultyId: user.facultyId,
            subjects: user.subjects,
            emailNotification: user.emailNotification,
            pushNotification: user.pushNotification
        };

        res.status(201).json({
            message: 'User registered successfully',
            token,
            user: userResponse
        });

        if (user.emailNotification) {
          const html = `
            <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #f9fafb; border-radius: 8px;">
              <h2 style="color: #2563eb;">Welcome to Timetable App!</h2>
              <p>Hello <b>${name}</b>,</p>
              <p>Thank you for registering at the Engineering College Timetable Management System.</p>
              <p>You can now log in and access your dashboard as a <b>${role.charAt(0).toUpperCase() + role.slice(1)}</b>.</p>
              <p style="color: #888; font-size: 0.95em; margin-top: 24px;">If you did not register, you can ignore this email.</p>
              <p style="color: #888; font-size: 0.95em;">Best regards,<br/>Timetable App Team</p>
            </div>
          `;
          await sendMail(
            email,
            'Welcome to Timetable App',
            `Hello ${name},\n\nThank you for registering at the Engineering College Timetable Management System!\n\nBest regards,\nTimetable App Team`,
            html
          );
        }
        await sendPushToUser(user, {
          title: 'Welcome to Timetable App',
          body: `Hello ${name}, thank you for registering!`
        });

    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Login user
router.post('/login', [
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
    body('role').optional().isIn(['student', 'faculty', 'admin']).withMessage('Valid role is required')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            res.status(400).json({ errors: errors.array() });
            return;
        }

        const { email, password, role } = req.body;

        // Find user
        const user = await User.findOne({ email });
        if (!user) {
            res.status(400).json({ message: 'Invalid credentials' });
            return;
        }

        // Check if role matches (if role is provided)
        let roleWarning = null;
        if (role && user.role !== role) {
            roleWarning = `You are registered as ${user.role}. Logging you in as ${user.role}.`;
        }

        // Check password
        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            res.status(400).json({ message: 'Invalid credentials' });
            return;
        }

        // Generate JWT token
        const token = jwt.sign(
            { userId: user._id, role: user.role },
            process.env.JWT_SECRET || 'your-secret-key',
            { expiresIn: '24h' }
        );

        // Send notifications before sending response
        if (user.emailNotification) {
          try {
            await sendMail(email, 'Login Notification', `Hello ${user.name},\n\nYou have just logged in to the Engineering College Timetable Management System. If this wasn't you, please contact support.\n\nBest regards,\nTimetable App Team`);
          } catch (mailErr) {
            console.error('Email notification error:', mailErr);
          }
        }
        try {
          await sendPushToUser(user, {
            title: 'Login Notification',
            body: `Hello ${user.name}, you have just logged in.`
          });
        } catch (pushErr) {
          console.error('Push notification error:', pushErr);
        }

        res.json({
            message: 'Login successful',
            token,
            user: {
                id: user._id,
                title: user.title,
                name: user.name,
                email: user.email,
                role: user.role,
                department: user.department,
                section: user.section,
                facultyId: user.facultyId,
                subjects: user.subjects
            },
            warning: roleWarning
        });
        return;

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Get current user
router.get('/me', auth, async (req, res) => {
    try {
        res.json({
            message: 'User profile retrieved successfully',
            user: {
                id: req.user._id,
                title: req.user.title,
                name: req.user.name,
                email: req.user.email,
                role: req.user.role,
                department: req.user.department,
                section: req.user.section,
                facultyId: req.user.facultyId,
                subjects: req.user.subjects,
                year: req.user.year,
                semester: req.user.semester,
                emailNotification: req.user.emailNotification,
                pushNotification: req.user.pushNotification,
                publications: req.user.publications,
                researchAreas: req.user.researchAreas,
                officeHours: req.user.officeHours
            }
        });
    } catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Delete own account
router.delete('/me', auth, async (req, res) => {
  try {
    await User.findByIdAndDelete(req.user._id);
    res.json({ message: 'Account deleted successfully' });
  } catch (error) {
    console.error('Delete account error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update user profile
router.put('/profile', auth, (req, res, next) => {
  // Remove empty string fields
  Object.keys(req.body).forEach(key => {
    if (req.body[key] === "") {
      delete req.body[key];
    }
  });
  next();
}, [
    body('name').optional().trim().isLength({ min: 2 }).withMessage('Name must be at least 2 characters'),
    body('email').optional().isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('title').optional().isIn(['Dr', 'Mr', 'Mrs', 'Ms', 'Prof']).withMessage('Valid title is required for faculty'),
    body('department').optional().trim(),
    body('year').optional().isInt({ min: 1, max: 4 }),
    body('semester').optional().isInt({ min: 1, max: 8 }),
    body('section').optional().trim(),
    body('emailNotification').optional().isBoolean(),
    body('pushNotification').optional().isBoolean(),
    body('publications').optional().isArray(),
    body('researchAreas').optional().isArray(),
    body('officeHours').optional().trim()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            res.status(400).json({ errors: errors.array() });
            return;
        }

        const { name, email, title, department, year, semester, section, emailNotification, pushNotification, publications, researchAreas, officeHours } = req.body;
        const updateData = {};

        if (name) updateData.name = name;
        if (email) {
            // Check if email is already taken by another user
            const existingUser = await User.findOne({ email, _id: { $ne: req.user._id } });
            if (existingUser) {
                res.status(400).json({ message: 'Email is already in use' });
                return;
            }
            updateData.email = email;
        }
        if (title && req.user.role === 'faculty') updateData.title = title;
        if (department) updateData.department = department;
        if (typeof emailNotification === 'boolean' || emailNotification === true || emailNotification === false) updateData.emailNotification = emailNotification;
        if (typeof pushNotification === 'boolean' || pushNotification === true || pushNotification === false) updateData.pushNotification = pushNotification;
        if (req.user.role === 'faculty') {
          if (Array.isArray(publications)) updateData.publications = publications;
          if (Array.isArray(researchAreas)) updateData.researchAreas = researchAreas;
          if (typeof officeHours === 'string') updateData.officeHours = officeHours;
        }
        if (req.user.role === 'student') {
            if (year) updateData.year = year;
            if (semester) updateData.semester = semester;
            if (section) updateData.section = section;
        }

        const user = await User.findByIdAndUpdate(
            req.user._id,
            updateData,
            { new: true, runValidators: true }
        ).select('-password');

        res.json({
            message: 'User profile updated successfully',
            user: {
                id: user._id,
                title: user.title,
                name: user.name,
                email: user.email,
                role: user.role,
                department: user.department,
                section: user.section,
                facultyId: user.facultyId,
                subjects: user.subjects,
                year: user.year,
                semester: user.semester,
                emailNotification: user.emailNotification,
                pushNotification: user.pushNotification,
                publications: user.publications,
                researchAreas: user.researchAreas,
                officeHours: user.officeHours
            }
        });
    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Change password
router.put('/password', auth, [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            res.status(400).json({ errors: errors.array() });
            return;
        }

        const { currentPassword, newPassword } = req.body;

        // Verify current password
        const isMatch = await req.user.comparePassword(currentPassword);
        if (!isMatch) {
            res.status(400).json({ message: 'Current password is incorrect' });
            return;
        }

        // Update password
        req.user.password = newPassword;
        await req.user.save();

        res.json({ message: 'Password updated successfully' });
    } catch (error) {
        console.error('Change password error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Add push subscription endpoint
router.post('/push-subscription', auth, async (req, res) => {
  try {
    const { subscription } = req.body;
    if (!subscription || !subscription.endpoint) {
      res.status(400).json({ message: 'Invalid subscription object' });
      return;
    }
    // Prevent duplicates
    const user = await User.findById(req.user._id);
    const exists = user.pushSubscriptions.some(sub => sub.endpoint === subscription.endpoint);
    if (!exists) {
      user.pushSubscriptions.push(subscription);
      await user.save();
    }
    res.json({ message: 'Push subscription saved' });
  } catch (error) {
    console.error('Push subscription error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Admin endpoint to send a test push notification to all subscriptions of a user
router.post('/send-test-push', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
    const { userId, title, body } = req.body;
    const user = await User.findById(userId);
    if (!user || !user.pushSubscriptions || user.pushSubscriptions.length === 0) {
      res.status(404).json({ message: 'No push subscriptions found for user' });
      return;
    }
    const payload = JSON.stringify({
      title: title || 'Timetable App',
      body: body || 'This is a test push notification.'
    });
    let success = 0, fail = 0;
    for (const sub of user.pushSubscriptions) {
      try {
        await webpush.sendNotification(sub, payload);
        success++;
      } catch (err) {
        fail++;
      }
    }
    res.json({ message: `Push sent. Success: ${success}, Fail: ${fail}` });
  } catch (error) {
    console.error('Send push error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Forgot Password
router.post('/forgot-password', async (req, res) => {
  const { email } = req.body;
  try {
    console.log('🔍 Forgot password request for email:', email);
    
    const user = await User.findOne({ email });
    if (!user) {
      console.log('❌ No user found with email:', email);
      res.status(400).json({ message: 'No user found with that email' });
      return;
    }
    
    console.log('✅ User found:', user.name);
    
    // Generate token
    const token = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = token;
    user.resetPasswordExpires = Date.now() + 1000 * 60 * 60; // 1 hour
    await user.save();
    
    console.log('✅ Reset token generated and saved');
    
    // Send email (with error handling)
    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password?token=${token}`;
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #f9fafb; border-radius: 8px;">
        <h2 style="color: #2563eb;">Password Reset Request</h2>
        <p>Hello <b>${user.name}</b>,</p>
        <p>You requested a password reset. Click the button below to reset your password:</p>
        <a href="${resetUrl}" style="display: inline-block; padding: 12px 24px; background: #2563eb; color: #fff; border-radius: 6px; text-decoration: none; font-weight: bold; margin: 16px 0;">Reset Password</a>
        <p>If the button doesn't work, copy and paste this link into your browser:</p>
        <div style="word-break: break-all; background: #fff; padding: 8px; border-radius: 4px; border: 1px solid #eee;">${resetUrl}</div>
        <p style="color: #888; font-size: 0.95em; margin-top: 24px;">If you did not request this, you can ignore this email.</p>
        <p style="color: #888; font-size: 0.95em;">Best regards,<br/>Timetable App Team</p>
      </div>
    `;
    
    try {
      await sendMail(
        user.email,
        'Password Reset Request',
        `Hello ${user.name},\n\nYou requested a password reset. Visit the link below to reset your password:\n${resetUrl}\n\nIf you did not request this, ignore this email.\n\nBest regards,\nTimetable App Team`,
        html
      );
      console.log('✅ Password reset email sent successfully');
      res.json({ message: 'Password reset email sent successfully' });
    } catch (emailError) {
      console.error('❌ Email sending failed:', emailError);
      res.status(500).json({ 
        message: 'Failed to send email. Please check your email configuration.',
        error: emailError.message,
        resetUrl: resetUrl // Still provide the reset URL for manual use
      });
    }
  } catch (error) {
    console.error('❌ Forgot password error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Reset Password
router.post('/reset-password', async (req, res) => {
  const { token, newPassword } = req.body;
  try {
    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: Date.now() }
    });
    if (!user) {
      res.status(400).json({ message: 'Invalid or expired token' });
      return;
    }
    user.password = newPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();
    res.json({ message: 'Password has been reset successfully' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router; 