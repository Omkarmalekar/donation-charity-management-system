const express = require('express');
const mongoose = require('mongoose');
const { body, validationResult } = require('express-validator');
const Donation = require('../models/Donation');
const Donor = require('../models/Donor');
const NGO = require('../models/NGO');
const Campaign = require('../models/Campaign');
const { auth } = require('../middleware/auth');
const { sendEmail } = require('../services/emailService');
const { generateCertificate } = require('../utils/certificateGenerator');

const router = express.Router();

// @route   POST /api/donation/create
// @desc    Create a new donation
// @access  Private
router.post('/create', auth, [
  body('ngo').isMongoId().withMessage('Valid NGO ID required'),
  body('campaign').optional().isMongoId().withMessage('Valid Campaign ID required'),
  body('amount').isFloat({ min: 1 }).withMessage('Amount must be at least ₹1'),
  body('currency').optional().isIn(['INR', 'USD', 'EUR', 'GBP']),
  body('type').optional().isIn(['one-time', 'recurring', 'pledge']),
], async (req, res) => {
  try {
    console.log('📝 Donation create request body:', req.body);

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('❌ Validation errors:', errors.array());
      return res.status(400).json({ errors: errors.array() });
    }

    const { ngo: ngoId, campaign: campaignId, amount, currency = 'INR', type = 'one-time', message, anonymous } = req.body;

    // Find donor
    const donor = await Donor.findOne({ user: req.user.id });
    if (!donor) {
      return res.status(404).json({ message: 'Donor profile not found' });
    }

    // Verify NGO exists and is verified
    const ngo = await NGO.findById(ngoId);
    if (!ngo) {
      return res.status(404).json({ message: 'NGO not found' });
    }

    if (ngo.verification.status !== 'verified') {
      return res.status(400).json({ message: 'NGO is not verified' });
    }

    // Verify campaign if provided
    if (campaignId) {
      const campaign = await Campaign.findById(campaignId);
      if (!campaign) {
        return res.status(404).json({ message: 'Campaign not found' });
      }
      if (campaign.status !== 'active') {
        return res.status(400).json({ message: 'Campaign is not active' });
      }
    }

    // Create donation
    const donation = new Donation({
      donor: donor._id,
      ngo: ngoId,
      campaign: campaignId || null,
      amount,
      currency,
      type,
      publicMessage: message,
      anonymous: anonymous || false,
      payment: {
        status: 'pending'
      },
      status: 'pending'
    });

    await donation.save();

    // Populate for response
    await donation.populate('ngo', 'organizationName');
    if (campaignId) {
      await donation.populate('campaign', 'title');
    }

    console.log('✅ Donation created:', donation._id);

    res.status(201).json(donation);
  } catch (error) {
    console.error('Create donation error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/donation
// @desc    Get donations (filtered by user role)
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;

    let query = {};

    // Filter by user role
    if (req.user.role === 'donor') {
      const donor = await Donor.findOne({ user: req.user.id });
      if (!donor) {
        return res.status(404).json({ message: 'Donor profile not found' });
      }
      query.donor = donor._id;
    } else if (req.user.role === 'ngo') {
      const ngo = await NGO.findOne({ user: req.user.id });
      if (!ngo) {
        return res.status(404).json({ message: 'NGO profile not found' });
      }
      query.ngo = ngo._id;
    }

    if (status && status !== 'all') {
      query.status = status;
    }

    const donations = await Donation.find(query)
      .populate('donor', 'user donorType')
      .populate('ngo', 'organizationName')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Donation.countDocuments(query);

    // Calculate stats
    const completedDonations = await Donation.find({ ...query, status: 'completed' });
    const stats = {
      total: completedDonations.reduce((sum, d) => sum + d.amount, 0),
      count: completedDonations.length,
      average: completedDonations.length > 0 ?
        completedDonations.reduce((sum, d) => sum + d.amount, 0) / completedDonations.length : 0
    };

    res.json({
      donations,
      stats,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get donations error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/donation/:id
// @desc    Get single donation
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid Donation ID' });
    }

    const donation = await Donation.findById(req.params.id)
      .populate('donor', 'user donorType')
      .populate('ngo', 'organizationName categories');

    if (!donation) {
      return res.status(404).json({ message: 'Donation not found' });
    }

    // Check if user has access to this donation
    const donor = await Donor.findOne({ user: req.user.id });
    const ngo = await NGO.findOne({ user: req.user.id });

    const hasAccess = (donor && donation.donor.equals(donor._id)) ||
      (ngo && donation.ngo.equals(ngo._id)) ||
      req.user.role === 'admin';

    if (!hasAccess) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json(donation);
  } catch (error) {
    console.error('Get donation error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/donation/:id/process
// @desc    Process donation payment
// @access  Private
router.post('/:id/process', auth, [
  body('paymentMethod').isIn(['credit_card', 'debit_card', 'bank_transfer', 'paypal', 'stripe', 'cryptocurrency', 'check', 'cash', 'qr_code']),
  body('paymentToken').notEmpty().withMessage('Payment token required'),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('❌ Validation errors:', errors.array());
      console.log('📦 Request body:', req.body);
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid Donation ID' });
    }

    const donation = await Donation.findById(req.params.id).populate('ngo', 'user organizationName');
    if (!donation) {
      return res.status(404).json({ message: 'Donation not found' });
    }

    // Verify user owns this donation and populate user data
    const donor = await Donor.findOne({ user: req.user.id }).populate({
      path: 'user',
      select: 'profile.firstName profile.lastName email'
    });
    if (!donor || !donation.donor.equals(donor._id)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (donation.status !== 'pending') {
      return res.status(400).json({ message: 'Donation already processed' });
    }

    // Simulate payment processing
    const { paymentMethod, paymentToken } = req.body;

    // In a real app, you would integrate with Stripe, PayPal, etc.
    const mockPaymentResult = {
      success: true,
      transactionId: `txn_${Date.now()}`,
      processorFee: donation.amount * 0.029 + 25 // 2.9% + ₹25
    };

    if (mockPaymentResult.success) {
      donation.payment.method = paymentMethod;
      donation.payment.status = 'completed';
      donation.payment.transactionId = mockPaymentResult.transactionId;
      donation.payment.processorFee = mockPaymentResult.processorFee;
      donation.payment.processedAt = new Date();
      donation.status = 'completed';
      donation.timestamps.completed = new Date();

      await donation.save();

      // Update donor stats
      donor.donationHistory.totalDonated += donation.amount;
      donor.donationHistory.totalDonations += 1;
      donor.donationHistory.lastDonation = new Date();
      if (!donor.donationHistory.firstDonation) {
        donor.donationHistory.firstDonation = new Date();
      }
      await donor.save();

      // Update NGO stats and donor tracking
      const ngo = await NGO.findById(donation.ngo);
      if (ngo) {
        ngo.financials.totalReceived += donation.amount;

        // Update or add donor to NGO's donor list for transparency
        const existingDonorIndex = ngo.donors.findIndex(d => d.donor && d.donor.equals(donor.user._id));

        if (existingDonorIndex >= 0) {
          // Update existing donor relationship
          ngo.donors[existingDonorIndex].totalDonated += donation.amount;
          ngo.donors[existingDonorIndex].lastDonation = new Date();

          // Update relationship type based on donation history
          const donationCount = await Donation.countDocuments({
            donor: donor._id,
            ngo: ngo._id,
            status: 'completed'
          });

          if (donationCount >= 5) {
            ngo.donors[existingDonorIndex].relationship = 'recurring';
          } else if (ngo.donors[existingDonorIndex].totalDonated >= 50000) {
            ngo.donors[existingDonorIndex].relationship = 'major';
          }

          console.log(`✅ Updated existing donor relationship: ${donor._id}`);
        } else {
          // Add new donor to NGO's tracking list
          ngo.donors.push({
            donor: donor.user._id, // Store User ID, not Donor ID
            totalDonated: donation.amount,
            firstDonation: new Date(),
            lastDonation: new Date(),
            relationship: 'one-time'
          });
          console.log(`✅ Added new donor to NGO tracking: ${donor._id}`);
        }

        await ngo.save();
        console.log(`✅ NGO stats updated: totalReceived=₹${ngo.financials.totalReceived}, donors=${ngo.donors.length}`);
      }

      // Update Campaign stats if donation is for a campaign
      if (donation.campaign) {
        const campaign = await Campaign.findById(donation.campaign);
        if (campaign) {
          campaign.raisedAmount += donation.amount;
          campaign.donations.push(donation._id);
          await campaign.save();
          console.log(`✅ Campaign ${campaign._id} raised amount updated: ₹${campaign.raisedAmount}`);
        }
      }

      // Send email notifications
      try {
        // Email to donor
        const donorEmail = donor.user?.email;
        if (donorEmail) {
          await sendEmail(donorEmail, 'donationSuccess', {
            donorName: `${donor.user?.profile?.firstName || ''} ${donor.user?.profile?.lastName || ''}`.trim() || 'Donor',
            amount: donation.amount,
            ngoName: donation.ngo.organizationName,
            date: donation.createdAt,
            transactionId: mockPaymentResult.transactionId,
            paymentMethod: paymentMethod
          });
          console.log('📧 Donation success email sent to donor');
        }

        // Email to NGO
        const ngoUser = await require('../models/User').findById(donation.ngo.user);
        if (ngoUser && ngoUser.email) {
          await sendEmail(ngoUser.email, 'newDonationReceived', {
            ngoName: donation.ngo.organizationName,
            amount: donation.amount,
            donorName: donation.anonymous ? 'Anonymous' : `${donor.user?.profile?.firstName || ''} ${donor.user?.profile?.lastName || ''}`.trim(),
            isAnonymous: donation.anonymous,
            donationType: donation.type,
            date: donation.createdAt,
            message: donation.publicMessage
          });
          console.log('📧 New donation email sent to NGO');
        }
      } catch (emailError) {
        console.error('⚠️ Email notification error:', emailError);
        // Don't fail the donation if email fails
      }

      // Check for 3-donation Milestone (Certificate Reward)
      try {
        if (donor.donationHistory.totalDonations === 3) {
          const donorName = `${donor.user?.profile?.firstName || ''} ${donor.user?.profile?.lastName || ''}`.trim() || 'Valued Donor';
          const milestoneName = "Rising Philanthropist";
          const today = new Date().toLocaleDateString();

          console.log(`🏆 Milestonereached for donor ${donorName}: 3rd Donation! Generating certificate...`);

          // Generate Certificate PDF
          const pdfBuffer = await generateCertificate({
            donorName,
            date: today,
            milestoneName
          });

          // Add badge to donor model
          await donor.addBadge({
            name: milestoneName,
            description: "Awarded for completing 3 significant donations to help our community.",
            icon: "🎖️"
          });

          // Send Milestone Email with Certificate Attachment
          const donorEmail = donor.user?.email;
          if (donorEmail) {
            await sendEmail(donorEmail, 'donationMilestone', {
              donorName,
              milestoneName,
              attachments: [
                {
                  filename: `Certificate_of_Excellence_${donorName.replace(/\s+/g, '_')}.pdf`,
                  content: pdfBuffer,
                  contentType: 'application/pdf'
                }
              ]
            });
            console.log(`📧 Milestone email with certificate sent to donor ${donorEmail}`);
          }
        }
      } catch (milestoneError) {
        console.error('⚠️ Milestone reward error:', milestoneError);
      }

      // Emit socket events for real-time notifications
      if (req.io) {
        // Notification to NGO about receiving donation
        if (donation.ngo?.user) {
          const ngoRoom = `ngo_${donation.ngo.user}`;
          const ngoNotificationData = {
            type: 'donation_completed',
            donationId: donation._id,
            amount: donation.amount,
            donorName: `${donor.user?.profile?.firstName || ''} ${donor.user?.profile?.lastName || ''}`.trim() || 'Unknown Donor',
            ngoId: donation.ngo._id,
            ngoName: donation.ngo.organizationName
          };

          console.log(`📡 Sending NGO notification to room: ${ngoRoom}`);
          console.log(`📦 NGO notification data:`, ngoNotificationData);
          console.log(`👤 Donor data used:`, {
            donorId: donor._id,
            donorUserId: donor.user?._id,
            firstName: donor.user?.profile?.firstName,
            lastName: donor.user?.profile?.lastName
          });
          req.io.to(ngoRoom).emit('donation-notification', ngoNotificationData);
          console.log(`✅ NGO notification sent to room: ${ngoRoom}`);
        }

        // Notification to donor about successful donation
        if (donor.user) {
          const donorRoom = `donor_${donor.user}`;
          const donorNotificationData = {
            type: 'donation_success',
            donationId: donation._id,
            amount: donation.amount,
            ngoName: donation.ngo.organizationName,
            ngoId: donation.ngo._id
          };

          console.log(`📡 Sending donor success notification to room: ${donorRoom}`);
          console.log(`📦 Notification data:`, donorNotificationData);
          req.io.to(donorRoom).emit('donation-success', donorNotificationData);
          console.log(`✅ Donor success notification sent to room: ${donorRoom}`);
        }
      }

      res.json({
        message: 'Payment processed successfully',
        donation,
        transactionId: mockPaymentResult.transactionId
      });
    } else {
      donation.payment.status = 'failed';
      donation.payment.failureReason = 'Payment processing failed';
      donation.status = 'failed';
      await donation.save();

      res.status(400).json({ message: 'Payment processing failed' });
    }
  } catch (error) {
    console.error('❌ Process payment error:', error);
    console.error('Error stack:', error.stack);
    console.error('Error message:', error.message);
    res.status(500).json({
      message: 'Server error',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   GET /api/donation/:id/impact
// @desc    Get donation impact tracking
// @access  Private
router.get('/:id/impact', auth, async (req, res) => {
  try {
    const donation = await Donation.findById(req.params.id)
      .populate('ngo', 'organizationName');

    if (!donation) {
      return res.status(404).json({ message: 'Donation not found' });
    }

    // Check access
    const donor = await Donor.findOne({ user: req.user.id });
    const ngo = await NGO.findOne({ user: req.user.id });

    const hasAccess = (donor && donation.donor.equals(donor._id)) ||
      (ngo && donation.ngo.equals(ngo._id));

    if (!hasAccess) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Mock impact data - in real app, this would come from NGO updates
    const impactData = {
      donationId: donation._id,
      impact: {
        expectedBeneficiaries: Math.floor(donation.amount / 800), // ₹800 per beneficiary
        actualBeneficiaries: Math.floor(donation.amount / 12),
        completionPercentage: Math.min(100, (Date.now() - donation.createdAt) / (1000 * 60 * 60 * 24 * 30) * 100),
        updates: [
          {
            date: new Date(),
            title: 'Donation Received',
            description: 'Your donation has been received and allocated to our education program.',
            photos: []
          }
        ],
        impactMetrics: [
          {
            metric: 'Children Educated',
            value: Math.floor(donation.amount / 50),
            unit: 'children'
          },
          {
            metric: 'School Supplies Provided',
            value: Math.floor(donation.amount / 25),
            unit: 'sets'
          }
        ]
      }
    };

    res.json(impactData);
  } catch (error) {
    console.error('Get impact error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
