const express = require('express');
const { body, validationResult } = require('express-validator');
const Donation = require('../models/Donation');
const MaterialDonation = require('../models/MaterialDonation');
const Donor = require('../models/Donor');
const NGO = require('../models/NGO');
const User = require('../models/User');
const { auth } = require('../middleware/auth');
const paymentGateway = require('../services/DummyPaymentGateway');
const recurringScheduler = require('../services/RecurringPaymentScheduler');
const { sendEmail } = require('../services/emailService');

const router = express.Router();

// @route   POST /api/donations/money
// @desc    Create a monetary donation (one-time or recurring)
// @access  Private
router.post('/money', auth, [
  body('ngoId').isMongoId().withMessage('Valid NGO ID required'),
  body('amount').isFloat({ min: 1 }).withMessage('Amount must be at least ₹1'),
  body('currency').optional().isIn(['INR', 'USD', 'EUR', 'GBP']),
  body('donationType').isIn(['one-time', 'recurring']).withMessage('Donation type must be one-time or recurring'),
  body('paymentMethod').isIn(['credit_card', 'debit_card', 'bank_transfer', 'paypal', 'stripe', 'cryptocurrency', 'check', 'cash', 'qr_code']).withMessage('Valid payment method required'),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      ngoId,
      amount,
      currency = 'INR',
      donationType,
      paymentMethod,
      cardNumber,
      cardHolder,
      expiryMonth,
      expiryYear,
      cvv,
      message,
      anonymous = false,
      // Recurring payment fields
      frequency,
      dayOfWeek,
      dayOfMonth,
      endDate,
      scheduledTime,
      totalInstallments
    } = req.body;

    // Find donor and populate user data
    const donor = await Donor.findOne({ user: req.user.id }).populate({
      path: 'user',
      select: 'profile.firstName profile.lastName email'
    });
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

    // Get user email
    const userEmail = req.userProfile?.email || req.user?.email || 'donor@example.com';

    // Process initial payment through dummy gateway
    const paymentResult = await paymentGateway.processPayment({
      amount,
      currency,
      paymentMethod,
      cardNumber,
      cardHolder,
      expiryMonth,
      expiryYear,
      cvv,
      email: userEmail,
      description: `Donation to ${ngo.organizationName}`
    });

    if (!paymentResult.success) {
      return res.status(400).json({
        message: 'Payment processing failed',
        error: paymentResult.error
      });
    }

    // Create donation record
    const donation = new Donation({
      donor: donor._id,
      ngo: ngoId,
      amount,
      currency,
      type: donationType,
      publicMessage: message,
      anonymous,
      payment: {
        method: paymentMethod,
        processor: 'dummy_gateway',
        transactionId: paymentResult.transactionId,
        processorFee: paymentResult.processorFee,
        netAmount: paymentResult.netAmount,
        status: 'completed',
        processedAt: new Date()
      },
      status: 'completed',
      timestamps: {
        initiated: new Date(),
        processed: new Date(),
        completed: new Date()
      }
    });

    // Setup recurring payment if needed
    if (donationType === 'recurring') {
      if (!frequency) {
        return res.status(400).json({ message: 'Frequency required for recurring donations' });
      }

      donation.recurringSchedule = {
        frequency,
        endDate,
        scheduledTime: scheduledTime || '09:00', // Default to 9 AM if not provided
        totalInstallments,
        completedInstallments: 0
      };

      // Save once before setting up recurring payment in gateway
      await donation.save();

      // Setup recurring payment in gateway
      const recurringResult = await recurringScheduler.setupRecurringPayment(
        donation,
        {
          cardNumber,
          cardHolder,
          expiryMonth,
          expiryYear,
          cvv,
          email: userEmail
        }
      );

      if (!recurringResult.success) {
        return res.status(400).json({
          message: 'Failed to setup recurring payment',
          error: recurringResult.error
        });
      }

      donation.recurringSchedule.nextDonation = recurringResult.nextDonationDate;
      // Save again with next donation date
      await donation.save();
    } else {
      // For one-time donations, save once
      await donation.save();
    }

    // Update donor statistics
    donor.donationHistory.totalDonated += amount;
    donor.donationHistory.totalDonations += 1;
    donor.donationHistory.lastDonation = new Date();
    if (!donor.donationHistory.firstDonation) {
      donor.donationHistory.firstDonation = new Date();
    }
    
    // Calculate average donation inline (don't call method that might save)
    if (donor.donationHistory.totalDonations > 0) {
      donor.donationHistory.averageDonation = 
        donor.donationHistory.totalDonated / donor.donationHistory.totalDonations;
    }
    
    // Update streak inline (don't call method that might save)
    const now = new Date();
    const lastDonation = donor.engagement.streaks.lastDonation;
    if (lastDonation) {
      const daysDiff = Math.floor((now - lastDonation) / (1000 * 60 * 60 * 24));
      if (daysDiff <= 32) {
        donor.engagement.streaks.current += 1;
      } else {
        donor.engagement.streaks.current = 1;
      }
    } else {
      donor.engagement.streaks.current = 1;
    }
    if (donor.engagement.streaks.current > donor.engagement.streaks.longest) {
      donor.engagement.streaks.longest = donor.engagement.streaks.current;
    }
    donor.engagement.streaks.lastDonation = now;
    
    // Now save donor once
    await donor.save();

    // Update NGO statistics
    ngo.financials.totalReceived += amount;
    
    console.log(`\n💰 Updating NGO donor list for donation of ₹${amount}...`);
    console.log(`   NGO ID: ${ngo._id}`);
    console.log(`   Donor ID: ${donor._id}`);
    console.log(`   Current donors in array: ${ngo.donors.length}`);
    
    // Track donor in NGO's donor list
    // Convert to string for reliable comparison (using User ID since that's what we store)
    const userIdStr = donor.user._id.toString();
    const existingDonorIndex = ngo.donors.findIndex(d => d.donor.toString() === userIdStr);
    
    console.log(`   Existing donor index: ${existingDonorIndex}`);
    
    if (existingDonorIndex >= 0) {
      // Update existing donor
      console.log(`   ✅ Updating existing donor - Old total: ₹${ngo.donors[existingDonorIndex].totalDonated}`);
      ngo.donors[existingDonorIndex].totalDonated += amount;
      ngo.donors[existingDonorIndex].lastDonation = new Date();
      console.log(`   ✅ New total: ₹${ngo.donors[existingDonorIndex].totalDonated}`);
      
      // Update relationship type if recurring
      if (donationType === 'recurring' && ngo.donors[existingDonorIndex].relationship !== 'recurring') {
        ngo.donors[existingDonorIndex].relationship = 'recurring';
        console.log(`   ✅ Relationship updated to recurring`);
      }
    } else {
      // Add new donor
      console.log(`   ✅ Adding NEW donor to array`);
      ngo.donors.push({
        donor: donor.user._id, // Store User ID, not Donor ID
        totalDonated: amount,
        firstDonation: new Date(),
        lastDonation: new Date(),
        relationship: donationType === 'recurring' ? 'recurring' : 'one-time'
      });
      console.log(`   ✅ Donor added - Total donors now: ${ngo.donors.length}`);
    }
    
    console.log(`\n💾 Saving NGO with ${ngo.donors.length} donors...`);
    await ngo.save();
    console.log(`✅ NGO saved successfully!`);
    
    console.log(`\n✅ NGO statistics updated:`);
    console.log(`   Total Received: ₹${ngo.financials.totalReceived}`);
    console.log(`   Active Donors: ${ngo.donors.length}`);
    console.log(``);

    // Populate for response
    await donation.populate('ngo', 'organizationName');
    await donation.populate({
      path: 'donor',
      select: 'user',
      populate: {
        path: 'user',
        select: 'profile.firstName profile.lastName email'
      }
    });

    // Send email notifications
    try {
      const donorName = `${donor.user.profile?.firstName || ''} ${donor.user.profile?.lastName || ''}`.trim() || 'Donor';
      const donorEmail = donor.user.email;
      
      // Email to donor
      if (donorEmail) {
        if (donationType === 'recurring') {
          const result = await sendEmail(donorEmail, 'recurringDonationSetup', {
            donorName,
            amount,
            ngoName: ngo.organizationName,
            frequency,
            nextDonation: donation.recurringSchedule.nextDonation
          });
          if (result.success) {
            console.log('📧 Recurring donation setup email sent to donor');
          }
        } else {
          const result = await sendEmail(donorEmail, 'donationSuccess', {
            donorName,
            amount,
            ngoName: ngo.organizationName,
            date: new Date(),
            transactionId: paymentResult.transactionId,
            paymentMethod
          });
          if (result.success) {
            console.log('📧 Donation success email sent to donor');
          }
        }
      }

      // Email to NGO
      const ngoUser = await User.findById(ngo.user);
      if (ngoUser && ngoUser.email) {
        const result = await sendEmail(ngoUser.email, 'newDonationReceived', {
          ngoName: ngo.organizationName,
          amount,
          donorName: anonymous ? 'Anonymous' : donorName,
          isAnonymous: anonymous,
          donationType,
          date: new Date(),
          message
        });
        if (result.success) {
          console.log('📧 New donation email sent to NGO');
        }
      }
    } catch (emailError) {
      console.error('⚠️ Email notification error:', emailError);
      // Don't fail the donation if email fails
    }

    // Send real-time notification to NGO
    if (req.io) {
      const notificationData = {
        type: 'donation',
        ngoId: ngo._id.toString(),
        donorId: donor._id.toString(),
        donorName: `${donor.user.profile?.firstName || ''} ${donor.user.profile?.lastName || ''}`.trim() || 'Unknown Donor',
        amount: amount,
        currency: currency,
        message: message,
        timestamp: new Date(),
        transactionId: paymentResult.transactionId
      };
      
      // Emit to NGO's room (if they're online) - use user ID, not NGO profile ID
      req.io.to(`ngo_${ngo.user}`).emit('donation-notification', notificationData);
      
      console.log(`📡 Real-time notification sent to NGO: ${ngo.organizationName}`);
    }

    res.status(201).json({
      message: 'Donation processed successfully',
      donation,
      paymentDetails: {
        transactionId: paymentResult.transactionId,
        amount,
        processorFee: paymentResult.processorFee,
        netAmount: paymentResult.netAmount
      },
      recurringDetails: donationType === 'recurring' ? {
        nextDonation: donation.recurringSchedule.nextDonation,
        frequency: donation.recurringSchedule.frequency
      } : null
    });
  } catch (error) {
    console.error('Create monetary donation error:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ 
      message: 'Server error', 
      error: error.message,
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// @route   POST /api/donations/material
// @desc    Create a material donation (food, clothes, etc.)
// @access  Private
router.post('/material', auth, [
  body('ngoId').isMongoId().withMessage('Valid NGO ID required'),
  body('donationType').isIn(['food', 'clothes', 'books', 'medicine', 'furniture', 'electronics', 'toys', 'other']),
  body('items').isArray({ min: 1 }).withMessage('At least one item required'),
  body('logisticsMethod').isIn(['pickup', 'drop-off', 'courier', 'mail']),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      ngoId,
      donationType,
      items,
      logisticsMethod,
      pickupAddress,
      preferredDate,
      preferredTimeSlot,
      specialInstructions,
      message,
      anonymous = false,
      urgent = false
    } = req.body;

    // Find donor
    const donor = await Donor.findOne({ user: req.user.id });
    if (!donor) {
      return res.status(404).json({ message: 'Donor profile not found' });
    }

    // Verify NGO exists
    const ngo = await NGO.findById(ngoId);
    if (!ngo) {
      return res.status(404).json({ message: 'NGO not found' });
    }

    // Create material donation
    const materialDonation = new MaterialDonation({
      donor: donor._id,
      ngo: ngoId,
      donationType,
      items,
      logistics: {
        method: logisticsMethod,
        pickupAddress,
        preferredDate,
        preferredTimeSlot,
        specialInstructions
      },
      publicMessage: message,
      anonymous,
      urgent,
      status: 'pending'
    });

    // Generate receipt number
    materialDonation.generateReceiptNumber();

    await materialDonation.save();

    // Update donor statistics if estimated value is provided
    if (materialDonation.totalEstimatedValue > 0) {
      donor.donationHistory.totalDonations += 1;
      donor.donationHistory.lastDonation = new Date();
      await donor.save();
    }

    // Populate for response
    await materialDonation.populate('ngo', 'organizationName');

    res.status(201).json({
      message: 'Material donation created successfully',
      donation: materialDonation
    });
  } catch (error) {
    console.error('Create material donation error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/donations
// @desc    Get all donations (monetary and material)
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const { page = 1, limit = 10, type = 'all', status } = req.query;
    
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

    // Get monetary donations
    let monetaryDonations = [];
    let materialDonations = [];

    if (type === 'all' || type === 'money') {
      monetaryDonations = await Donation.find(query)
        .populate('ngo', 'organizationName')
        .sort({ createdAt: -1 })
        .limit(limit * 1)
        .skip((page - 1) * limit);
    }

    if (type === 'all' || type === 'material') {
      materialDonations = await MaterialDonation.find(query)
        .populate('ngo', 'organizationName')
        .sort({ createdAt: -1 })
        .limit(limit * 1)
        .skip((page - 1) * limit);
    }

    // Combine and sort by date
    const allDonations = [
      ...monetaryDonations.map(d => ({ ...d.toObject(), category: 'money' })),
      ...materialDonations.map(d => ({ ...d.toObject(), category: 'material' }))
    ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const totalMonetary = await Donation.countDocuments(query);
    const totalMaterial = await MaterialDonation.countDocuments(query);
    const total = totalMonetary + totalMaterial;

    res.json({
      donations: allDonations,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      },
      stats: {
        totalMonetary,
        totalMaterial,
        total
      }
    });
  } catch (error) {
    console.error('Get donations error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/donations/recurring
// @desc    Get all recurring donations
// @access  Private
router.get('/recurring', auth, async (req, res) => {
  try {
    const donor = await Donor.findOne({ user: req.user.id });
    if (!donor) {
      return res.status(404).json({ message: 'Donor profile not found' });
    }

    const recurringDonations = await Donation.find({
      donor: donor._id,
      type: 'recurring',
      status: 'completed'
    })
    .populate('ngo', 'organizationName')
    .sort({ createdAt: -1 });

    res.json({
      donations: recurringDonations
    });
  } catch (error) {
    console.error('Get recurring donations error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/donations/recurring/:id/cancel
// @desc    Cancel a recurring donation
// @access  Private
router.post('/recurring/:id/cancel', auth, async (req, res) => {
  try {
    const donation = await Donation.findById(req.params.id);
    
    if (!donation) {
      return res.status(404).json({ message: 'Donation not found' });
    }

    // Verify ownership
    const donor = await Donor.findOne({ user: req.user.id });
    if (!donor || !donation.donor.equals(donor._id)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Cancel recurring payment
    const cancelResult = await recurringScheduler.cancelRecurringPayment(req.params.id);

    if (!cancelResult.success) {
      return res.status(400).json({
        message: 'Failed to cancel recurring payment',
        error: cancelResult.error
      });
    }

    res.json({
      message: 'Recurring payment cancelled successfully',
      donation: await Donation.findById(req.params.id)
    });
  } catch (error) {
    console.error('Cancel recurring donation error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/donations/:id
// @desc    Get single donation details
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const { type = 'money' } = req.query;

    let donation;
    if (type === 'money') {
      donation = await Donation.findById(req.params.id)
        .populate('donor', 'user donorType')
        .populate('ngo', 'organizationName');
    } else {
      donation = await MaterialDonation.findById(req.params.id)
        .populate('donor', 'user donorType')
        .populate('ngo', 'organizationName');
    }

    if (!donation) {
      return res.status(404).json({ message: 'Donation not found' });
    }

    // Check access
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

// @route   PUT /api/donations/material/:id/status
// @desc    Update material donation status (NGO only)
// @access  Private
router.put('/material/:id/status', auth, [
  body('status').isIn(['pending', 'confirmed', 'scheduled', 'in-transit', 'delivered', 'cancelled', 'rejected']),
  body('note').optional().isString()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { status, note } = req.body;

    const donation = await MaterialDonation.findById(req.params.id);
    if (!donation) {
      return res.status(404).json({ message: 'Material donation not found' });
    }

    // Verify NGO ownership
    const ngo = await NGO.findOne({ user: req.user.id });
    if (!ngo || !donation.ngo.equals(ngo._id)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Update status
    await donation.updateStatus(status, note, req.user.id);

    res.json({
      message: 'Status updated successfully',
      donation
    });
  } catch (error) {
    console.error('Update material donation status error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
