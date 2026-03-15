const express = require('express');
const mongoose = require('mongoose');
const { body, validationResult } = require('express-validator');
const NGO = require('../models/NGO');
const User = require('../models/User');
const Donation = require('../models/Donation');
const Campaign = require('../models/Campaign');
const Donor = require('../models/Donor');
const { auth, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');
const fs = require('fs');
const path = require('path');

const router = express.Router();

// @route   GET /api/ngo/profile
// @desc    Get NGO profile
// @access  Private
router.get('/profile', auth, authorize('ngo'), async (req, res) => {
  try {
    const ngo = await NGO.findOne({ user: req.user.id }).populate('user', '-password');

    if (!ngo) {
      return res.status(404).json({ message: 'NGO profile not found' });
    }

    res.json({
      profile: ngo,
      verification: ngo.verification
    });
  } catch (error) {
    console.error('Get NGO profile error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/ngo/profile
// @desc    Update NGO profile
// @access  Private
router.put('/profile',
  auth,
  authorize('ngo'),
  upload.fields([
    { name: 'logo', maxCount: 1 },
    { name: 'coverImage', maxCount: 1 },
    { name: 'galleryImages', maxCount: 10 }
  ]),
  [
    body('organizationName').optional().trim().isLength({ min: 1 }),
    body('description').optional().trim().isLength({ max: 2000 }),
    body('mission').optional().trim().isLength({ max: 500 }),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const ngo = await NGO.findOne({ user: req.user.id });
      if (!ngo) {
        return res.status(404).json({ message: 'NGO profile not found' });
      }

      console.log('📤 Updating NGO profile...');
      console.log('Files received:', req.files);

      // Update text fields
      const { organizationName, description, mission, vision, website, phone, address, city, state, country, categories } = req.body;

      if (organizationName) ngo.organizationName = organizationName;
      if (description) ngo.description = description;
      if (mission) ngo.mission = mission;
      if (vision) ngo.vision = vision;

      // Update categories (handle both JSON string and array)
      if (categories) {
        try {
          const categoriesArray = typeof categories === 'string' ? JSON.parse(categories) : categories;
          if (Array.isArray(categoriesArray)) {
            ngo.categories = categoriesArray;
          }
        } catch (err) {
          console.error('Error parsing categories:', err);
        }
      }

      // Update contact info
      if (!ngo.contact) ngo.contact = {};
      if (website) ngo.contact.website = website;
      if (phone) ngo.contact.phone = phone;

      // Update location
      if (!ngo.location) ngo.location = {};
      if (address) ngo.location.address = address;
      if (city) ngo.location.city = city;
      if (state) ngo.location.state = state;
      if (country) ngo.location.country = country;

      // Handle image uploads (LOCAL FILE SYSTEM)
      if (!ngo.images) ngo.images = {};

      // Upload logo
      if (req.files && req.files.logo && req.files.logo[0]) {
        console.log('📸 Uploading logo to local storage...');
        try {
          // Delete old logo file if exists
          if (ngo.images.logo && ngo.images.logo.url) {
            const oldFilePath = path.join(__dirname, '..', ngo.images.logo.url);
            if (fs.existsSync(oldFilePath)) {
              fs.unlinkSync(oldFilePath);
              console.log('🗑️ Deleted old logo');
            }
          }

          const file = req.files.logo[0];
          const fileUrl = `/uploads/logos/${file.filename}`;

          ngo.images.logo = {
            url: fileUrl,
            publicId: file.filename
          };
          console.log('✅ Logo saved:', fileUrl);
        } catch (uploadError) {
          console.error('❌ Logo upload error:', uploadError);
          return res.status(500).json({ message: 'Failed to upload logo' });
        }
      }

      // Upload cover image
      if (req.files && req.files.coverImage && req.files.coverImage[0]) {
        console.log('📸 Uploading cover image to local storage...');
        try {
          // Delete old cover image file if exists
          if (ngo.images.coverImage && ngo.images.coverImage.url) {
            const oldFilePath = path.join(__dirname, '..', ngo.images.coverImage.url);
            if (fs.existsSync(oldFilePath)) {
              fs.unlinkSync(oldFilePath);
              console.log('🗑️ Deleted old cover image');
            }
          }

          const file = req.files.coverImage[0];
          const fileUrl = `/uploads/covers/${file.filename}`;

          ngo.images.coverImage = {
            url: fileUrl,
            publicId: file.filename
          };
          console.log('✅ Cover image saved:', fileUrl);
        } catch (uploadError) {
          console.error('❌ Cover image upload error:', uploadError);
          return res.status(500).json({ message: 'Failed to upload cover image' });
        }
      }

      // Upload gallery images
      if (req.files && req.files.galleryImages && req.files.galleryImages.length > 0) {
        console.log(`📸 Uploading ${req.files.galleryImages.length} gallery images to local storage...`);
        try {
          if (!ngo.images.gallery) ngo.images.gallery = [];

          for (const file of req.files.galleryImages) {
            const fileUrl = `/uploads/gallery/${file.filename}`;
            ngo.images.gallery.push({
              url: fileUrl,
              publicId: file.filename,
              uploadedAt: new Date()
            });
          }
          console.log(`✅ ${req.files.galleryImages.length} gallery images saved`);
        } catch (uploadError) {
          console.error('❌ Gallery upload error:', uploadError);
          return res.status(500).json({ message: 'Failed to upload gallery images' });
        }
      }

      await ngo.save();
      console.log('✅ NGO profile updated successfully');

      res.json({ message: 'Profile updated successfully', profile: ngo });
    } catch (error) {
      console.error('❌ Update NGO profile error:', error);
      res.status(500).json({ message: 'Server error', error: error.message });
    }
  }
);

// @route   GET /api/ngo/donors
// @desc    Get NGO's donors
// @access  Private
router.get('/donors', auth, authorize('ngo'), async (req, res) => {
  try {
    console.log(`\n👥 GET /api/ngo/donors - User ID: ${req.user.id}`);

    const ngo = await NGO.findOne({ user: req.user.id }).populate({
      path: 'donors.donor',
      select: 'profile.firstName profile.lastName profile.phone profile.bio profile.location email'
    });

    if (!ngo) {
      console.log('❌ NGO profile not found for user:', req.user.id);
      return res.status(404).json({ message: 'NGO profile not found' });
    }

    console.log(`📋 Found NGO: ${ngo.organizationName}`);
    console.log(`📊 Raw donors array length: ${ngo.donors.length}`);

    // Log details about each donor entry
    ngo.donors.forEach((donorEntry, index) => {
      console.log(`   ${index + 1}. Donor entry:`);
      console.log(`      - donor ID: ${donorEntry.donor}`);
      console.log(`      - donor object: ${donorEntry.donor ? 'EXISTS' : 'NULL'}`);
      console.log(`      - donor._id: ${donorEntry.donor?._id || 'N/A'}`);
      console.log(`      - totalDonated: ₹${donorEntry.totalDonated}`);
      console.log(`      - populated: ${donorEntry.donor?.user ? 'YES' : 'NO'}`);
      if (donorEntry.donor?.user) {
        console.log(`      - name: ${donorEntry.donor.user.profile?.firstName || ''} ${donorEntry.donor.user.profile?.lastName || ''}`);
      }
    });

    // Filter out donors where the donor reference failed to populate
    // This can happen if donor accounts were deleted or references are broken
    const validDonors = ngo.donors.filter(d => d.donor && d.donor._id);

    console.log(`✅ Valid donors after filtering: ${validDonors.length}`);

    // Enhance donor data with Donor model information
    const enhancedDonors = await Promise.all(validDonors.map(async (donorEntry) => {
      try {
        // Get Donor model data for this user
        const donorModelData = await Donor.findOne({ user: donorEntry.donor._id })
          .select('donorType occupation employer incomeRange organizationName organizationSize industry preferences');

        return {
          ...donorEntry.toObject(),
          donorModelData: donorModelData || {}
        };
      } catch (error) {
        console.error(`Error fetching donor model data for user ${donorEntry.donor._id}:`, error);
        return {
          ...donorEntry.toObject(),
          donorModelData: {}
        };
      }
    }));

    console.log(`✅ Enhanced ${enhancedDonors.length} donors with professional information`);

    // Log detailed information about each enhanced donor for debugging
    enhancedDonors.forEach((donor, index) => {
      console.log(`📋 Enhanced Donor ${index + 1}:`, {
        name: `${donor.donor?.profile?.firstName} ${donor.donor?.profile?.lastName}`,
        phone: donor.donor?.profile?.phone,
        email: donor.donor?.email,
        location: donor.donor?.profile?.location,
        occupation: donor.donorModelData?.occupation,
        employer: donor.donorModelData?.employer,
        totalDonated: donor.totalDonated
      });
    });

    res.json(enhancedDonors);
  } catch (error) {
    console.error('❌ Get donors error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/ngo/donors/:donorId/profile
// @desc    Get specific donor's detailed profile
// @access  Private
router.get('/donors/:donorId/profile', auth, authorize('ngo'), async (req, res) => {
  try {
    const { donorId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(donorId)) {
      return res.status(400).json({ message: 'Invalid donor ID' });
    }

    // First verify that this NGO has received donations from this donor
    const ngo = await NGO.findOne({ user: req.user.id });
    if (!ngo) {
      return res.status(404).json({ message: 'NGO profile not found' });
    }

    // Check if this donor has donated to this NGO
    const donorRelationship = ngo.donors.find(
      d => d.donor.toString() === donorId
    );

    if (!donorRelationship) {
      return res.status(403).json({
        message: 'Access denied. This donor has not contributed to your organization.'
      });
    }

    // Fetch full donor profile with user information
    const donor = await Donor.findById(donorId)
      .populate('user', 'email profile')
      .select('-blockchain -aiProfile -engagement.challenges -verification'); // Exclude sensitive fields

    if (!donor) {
      return res.status(404).json({ message: 'Donor profile not found' });
    }

    console.log(`👤 NGO ${ngo.organizationName} accessed profile for donor ${donorId}`);

    // Return donor profile with limited sensitive information
    const profileData = {
      _id: donor._id,
      donorType: donor.donorType,
      occupation: donor.occupation,
      employer: donor.employer,
      incomeRange: donor.incomeRange,
      organizationName: donor.organizationName,
      organizationSize: donor.organizationSize,
      industry: donor.industry,
      preferences: donor.preferences,
      donationHistory: donor.donationHistory,
      totalDonations: donor.donationHistory.totalDonations,
      communication: donor.communication,
      user: {
        email: donor.user?.email,
        profile: donor.user?.profile
      }
    };

    res.json(profileData);
  } catch (error) {
    console.error('❌ Get donor profile error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/ngo/analytics
// @desc    Get NGO analytics
// @access  Private
router.get('/analytics', auth, authorize('ngo'), async (req, res) => {
  try {
    const { timeframe = '30d' } = req.query;

    const ngo = await NGO.findOne({ user: req.user.id });
    if (!ngo) {
      return res.status(404).json({ message: 'NGO profile not found' });
    }

    // Calculate date range
    const now = new Date();
    let startDate = new Date();

    switch (timeframe) {
      case '7d':
        startDate.setDate(now.getDate() - 7);
        break;
      case '30d':
        startDate.setDate(now.getDate() - 30);
        break;
      case '90d':
        startDate.setDate(now.getDate() - 90);
        break;
      case '1y':
        startDate.setFullYear(now.getFullYear() - 1);
        break;
      default:
        startDate.setDate(now.getDate() - 30);
    }

    // Get donations in timeframe
    const donations = await Donation.find({
      ngo: ngo._id,
      createdAt: { $gte: startDate },
      status: 'completed'
    });

    const analytics = {
      donations: {
        total: donations.reduce((sum, d) => sum + d.amount, 0),
        count: donations.length,
        average: donations.length > 0 ? donations.reduce((sum, d) => sum + d.amount, 0) / donations.length : 0,
        trend: [] // Would calculate daily/weekly trends
      },
      donors: {
        total: ngo.donors.length,
        active: donations.length,
        new: 0, // Would calculate new donors in timeframe
        retention: 0 // Would calculate retention rate
      },
      impact: ngo.analytics.impactMetrics,
      performance: ngo.analytics.performance
    };

    res.json(analytics);
  } catch (error) {
    console.error('Get analytics error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/ngo/dashboard
// @desc    Get NGO dashboard data
// @access  Private
router.get('/dashboard', auth, authorize('ngo'), async (req, res) => {
  try {
    const ngo = await NGO.findOne({ user: req.user.id }).populate('user', '-password');

    if (!ngo) {
      return res.status(404).json({ message: 'NGO profile not found' });
    }

    console.log(`\n📊 Fetching dashboard for NGO: ${ngo.organizationName} (ID: ${ngo._id})`);

    // Get donations for this NGO with donor information
    const donations = await Donation.find({ ngo: ngo._id, status: 'completed' })
      .populate('donor', 'user')
      .populate({
        path: 'donor',
        populate: {
          path: 'user',
          select: 'profile.firstName profile.lastName email'
        }
      })
      .sort({ createdAt: -1 }); // Sort by most recent first
    const totalDonations = donations.reduce((sum, d) => sum + d.amount, 0);
    const donorCount = new Set(donations.map(d => d.donor.toString())).size;

    // Get campaigns for this NGO
    const campaigns = await Campaign.find({ ngo: ngo._id });
    const activeCampaigns = campaigns.filter(c => c.status === 'active').length;

    console.log(`\n💰 REAL DATA (from Donation records):`);
    console.log(`   Total Amount: ₹${totalDonations}`);
    console.log(`   Donation Count: ${donations.length}`);
    console.log(`   Unique Donors: ${donorCount}`);
    console.log(`\n📝 STORED DATA (from NGO model):`);
    console.log(`   NGO.financials.totalReceived: ₹${ngo.financials.totalReceived}`);
    console.log(`   NGO.donors.length: ${ngo.donors.length}`);
    console.log(`\n🎯 MANUAL METRICS (set by NGO):`);
    console.log(`   Lives Impacted: ${ngo.analytics?.impactMetrics?.beneficiariesReached || 0}`);
    console.log(`   Projects Completed: ${ngo.analytics?.impactMetrics?.projectsCompleted || 0}`);
    console.log(`   Communities Served: ${ngo.analytics?.impactMetrics?.communitiesServed || 0}`);
    console.log(`   Campaigns: ${campaigns.length} (Active: ${activeCampaigns})`);

    // Log recent donations details
    console.log(`\n📋 RECENT DONATIONS (showing up to 10):`);
    if (donations.length > 0) {
      const recentDonations = donations.slice(0, 10);
      recentDonations.forEach((d, index) => {
        const donorName = d.donor?.user ?
          `${d.donor.user.profile?.firstName || ''} ${d.donor.user.profile?.lastName || ''}`.trim() :
          'Unknown';
        console.log(`   ${index + 1}. ${donorName} - ₹${d.amount} - ${new Date(d.createdAt).toLocaleString()}`);
        console.log(`      ID: ${d._id}, Status: ${d.status}`);
        console.log(`      Donor populated: ${!!d.donor}, User populated: ${!!d.donor?.user}`);
      });
    } else {
      console.log(`   No completed donations found`);
    }
    console.log(`\n`);

    // Calculate monthly growth
    const now = new Date();
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const lastMonthDonations = donations.filter(d => d.createdAt >= lastMonth && d.createdAt < thisMonth);
    const thisMonthDonations = donations.filter(d => d.createdAt >= thisMonth);

    const lastMonthTotal = lastMonthDonations.reduce((sum, d) => sum + d.amount, 0);
    const thisMonthTotal = thisMonthDonations.reduce((sum, d) => sum + d.amount, 0);

    const donationGrowth = lastMonthTotal > 0 ? ((thisMonthTotal - lastMonthTotal) / lastMonthTotal * 100) : 0;

    // Calculate donor growth
    const lastMonthDonors = new Set(lastMonthDonations.map(d => d.donor.toString())).size;
    const thisMonthDonors = new Set(thisMonthDonations.map(d => d.donor.toString())).size;
    const donorGrowth = lastMonthDonors > 0 ? ((thisMonthDonors - lastMonthDonors) / lastMonthDonors * 100) : 0;

    // Dashboard data
    const dashboardData = {
      organization: {
        id: ngo._id,
        name: ngo.organizationName,
        description: ngo.description,
        mission: ngo.mission,
        verification: ngo.verification,
        avatar: ngo.user?.profile?.avatar
      },
      stats: {
        totalDonations: {
          value: totalDonations,
          growth: donationGrowth >= 0 ? `+${donationGrowth.toFixed(1)}%` : `${donationGrowth.toFixed(1)}%`,
          count: donations.length
        },
        activeDonors: {
          value: donorCount,
          growth: donorGrowth >= 0 ? `+${donorGrowth.toFixed(1)}%` : `${donorGrowth.toFixed(1)}%`,
          thisMonth: thisMonthDonors,
          lastMonth: lastMonthDonors
        },
        livesImpacted: {
          value: ngo.analytics?.impactMetrics?.beneficiariesReached || 0,
          growth: '0%', // Manual update by NGO
          isManualMetric: true // Flag to indicate this is manually set
        },
        campaigns: {
          value: campaigns.length,
          growth: '0', // Count doesn't have percentage growth
          active: activeCampaigns
        }
      },
      fundingGoal: {
        target: ngo.settings?.fundraisingGoals?.annual || 100000,
        raised: totalDonations,
        percentage: ngo.settings?.fundraisingGoals?.annual ?
          Math.min((totalDonations / ngo.settings.fundraisingGoals.annual * 100), 100) : 0
      },
      impactAnalytics: ngo.analytics?.impactMetrics || {
        beneficiariesReached: 0,
        projectsCompleted: 0,
        communitiesServed: 0,
        volunteersEngaged: 0
      },
      recentDonations: donations.slice(0, 10), // Get first 10 (already sorted by most recent)
      performance: ngo.analytics?.performance || {
        donorRetentionRate: 0,
        projectSuccessRate: 0,
        fundUtilizationRate: 0,
        responseTime: 0
      }
    };

    res.json(dashboardData);
  } catch (error) {
    console.error('Get dashboard error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/ngo/donations
// @desc    Get NGO's donations with full donor information
// @access  Private
router.get('/donations', auth, authorize('ngo'), async (req, res) => {
  try {
    const { page = 1, limit = 20, status } = req.query;

    const ngo = await NGO.findOne({ user: req.user.id });
    if (!ngo) {
      return res.status(404).json({ message: 'NGO profile not found' });
    }

    // Build query
    const query = { ngo: ngo._id };
    if (status && status !== 'all') {
      query.status = status;
    }

    // Get donations with full donor information for transparency
    const donations = await Donation.find(query)
      .populate({
        path: 'donor',
        select: 'user donorType',
        populate: {
          path: 'user',
          select: 'profile.firstName profile.lastName email profile.avatar'
        }
      })
      .populate('campaign', 'title')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Donation.countDocuments(query);

    // Calculate stats
    const completedDonations = await Donation.find({ ...query, status: 'completed' });
    const stats = {
      total: completedDonations.reduce((sum, d) => sum + d.amount, 0),
      count: completedDonations.length,
      pending: await Donation.countDocuments({ ...query, status: 'pending' }),
      uniqueDonors: new Set(completedDonations.map(d => d.donor?.toString())).size
    };

    console.log(`📊 Fetched ${donations.length} donations for NGO ${ngo.organizationName}`);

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
    console.error('Get NGO donations error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/ngo/campaigns
// @desc    Get all campaigns for the logged in NGO
// @access  Private
router.get('/campaigns', auth, authorize('ngo'), async (req, res) => {
  try {
    const ngo = await NGO.findOne({ user: req.user.id });
    if (!ngo) {
      return res.status(404).json({ message: 'NGO profile not found' });
    }

    const campaigns = await Campaign.find({ ngo: ngo._id }).sort({ createdAt: -1 });
    res.json(campaigns);
  } catch (error) {
    console.error('Get NGO campaigns error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/ngo/campaigns
// @desc    Create new campaign
// @access  Private
router.post('/campaigns', auth, authorize('ngo'), [
  body('title').trim().isLength({ min: 1 }).withMessage('Title is required'),
  body('description').trim().isLength({ min: 10 }).withMessage('Description must be at least 10 characters'),
  body('targetAmount').isNumeric().withMessage('Target amount must be a number'),
  body('endDate').optional().isISO8601().withMessage('End date must be a valid date'),
], async (req, res) => {
  try {
    console.log('📥 Received campaign creation request:');
    console.log('Body:', req.body);

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('❌ Validation errors:', errors.array());
      return res.status(400).json({ errors: errors.array() });
    }

    const ngo = await NGO.findOne({ user: req.user.id });
    if (!ngo) {
      return res.status(404).json({ message: 'NGO profile not found' });
    }

    const { title, description, targetAmount, category, endDate } = req.body;

    // Create new campaign document
    const campaign = new Campaign({
      ngo: ngo._id,
      title,
      description,
      targetAmount: parseFloat(targetAmount),
      category: category || 'General',
      endDate: endDate ? new Date(endDate) : new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), // 90 days default
      status: 'active',
      raisedAmount: 0
    });

    await campaign.save();
    console.log('✅ Campaign created:', campaign._id);

    // Add campaign reference to NGO's projects array
    if (!ngo.projects) ngo.projects = [];
    ngo.projects.push(campaign._id);
    await ngo.save();
    console.log('✅ Campaign added to NGO projects');

    res.status(201).json({ message: 'Campaign created successfully', campaign });
  } catch (error) {
    console.error('❌ Create campaign error:', error);
    console.error('Error details:', error.message);
    console.error('Error stack:', error.stack);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/ngo/impact
// @desc    Update impact metrics
// @access  Private
router.put('/impact', auth, authorize('ngo'), [
  body('beneficiariesReached').optional().isNumeric(),
  body('projectsCompleted').optional().isNumeric(),
  body('communitiesServed').optional().isNumeric(),
  body('volunteersEngaged').optional().isNumeric(),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const ngo = await NGO.findOne({ user: req.user.id });
    if (!ngo) {
      return res.status(404).json({ message: 'NGO profile not found' });
    }

    // Update impact metrics
    if (!ngo.analytics) ngo.analytics = {};
    if (!ngo.analytics.impactMetrics) ngo.analytics.impactMetrics = {};

    Object.assign(ngo.analytics.impactMetrics, req.body);
    await ngo.save();

    res.json({ message: 'Impact metrics updated successfully', impactMetrics: ngo.analytics.impactMetrics });
  } catch (error) {
    console.error('Update impact error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/ngo/funding-goal
// @desc    Update NGO's annual funding goal
// @access  Private
router.put('/funding-goal', auth, authorize('ngo'), async (req, res) => {
  try {
    const { annualGoal } = req.body;

    if (!annualGoal || annualGoal <= 0) {
      return res.status(400).json({ message: 'Please provide a valid annual funding goal' });
    }

    const ngo = await NGO.findOne({ user: req.user.id });
    if (!ngo) {
      return res.status(404).json({ message: 'NGO profile not found' });
    }

    // Initialize settings object if it doesn't exist
    if (!ngo.settings) {
      ngo.settings = {};
    }
    if (!ngo.settings.fundraisingGoals) {
      ngo.settings.fundraisingGoals = {};
    }

    // Update the annual funding goal
    ngo.settings.fundraisingGoals.annual = annualGoal;
    await ngo.save();

    console.log(`✅ Updated funding goal for ${ngo.organizationName}: ₹${annualGoal.toLocaleString()}`);

    res.json({
      message: 'Funding goal updated successfully',
      newGoal: annualGoal
    });
  } catch (error) {
    console.error('Update funding goal error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/ngo/qr-code
// @desc    Upload QR code for payments
// @access  Private
router.post('/qr-code', auth, authorize('ngo'), async (req, res) => {
  try {
    console.log(`\n📱 POST /api/ngo/qr-code - User ID: ${req.user.id}`);

    const { qrCodeImage, paymentMethod, paymentDetails, instructions } = req.body;

    if (!qrCodeImage) {
      return res.status(400).json({ message: 'QR code image is required' });
    }

    const ngo = await NGO.findOne({ user: req.user.id });
    if (!ngo) {
      return res.status(404).json({ message: 'NGO profile not found' });
    }

    // Initialize settings if not exists
    if (!ngo.settings) ngo.settings = {};
    if (!ngo.settings.paymentQR) ngo.settings.paymentQR = {};

    // Update QR code information
    ngo.settings.paymentQR = {
      enabled: true,
      qrCodeImage: qrCodeImage,
      paymentMethod: paymentMethod || 'upi',
      paymentDetails: paymentDetails || {},
      instructions: instructions || '',
      uploadedAt: new Date(),
      isActive: true
    };

    await ngo.save();

    console.log(`✅ QR code uploaded for ${ngo.organizationName}`);

    res.json({
      message: 'QR code uploaded successfully',
      qrInfo: {
        enabled: ngo.settings.paymentQR.enabled,
        paymentMethod: ngo.settings.paymentQR.paymentMethod,
        uploadedAt: ngo.settings.paymentQR.uploadedAt
      }
    });
  } catch (error) {
    console.error('Upload QR code error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/ngo/qr-code
// @desc    Get QR code information
// @access  Private
router.get('/qr-code', auth, authorize('ngo'), async (req, res) => {
  try {
    console.log(`\n📱 GET /api/ngo/qr-code - User ID: ${req.user.id}`);

    const ngo = await NGO.findOne({ user: req.user.id });
    if (!ngo) {
      return res.status(404).json({ message: 'NGO profile not found' });
    }

    const qrInfo = ngo.settings?.paymentQR || {
      enabled: false,
      qrCodeImage: null,
      paymentMethod: 'upi',
      paymentDetails: {},
      instructions: '',
      isActive: false
    };

    res.json(qrInfo);
  } catch (error) {
    console.error('Get QR code error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/ngo/qr-code/toggle
// @desc    Enable/disable QR code payments
// @access  Private
router.put('/qr-code/toggle', auth, authorize('ngo'), async (req, res) => {
  try {
    console.log(`\n🔄 PUT /api/ngo/qr-code/toggle - User ID: ${req.user.id}`);

    const { enabled } = req.body;

    const ngo = await NGO.findOne({ user: req.user.id });
    if (!ngo) {
      return res.status(404).json({ message: 'NGO profile not found' });
    }

    if (!ngo.settings?.paymentQR?.qrCodeImage) {
      return res.status(400).json({ message: 'Please upload a QR code first' });
    }

    ngo.settings.paymentQR.enabled = enabled;
    ngo.settings.paymentQR.isActive = enabled;
    await ngo.save();

    console.log(`✅ QR code ${enabled ? 'enabled' : 'disabled'} for ${ngo.organizationName}`);

    res.json({
      message: `QR code payments ${enabled ? 'enabled' : 'disabled'}`,
      enabled: enabled
    });
  } catch (error) {
    console.error('Toggle QR code error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/ngo/material-donations
// @desc    Get material donations for NGO
// @access  Private
router.get('/material-donations', auth, authorize('ngo'), async (req, res) => {
  try {
    console.log(`\n📦 GET /api/ngo/material-donations - User ID: ${req.user.id}`);

    const ngo = await NGO.findOne({ user: req.user.id });
    if (!ngo) {
      return res.status(404).json({ message: 'NGO profile not found' });
    }

    const { status, page = 1, limit = 20 } = req.query;

    // Build query
    const query = { ngo: ngo._id };
    if (status && status !== 'all') {
      query.status = status;
    }

    // Import MaterialDonation model
    const MaterialDonation = require('../models/MaterialDonation');

    const donations = await MaterialDonation.find(query)
      .populate({
        path: 'donor',
        populate: {
          path: 'user',
          select: 'email profile.firstName profile.lastName'
        }
      })
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await MaterialDonation.countDocuments(query);

    console.log(`✅ Found ${donations.length} material donations for ${ngo.organizationName}`);

    res.json({
      donations,
      pagination: {
        page: parseInt(page),
        pages: Math.ceil(total / limit),
        total
      }
    });
  } catch (error) {
    console.error('Get material donations error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/ngo/:ngoId/qr-code
// @desc    Get public QR code for donations (for donors to view)
// @access  Public
router.get('/:ngoId/qr-code', async (req, res) => {
  try {
    console.log(`\n👁️ GET /api/ngo/${req.params.ngoId}/qr-code - Public access`);

    const ngo = await NGO.findById(req.params.ngoId).select('organizationName settings.paymentQR');
    if (!ngo) {
      return res.status(404).json({ message: 'NGO not found' });
    }

    const qrInfo = ngo.settings?.paymentQR;

    if (!qrInfo?.enabled || !qrInfo?.isActive || !qrInfo?.qrCodeImage) {
      return res.status(404).json({ message: 'QR code not available for this NGO' });
    }

    // Return public QR information (without sensitive payment details)
    res.json({
      organizationName: ngo.organizationName,
      qrCodeImage: qrInfo.qrCodeImage,
      paymentMethod: qrInfo.paymentMethod,
      instructions: qrInfo.instructions,
      enabled: qrInfo.enabled
    });
  } catch (error) {
    console.error('Get public QR code error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
