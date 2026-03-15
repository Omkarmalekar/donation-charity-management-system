const express = require('express');
const { body, validationResult } = require('express-validator');
const { auth, authorize } = require('../middleware/auth');
const User = require('../models/User');
const Donor = require('../models/Donor');
const NGO = require('../models/NGO');
const Donation = require('../models/Donation');
const MaterialDonation = require('../models/MaterialDonation');
const { sendEmail } = require('../services/emailService');

const router = express.Router();

// @route   GET /api/admin/dashboard
// @desc    Get admin dashboard statistics
// @access  Private (Admin only)
router.get('/dashboard', auth, authorize('admin'), async (req, res) => {
  try {
    console.log(`\n📊 GET /api/admin/dashboard - Admin: ${req.user.id}`);

    // Get basic counts
    const totalUsers = await User.countDocuments();
    const totalNGOs = await NGO.countDocuments();
    const totalDonors = await Donor.countDocuments();

    // Get donation statistics (simplified for now)
    const totalDonationCount = await Donation.countDocuments();
    const totalDonations = 0; // Will be calculated later

    // Get pending verifications
    const pendingVerifications = await NGO.countDocuments({
      'verification.status': 'pending'
    });

    // Get recent users (last 10)
    const recentUsers = await User.find()
      .select('email role createdAt')
      .sort({ createdAt: -1 })
      .limit(10);

    // Get NGO verification status
    const ngoVerifications = await NGO.find()
      .populate('user', 'email')
      .select('organizationName verification user')
      .sort({ createdAt: -1 })
      .limit(10);

    const stats = {
      totalUsers,
      totalNGOs,
      totalDonors,
      totalDonations,
      totalDonationCount,
      pendingVerifications
    };

    console.log('✅ Admin dashboard stats:', stats);

    res.json({
      stats,
      recentUsers,
      ngoVerifications
    });
  } catch (error) {
    console.error('Admin dashboard error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/admin/users
// @desc    Get all users for admin management
// @access  Private (Admin only)
router.get('/users', auth, authorize('admin'), async (req, res) => {
  try {
    console.log(`\n👥 GET /api/admin/users - Admin: ${req.user.id}`);

    const { role, status, page = 1, limit = 50 } = req.query;

    // Build query
    const query = {};
    if (role && role !== 'all') {
      query.role = role;
    }
    if (status === 'blocked') {
      query.isBlocked = true;
    } else if (status === 'active') {
      query.isBlocked = { $ne: true };
    }

    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await User.countDocuments(query);

    console.log(`✅ Found ${users.length} users`);

    res.json({
      users,
      pagination: {
        page: parseInt(page),
        pages: Math.ceil(total / limit),
        total
      }
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/admin/donors/:donorId
// @desc    Get single donor details including documents
// @access  Private (Admin only)
router.get('/donors/:donorId', auth, authorize('admin'), async (req, res) => {
  try {
    console.log(`\n👤 GET /api/admin/donors/${req.params.donorId} - Admin: ${req.user.id}`);

    const donor = await Donor.findById(req.params.donorId)
      .populate('user', 'email profile createdAt isVerified');

    if (!donor) {
      return res.status(404).json({ message: 'Donor not found' });
    }

    console.log(`✅ Found donor: ${donor.user.email}`);
    res.json({ donor });
  } catch (error) {
    console.error('Get donor error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/admin/ngos/:ngoId
// @desc    Get single NGO details including verification documents
// @access  Private (Admin only)
router.get('/ngos/:ngoId', auth, authorize('admin'), async (req, res) => {
  try {
    console.log(`\n🏢 GET /api/admin/ngos/${req.params.ngoId} - Admin: ${req.user.id}`);

    const ngo = await NGO.findById(req.params.ngoId)
      .populate('user', 'email profile createdAt isVerified');

    if (!ngo) {
      return res.status(404).json({ message: 'NGO not found' });
    }

    console.log(`✅ Found NGO: ${ngo.organizationName}`);
    console.log(`📄 License: ${ngo.verification?.ngoLicense?.filename || 'Not uploaded'}`);
    console.log(`📄 Aadhaar: ${ngo.verification?.aadhaarCard?.filename || 'Not uploaded'}`);

    res.json({ ngo });
  } catch (error) {
    console.error('Get NGO error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/admin/ngos
// @desc    Get all NGOs for admin management
// @access  Private (Admin only)
router.get('/ngos', auth, authorize('admin'), async (req, res) => {
  try {
    console.log(`\n🏢 GET /api/admin/ngos - Admin: ${req.user.id}`);

    const { status, page = 1, limit = 50 } = req.query;

    // Build query
    const query = {};
    if (status && status !== 'all') {
      if (status === 'blocked') {
        // We'll filter blocked NGOs by checking user.isBlocked after population
      } else {
        query['verification.status'] = status;
      }
    }

    const ngos = await NGO.find(query)
      .populate('user', 'email isBlocked createdAt')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    // Filter blocked NGOs if needed
    let filteredNgos = ngos;
    if (status === 'blocked') {
      filteredNgos = ngos.filter(ngo => ngo.user?.isBlocked);
    }

    const total = await NGO.countDocuments(query);

    console.log(`✅ Found ${filteredNgos.length} NGOs`);

    res.json({
      ngos: filteredNgos,
      pagination: {
        page: parseInt(page),
        pages: Math.ceil(total / limit),
        total
      }
    });
  } catch (error) {
    console.error('Get NGOs error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/admin/users/:userId/block
// @desc    Block a user
// @access  Private (Admin only)
router.put('/users/:userId/block', auth, authorize('admin'), async (req, res) => {
  try {
    console.log(`\n🚫 PUT /api/admin/users/${req.params.userId}/block - Admin: ${req.user.id}`);

    const user = await User.findById(req.params.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.isBlocked = true;
    user.blockedAt = new Date();
    user.blockedBy = req.user.id;
    await user.save();

    console.log(`✅ User ${user.email} blocked successfully`);
    res.json({ message: 'User blocked successfully' });
  } catch (error) {
    console.error('Block user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/admin/users/:userId/unblock
// @desc    Unblock a user
// @access  Private (Admin only)
router.put('/users/:userId/unblock', auth, authorize('admin'), async (req, res) => {
  try {
    console.log(`\n✅ PUT /api/admin/users/${req.params.userId}/unblock - Admin: ${req.user.id}`);

    const user = await User.findById(req.params.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.isBlocked = false;
    user.blockedAt = undefined;
    user.blockedBy = undefined;
    await user.save();

    console.log(`✅ User ${user.email} unblocked successfully`);
    res.json({ message: 'User unblocked successfully' });
  } catch (error) {
    console.error('Unblock user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/admin/users/:userId/verify
// @desc    Verify a user's email
// @access  Private (Admin only)
router.put('/users/:userId/verify', auth, authorize('admin'), async (req, res) => {
  try {
    console.log(`\n✅ PUT /api/admin/users/${req.params.userId}/verify - Admin: ${req.user.id}`);

    const user = await User.findById(req.params.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.isVerified = true;
    user.verificationToken = undefined; // Clear verification token
    await user.save();

    console.log(`✅ User ${user.email} verified successfully`);
    res.json({ message: 'User verified successfully' });
  } catch (error) {
    console.error('Verify user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/admin/users/:userId/unverify
// @desc    Unverify a user's email
// @access  Private (Admin only)
router.put('/users/:userId/unverify', auth, authorize('admin'), async (req, res) => {
  try {
    console.log(`\n❌ PUT /api/admin/users/${req.params.userId}/unverify - Admin: ${req.user.id}`);

    const user = await User.findById(req.params.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.isVerified = false;
    await user.save();

    console.log(`❌ User ${user.email} unverified successfully`);
    res.json({ message: 'User unverified successfully' });
  } catch (error) {
    console.error('Unverify user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/admin/users/:userId
// @desc    Delete a user
// @access  Private (Admin only)
router.delete('/users/:userId', auth, authorize('admin'), async (req, res) => {
  try {
    console.log(`\n🗑️ DELETE /api/admin/users/${req.params.userId} - Admin: ${req.user.id}`);

    const user = await User.findById(req.params.userId);
    if (!user) {
      console.log('❌ User not found');
      return res.status(404).json({ message: 'User not found' });
    }

    console.log(`🔍 User to delete: ${user.email} (${user.role})`);

    // Don't allow deleting other admins
    if (user.role === 'admin') {
      console.log('❌ Cannot delete admin user');
      return res.status(403).json({ message: 'Cannot delete admin users' });
    }

    // Delete associated data based on role
    if (user.role === 'donor') {
      console.log('🗑️ Deleting donor profile and related data...');
      const donor = await Donor.findOne({ user: user._id });
      if (donor) {
        // Delete donor's donations
        await Donation.deleteMany({ donor: donor._id });
        await MaterialDonation.deleteMany({ donor: donor._id });
        console.log('✅ Deleted donor donations');

        // Delete donor profile
        await Donor.findByIdAndDelete(donor._id);
        console.log('✅ Deleted donor profile');
      }
    } else if (user.role === 'ngo') {
      console.log('🗑️ Deleting NGO profile and related data...');
      const ngo = await NGO.findOne({ user: user._id });
      if (ngo) {
        // Delete NGO's donations received
        await Donation.deleteMany({ ngo: ngo._id });
        await MaterialDonation.deleteMany({ ngo: ngo._id });
        console.log('✅ Deleted NGO donations');

        // Delete NGO profile
        await NGO.findByIdAndDelete(ngo._id);
        console.log('✅ Deleted NGO profile');
      }
    }

    // Finally delete the user
    await User.findByIdAndDelete(req.params.userId);

    console.log(`✅ User ${user.email} deleted successfully`);
    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Delete user error:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/admin/ngos/:ngoId/verify
// @desc    Verify an NGO
// @access  Private (Admin only)
router.put('/ngos/:ngoId/verify', auth, authorize('admin'), [
  body('note').optional().isLength({ max: 500 }).withMessage('Note must be less than 500 characters')
], async (req, res) => {
  try {
    console.log(`\n✅ PUT /api/admin/ngos/${req.params.ngoId}/verify - Admin: ${req.user.id}`);
    console.log('📝 Request body:', req.body);

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('❌ Validation errors:', errors.array());
      return res.status(400).json({ errors: errors.array() });
    }

    const ngo = await NGO.findById(req.params.ngoId);
    if (!ngo) {
      console.log('❌ NGO not found:', req.params.ngoId);
      return res.status(404).json({ message: 'NGO not found' });
    }

    console.log(`🔍 Before verification - Status: ${ngo.verification.status}`);

    ngo.verification = {
      status: 'verified',
      verifiedAt: new Date(),
      verifiedBy: req.user.id,
      note: req.body.note || 'Verified by admin'
    };

    await ngo.save();
    console.log(`🔍 After save - Status: ${ngo.verification.status}`);

    // Double check by fetching again
    const updatedNgo = await NGO.findById(req.params.ngoId);
    console.log(`🔍 Double check - Status: ${updatedNgo.verification.status}`);

    console.log(`✅ NGO ${ngo.organizationName} verified successfully`);
    res.json({
      message: 'NGO verified successfully',
      ngo: {
        id: ngo._id,
        organizationName: ngo.organizationName,
        verificationStatus: updatedNgo.verification.status
      }
    });
  } catch (error) {
    console.error('Verify NGO error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/admin/ngos/:ngoId/reject
// @desc    Reject an NGO verification
// @access  Private (Admin only)
router.put('/ngos/:ngoId/reject', auth, authorize('admin'), [
  body('note').optional().isLength({ max: 500 }).withMessage('Note must be less than 500 characters')
], async (req, res) => {
  try {
    console.log(`\n❌ PUT /api/admin/ngos/${req.params.ngoId}/reject - Admin: ${req.user.id}`);

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const ngo = await NGO.findById(req.params.ngoId);
    if (!ngo) {
      return res.status(404).json({ message: 'NGO not found' });
    }

    ngo.verification = {
      status: 'rejected',
      rejectedAt: new Date(),
      rejectedBy: req.user.id,
      note: req.body.note || 'Rejected by admin'
    };

    await ngo.save();

    console.log(`❌ NGO ${ngo.organizationName} rejected`);
    res.json({ message: 'NGO verification rejected' });
  } catch (error) {
    console.error('Reject NGO error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/admin/ngos/:ngoId/block
// @desc    Block an NGO (blocks the associated user)
// @access  Private (Admin only)
router.put('/ngos/:ngoId/block', auth, authorize('admin'), async (req, res) => {
  try {
    console.log(`\n🚫 PUT /api/admin/ngos/${req.params.ngoId}/block - Admin: ${req.user.id}`);

    const ngo = await NGO.findById(req.params.ngoId).populate('user');
    if (!ngo) {
      return res.status(404).json({ message: 'NGO not found' });
    }

    const user = ngo.user;
    user.isBlocked = true;
    user.blockedAt = new Date();
    user.blockedBy = req.user.id;
    await user.save();

    console.log(`✅ NGO ${ngo.organizationName} blocked successfully`);
    res.json({ message: 'NGO blocked successfully' });
  } catch (error) {
    console.error('Block NGO error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/admin/ngos/:ngoId/unblock
// @desc    Unblock an NGO (unblocks the associated user)
// @access  Private (Admin only)
router.put('/ngos/:ngoId/unblock', auth, authorize('admin'), async (req, res) => {
  try {
    console.log(`\n✅ PUT /api/admin/ngos/${req.params.ngoId}/unblock - Admin: ${req.user.id}`);

    const ngo = await NGO.findById(req.params.ngoId).populate('user');
    if (!ngo) {
      return res.status(404).json({ message: 'NGO not found' });
    }

    const user = ngo.user;
    user.isBlocked = false;
    user.blockedAt = undefined;
    user.blockedBy = undefined;
    await user.save();

    console.log(`✅ NGO ${ngo.organizationName} unblocked successfully`);
    res.json({ message: 'NGO unblocked successfully' });
  } catch (error) {
    console.error('Unblock NGO error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/admin/ngos/:ngoId
// @desc    Delete an NGO
// @access  Private (Admin only)
router.delete('/ngos/:ngoId', auth, authorize('admin'), async (req, res) => {
  try {
    console.log(`\n🗑️ DELETE /api/admin/ngos/${req.params.ngoId} - Admin: ${req.user.id}`);

    const ngo = await NGO.findById(req.params.ngoId).populate('user');
    if (!ngo) {
      return res.status(404).json({ message: 'NGO not found' });
    }

    // Delete associated user
    if (ngo.user) {
      await User.findByIdAndDelete(ngo.user._id);
    }

    // Delete NGO
    await NGO.findByIdAndDelete(req.params.ngoId);

    console.log(`✅ NGO ${ngo.organizationName} deleted successfully`);
    res.json({ message: 'NGO deleted successfully' });
  } catch (error) {
    console.error('Delete NGO error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/admin/marketing/send
// @desc    Send a mass marketing email to all donors
// @access  Private (Admin only)
router.post('/marketing/send', auth, authorize('admin'), [
  body('title').notEmpty().withMessage('Email title is required'),
  body('content').notEmpty().withMessage('Email content is required'),
  body('subject').optional().isString()
], async (req, res) => {
  try {
    console.log(`\n📢 POST /api/admin/marketing/send - Admin: ${req.user.id}`);

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, content, subject, callToAction, ctaText, ctaLink } = req.body;

    // Fetch all donors
    const users = await User.find({ role: 'donor', isBlocked: { $ne: true } }).select('email');

    if (users.length === 0) {
      return res.status(400).json({ message: 'No donors found to send emails to.' });
    }

    console.log(`🔄 Sending marketing emails to ${users.length} donors...`);

    // Send emails in background (sequential for now to avoid rate limits/overload)
    let successCount = 0;
    let failCount = 0;

    for (const user of users) {
      const emailResult = await sendEmail(user.email, 'marketingEmail', {
        title,
        content: content.replace(/\n/g, '<br/>'), // Basic HTML line breaks
        subject,
        callToAction,
        ctaText,
        ctaLink
      });

      if (emailResult.success) {
        successCount++;
      } else {
        failCount++;
      }
    }

    console.log(`✅ Mass email complete. Success: ${successCount}, Failed: ${failCount}`);

    res.json({
      message: 'Mass marketing campaign complete',
      stats: {
        total: users.length,
        success: successCount,
        failed: failCount
      }
    });
  } catch (error) {
    console.error('Marketing send error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
