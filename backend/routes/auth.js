const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const Donor = require('../models/Donor');
const NGO = require('../models/NGO');
const { sendEmail } = require('../services/emailService');
const { auth } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

// Validation rules
const registerValidation = [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }),
  body('role').isIn(['donor', 'ngo']),
  body('firstName').trim().isLength({ min: 1 }),
  body('lastName').trim().isLength({ min: 1 })
];

const loginValidation = [
  body('email').isEmail().normalizeEmail(),
  body('password').exists()
];

// @route   POST /api/auth/register
// @desc    Register user
// @access  Public
router.post('/register', upload.fields([
  { name: 'aadhaarCard', maxCount: 1 },
  { name: 'ngoLicense', maxCount: 1 },
  { name: 'ngoAadhaar', maxCount: 1 }
]), registerValidation, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password, role, firstName, lastName, organizationName } = req.body;

    // Check if user exists
    let user = await User.findOne({ email });
    if (user) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Create verification token
    const verificationToken = crypto.randomBytes(32).toString('hex');

    // Create user
    user = new User({
      email,
      password,
      role,
      profile: {
        firstName,
        lastName
      },
      verificationToken
    });

    await user.save();

    // Create role-specific profile
    if (role === 'donor') {
      const donorData = {
        user: user._id,
        donorType: organizationName ? 'corporate' : 'individual',
        organizationName
      };
      
      // Add Aadhaar card if uploaded
      if (req.files && req.files.aadhaarCard && req.files.aadhaarCard[0]) {
        const file = req.files.aadhaarCard[0];
        donorData.documents = {
          aadhaarCard: {
            filename: file.filename,
            path: `/uploads/documents/${file.filename}`,
            uploadedAt: new Date()
          }
        };
      }
      
      const donor = new Donor(donorData);
      await donor.save();
    } else if (role === 'ngo') {
      // Generate a unique registration number
      const registrationNumber = `NGO-${Date.now()}-${Math.random().toString(36).substr(2, 5).toUpperCase()}`;
      
      const ngoData = {
        user: user._id,
        organizationName: organizationName || `${firstName} ${lastName} Foundation`,
        registrationNumber,
        description: `${organizationName || `${firstName} ${lastName} Foundation`} is committed to making a positive impact in the community.`,
        mission: 'To create positive change and help those in need.',
        categories: ['Community Development'], // Default category
        location: {
          city: 'Not specified',
          state: 'Not specified',
          country: 'Not specified'
        },
        verification: {
          status: 'pending' // New NGOs start as pending verification
        },
        financials: {
          totalReceived: 0,
          totalDisbursed: 0,
          transparencyScore: 0
        },
        analytics: {
          impactMetrics: {
            beneficiariesReached: 0,
            projectsCompleted: 0,
            communitiesServed: 0,
            volunteersEngaged: 0
          }
        },
        rating: {
          overall: 0,
          transparency: 0,
          impact: 0,
          efficiency: 0,
          communication: 0,
          totalReviews: 0
        }
      };
      
      // Add NGO License if uploaded
      if (req.files && req.files.ngoLicense && req.files.ngoLicense[0]) {
        const file = req.files.ngoLicense[0];
        ngoData.verification.ngoLicense = {
          filename: file.filename,
          filepath: `/uploads/ngo-documents/${file.filename}`,
          mimetype: file.mimetype,
          size: file.size,
          uploadedAt: new Date()
        };
      }
      
      // Add Aadhaar Card if uploaded
      if (req.files && req.files.ngoAadhaar && req.files.ngoAadhaar[0]) {
        const file = req.files.ngoAadhaar[0];
        ngoData.verification.aadhaarCard = {
          filename: file.filename,
          filepath: `/uploads/ngo-documents/${file.filename}`,
          mimetype: file.mimetype,
          size: file.size,
          uploadedAt: new Date()
        };
      }
      
      const ngo = new NGO(ngoData);
      await ngo.save();
    }

    // Send verification email
    // const verificationUrl = `${process.env.FRONTEND_URL}/verify-email/${verificationToken}`;
    // await sendEmail({
    //   to: email,
    //   subject: 'Verify Your Email - Donor NGO Platform',
    //   html: `
    //     <h2>Welcome to Donor NGO Platform!</h2>
    //     <p>Please click the link below to verify your email address:</p>
    //     <a href="${verificationUrl}" style="background: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Verify Email</a>
    //     <p>If you didn't create this account, please ignore this email.</p>
    //   `
    // });

    // Generate JWT
    const payload = {
      user: {
        id: user._id,
        role: user.role
      }
    };

    jwt.sign(
      payload,
      process.env.JWT_SECRET,
      { expiresIn: '7d' },
      (err, token) => {
        if (err) throw err;
        res.status(201).json({
          token,
          user: {
            id: user._id,
            email: user.email,
            role: user.role,
            isVerified: user.isVerified,
            profile: user.profile
          }
        });
      }
    );
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post('/login', loginValidation, async (req, res) => {
  try {
    console.log('🔐 Login attempt:', req.body.email);
    
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('❌ Validation errors:', errors.array());
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password, rememberMe } = req.body;
    console.log('📧 Looking for user:', email);

    // Check if user exists
    const user = await User.findOne({ email });
    if (!user) {
      console.log('❌ User not found:', email);
      return res.status(400).json({ message: 'Invalid credentials' });
    }
    console.log('✅ User found:', user.email);

    // Check password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Update last active and login history
    user.lastActive = new Date();
    user.loginHistory.push({
      timestamp: new Date(),
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });
    
    // Keep only last 10 login records
    if (user.loginHistory.length > 10) {
      user.loginHistory = user.loginHistory.slice(-10);
    }
    
    await user.save();

    // Generate JWT
    const payload = {
      user: {
        id: user._id,
        role: user.role
      }
    };

    const expiresIn = rememberMe ? '30d' : '7d';

    jwt.sign(
      payload,
      process.env.JWT_SECRET,
      { expiresIn },
      (err, token) => {
        if (err) throw err;
        res.json({
          token,
          user: {
            id: user._id,
            email: user.email,
            role: user.role,
            isVerified: user.isVerified,
            profile: user.profile,
            lastActive: user.lastActive
          }
        });
      }
    );
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/auth/me
// @desc    Get current user
// @access  Private
router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Get role-specific data
    let roleData = null;
    if (user.role === 'donor') {
      roleData = await Donor.findOne({ user: user._id });
    } else if (user.role === 'ngo') {
      roleData = await NGO.findOne({ user: user._id });
    }

    res.json({
      user,
      roleData
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/auth/verify-email
// @desc    Verify email address
// @access  Public
router.post('/verify-email', async (req, res) => {
  try {
    const { token } = req.body;

    const user = await User.findOne({ verificationToken: token });
    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired token' });
    }

    user.isVerified = true;
    user.verificationToken = undefined;
    await user.save();

    res.json({ message: 'Email verified successfully' });
  } catch (error) {
    console.error('Email verification error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/auth/forgot-password
// @desc    Send password reset email
// @access  Public
router.post('/forgot-password', [
  body('email').isEmail().normalizeEmail()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = resetToken;
    user.resetPasswordExpires = Date.now() + 3600000; // 1 hour
    await user.save();

    // Send reset email
    const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;
    await sendEmail({
      to: email,
      subject: 'Password Reset - Donor NGO Platform',
      html: `
        <h2>Password Reset Request</h2>
        <p>You requested a password reset. Click the link below to reset your password:</p>
        <a href="${resetUrl}" style="background: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Reset Password</a>
        <p>This link will expire in 1 hour.</p>
        <p>If you didn't request this, please ignore this email.</p>
      `
    });

    res.json({ message: 'Password reset email sent' });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/auth/reset-password
// @desc    Reset password
// @access  Public
router.post('/reset-password', [
  body('token').exists(),
  body('password').isLength({ min: 6 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { token, password } = req.body;

    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired token' });
    }

    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.json({ message: 'Password reset successfully' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/auth/change-password
// @desc    Change password (authenticated)
// @access  Private
router.post('/change-password', auth, [
  body('currentPassword').exists(),
  body('newPassword').isLength({ min: 6 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Verify current password
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();

    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/auth/logout
// @desc    Logout user (client-side token removal)
// @access  Private
router.post('/logout', auth, async (req, res) => {
  try {
    // Update last active time
    await User.findByIdAndUpdate(req.user.id, { lastActive: new Date() });
    
    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
