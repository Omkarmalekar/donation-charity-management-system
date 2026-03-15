const express = require('express');
const mongoose = require('mongoose');
const { body, validationResult } = require('express-validator');
const Donor = require('../models/Donor');
const User = require('../models/User');
const NGO = require('../models/NGO');
const Donation = require('../models/Donation');
const Campaign = require('../models/Campaign');
const { auth } = require('../middleware/auth');
const { generateCertificate } = require('../utils/certificateGenerator');

const router = express.Router();

// @route   GET /api/donor/test
// @desc    Test donor routes
// @access  Public
router.get('/test', (req, res) => {
  res.json({ message: 'Donor routes are working!' });
});

// @route   GET /api/donor/profile/:userId
// @desc    Get donor profile by user ID (for admin)
// @access  Private
router.get('/profile/:userId', auth, async (req, res) => {
  try {
    const donor = await Donor.findOne({ user: req.params.userId })
      .populate('user', 'email profile createdAt isVerified');

    if (!donor) {
      return res.status(404).json({ message: 'Donor profile not found' });
    }

    res.json(donor);
  } catch (error) {
    console.error('Get donor profile error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/donor/ngos
// @desc    Get all NGOs for donors to browse
// @access  Private
router.get('/ngos', auth, async (req, res) => {
  try {
    const { category, verified, search, location, page = 1, limit = 12 } = req.query;

    // Build query
    const query = {};

    if (category) {
      query.categories = category;
    }

    if (verified === 'true') {
      query['verification.status'] = 'verified';
    }

    // Build $or conditions for search and location
    const orConditions = [];

    if (search) {
      orConditions.push(
        { organizationName: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { mission: { $regex: search, $options: 'i' } }
      );
    }

    if (location) {
      orConditions.push(
        { 'location.city': { $regex: location, $options: 'i' } },
        { 'location.state': { $regex: location, $options: 'i' } },
        { 'location.country': { $regex: location, $options: 'i' } }
      );
    }

    if (orConditions.length > 0) {
      query.$or = orConditions;
    }

    const ngos = await NGO.find(query)
      .populate('user', 'name email')
      .select('_id organizationName description mission categories location verification rating financials analytics contact images')
      .sort({ 'rating.overall': -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await NGO.countDocuments(query);

    res.json({
      ngos,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get NGOs error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/donor/ngos/:ngoId
// @desc    Get detailed NGO information
// @access  Private
router.get('/ngos/:ngoId', auth, async (req, res) => {
  try {
    console.log('📥 Fetching NGO details for ID:', req.params.ngoId);

    if (!mongoose.Types.ObjectId.isValid(req.params.ngoId)) {
      console.log('❌ Invalid NGO ID:', req.params.ngoId);
      return res.status(400).json({ message: 'Invalid NGO ID' });
    }

    const ngo = await NGO.findById(req.params.ngoId)
      .populate('user', 'name email');

    if (!ngo) {
      console.log('❌ NGO not found');
      return res.status(404).json({ message: 'NGO not found' });
    }

    console.log('✅ NGO found:', ngo.organizationName);

    // Get NGO's campaigns
    const campaigns = await Campaign.find({ ngo: ngo._id, status: 'active' })
      .sort({ createdAt: -1 })
      .limit(10);

    console.log('📊 Found campaigns:', campaigns.length);

    // Get recent donations to this NGO
    const recentDonations = await Donation.find({ ngo: ngo._id, status: 'completed' })
      .populate('donor', 'user')
      .sort({ createdAt: -1 })
      .limit(5);

    console.log('💰 Found donations:', recentDonations.length);

    // Calculate total donations
    const totalDonations = await Donation.aggregate([
      { $match: { ngo: new mongoose.Types.ObjectId(ngo._id.toString()), status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }
    ]);

    res.json({
      ngo,
      campaigns,
      recentDonations,
      stats: {
        totalDonations: totalDonations[0]?.total || 0,
        donationCount: totalDonations[0]?.count || 0,
        donorCount: ngo.donors?.length || 0
      }
    });
  } catch (error) {
    console.error('❌ Get NGO details error:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/donor/campaigns
// @desc    Get all active campaigns for donors to browse
// @access  Private
router.get('/campaigns', auth, async (req, res) => {
  try {
    const { category, ngoId, page = 1, limit = 12 } = req.query;

    const query = { status: 'active' };

    if (category) {
      query.category = category;
    }

    if (ngoId) {
      query.ngo = ngoId;
    }

    const campaigns = await Campaign.find(query)
      .populate('ngo', 'organizationName verification rating')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Campaign.countDocuments(query);

    res.json({
      campaigns,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get campaigns error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/donor/campaigns/:campaignId
// @desc    Get detailed campaign information
// @access  Private
router.get('/campaigns/:campaignId', auth, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.campaignId)) {
      return res.status(400).json({ message: 'Invalid Campaign ID' });
    }

    const campaign = await Campaign.findById(req.params.campaignId)
      .populate('ngo', 'organizationName description verification rating contact');

    if (!campaign) {
      return res.status(404).json({ message: 'Campaign not found' });
    }

    // Get donations to this campaign
    const donations = await Donation.find({
      project: campaign._id,
      status: 'completed'
    });

    const donorCount = new Set(donations.map(d => d.donor.toString())).size;

    res.json({
      campaign,
      stats: {
        donorCount,
        donationCount: donations.length,
        progress: campaign.targetAmount > 0 ?
          (campaign.raisedAmount / campaign.targetAmount * 100).toFixed(1) : 0
      }
    });
  } catch (error) {
    console.error('Get campaign details error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/donor/profile
// @desc    Get donor profile
// @access  Private
router.get('/profile', auth, async (req, res) => {
  try {
    const donor = await Donor.findOne({ user: req.user.id }).populate('user', '-password');

    if (!donor) {
      return res.status(404).json({ message: 'Donor profile not found' });
    }

    res.json(donor);
  } catch (error) {
    console.error('Get donor profile error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// NOTE: Removed duplicate PUT /profile route - using the comprehensive one below that handles both User and Donor data

// @route   GET /api/donor/donations
// @desc    Get donor's donation history with full transparency
// @access  Private
router.get('/donations', auth, async (req, res) => {
  try {
    const { page = 1, limit = 10, status, dateFrom, dateTo } = req.query;

    const donor = await Donor.findOne({ user: req.user.id });
    if (!donor) {
      return res.status(404).json({ message: 'Donor profile not found' });
    }

    // Build query
    const query = { donor: donor._id };

    if (status && status !== 'all') {
      query.status = status;
    }

    if (dateFrom || dateTo) {
      query.createdAt = {};
      if (dateFrom) query.createdAt.$gte = new Date(dateFrom);
      if (dateTo) query.createdAt.$lte = new Date(dateTo);
    }

    // Get donations with pagination and full details for transparency
    const donations = await Donation.find(query)
      .populate('ngo', 'organizationName categories location verification')
      .populate('campaign', 'title description')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    // Calculate stats
    const stats = {
      total: donor.donationHistory.totalDonated,
      count: donor.donationHistory.totalDonations,
      average: donor.donationHistory.averageDonation,
      thisMonth: 0,
      thisYear: 0,
    };

    // Calculate this month and year totals
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfYear = new Date(now.getFullYear(), 0, 1);

    const monthlyDonations = await Donation.find({
      donor: donor._id,
      createdAt: { $gte: startOfMonth },
      status: 'completed'
    });

    const yearlyDonations = await Donation.find({
      donor: donor._id,
      createdAt: { $gte: startOfYear },
      status: 'completed'
    });

    stats.thisMonth = monthlyDonations.reduce((sum, d) => sum + d.amount, 0);
    stats.thisYear = yearlyDonations.reduce((sum, d) => sum + d.amount, 0);

    res.json({
      donations,
      stats,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: await Donation.countDocuments(query),
      },
    });
  } catch (error) {
    console.error('Get donations error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/donor/recommendations
// @desc    Get AI-powered NGO recommendations
// @access  Private
router.get('/recommendations', auth, async (req, res) => {
  try {
    const donor = await Donor.findOne({ user: req.user.id }).populate('user');
    if (!donor) {
      return res.status(404).json({ message: 'Donor profile not found' });
    }

    // Get simple NGO recommendations (simplified without AI service)
    const recommendations = await NGO.find({ 'verification.status': 'verified' })
      .limit(5)
      .select('organizationName description categories location rating financials analytics');

    // Update donor's AI profile with new recommendations (simplified)
    if (!donor.aiProfile) donor.aiProfile = {};
    donor.aiProfile.recommendedNGOs = recommendations.map(rec => ({
      ngo: rec.ngo._id,
      matchScore: rec.matchScore,
      reasons: rec.reasons,
      generatedAt: new Date(),
    }));

    await donor.save();

    res.json(recommendations);
  } catch (error) {
    console.error('Get recommendations error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/donor/impact
// @desc    Get donor's impact metrics
// @access  Private
router.get('/impact', auth, async (req, res) => {
  try {
    const donor = await Donor.findOne({ user: req.user.id });
    if (!donor) {
      return res.status(404).json({ message: 'Donor profile not found' });
    }

    // Calculate simple impact metrics (simplified without impact service)
    const donations = await Donation.find({ donor: donor._id, status: 'completed' });
    const impactMetrics = {
      totalBeneficiaries: donations.reduce((sum, d) => sum + (d.impactMetrics?.beneficiariesReached || 0), 0),
      projectsSupported: donations.length,
      communitiesHelped: new Set(donations.map(d => d.ngo)).size,
      totalDonated: donations.reduce((sum, d) => sum + d.amount, 0)
    };

    // Update donor's impact data
    if (!donor.impact) donor.impact = {};
    Object.assign(donor.impact, impactMetrics);
    await donor.save();

    res.json(impactMetrics);
  } catch (error) {
    console.error('Get impact metrics error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/donor/preferences
// @desc    Update donor preferences
// @access  Private
router.put('/preferences', auth, [
  body('causes').optional().isArray(),
  body('donationStyle').optional().isIn(['one-time', 'recurring', 'project-based', 'emergency-response']),
  body('frequency').optional().isIn(['weekly', 'monthly', 'quarterly', 'annually', 'as-needed']),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const donor = await Donor.findOne({ user: req.user.id });
    if (!donor) {
      return res.status(404).json({ message: 'Donor profile not found' });
    }

    // Update preferences
    if (req.body.causes) {
      donor.preferences.causes = req.body.causes.map(cause => ({
        category: cause.category,
        priority: cause.priority || 5,
      }));
    }

    if (req.body.donationStyle) {
      donor.preferences.donationStyle = req.body.donationStyle;
    }

    if (req.body.frequency) {
      donor.preferences.frequency = req.body.frequency;
    }

    if (req.body.preferredAmount) {
      donor.preferences.preferredAmount = req.body.preferredAmount;
    }

    if (req.body.geography) {
      donor.preferences.geography = req.body.geography;
    }

    await donor.save();

    res.json({ message: 'Preferences updated successfully', preferences: donor.preferences });
  } catch (error) {
    console.error('Update preferences error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/donor/engagement
// @desc    Get donor engagement data and AI insights
// @access  Private
router.get('/engagement', auth, async (req, res) => {
  try {
    const donor = await Donor.findOne({ user: req.user.id });
    if (!donor) {
      return res.status(404).json({ message: 'Donor profile not found' });
    }

    // Get recent donations for engagement calculation
    const recentDonations = await Donation.find({
      donor: donor._id,
      createdAt: { $gte: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000) }, // Last 90 days
    }).sort({ createdAt: -1 });

    // Calculate engagement metrics
    const engagementMetrics = {
      donationFrequency: recentDonations.length,
      averageGap: 0,
      consistencyScore: 0,
      growthTrend: 0,
    };

    if (recentDonations.length > 1) {
      const gaps = [];
      for (let i = 1; i < recentDonations.length; i++) {
        const gap = (recentDonations[i - 1].createdAt - recentDonations[i].createdAt) / (1000 * 60 * 60 * 24);
        gaps.push(gap);
      }
      engagementMetrics.averageGap = gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length;

      // Calculate consistency (lower variance = higher consistency)
      const avgGap = engagementMetrics.averageGap;
      const variance = gaps.reduce((sum, gap) => sum + Math.pow(gap - avgGap, 2), 0) / gaps.length;
      engagementMetrics.consistencyScore = Math.max(0, 100 - variance);
    }

    // AI insights and predictions
    const aiInsights = {
      givingPersonality: donor.aiProfile.givingPersonality,
      nextDonationPrediction: donor.aiProfile.nextDonationPrediction,
      optimizationSuggestions: [
        'Consider setting up a recurring donation to increase your impact',
        'Your giving pattern suggests you prefer education causes - we found 3 new matches',
        'You could save on fees by bundling smaller donations into larger ones',
      ],
    };

    res.json({
      engagement: donor.engagement,
      metrics: engagementMetrics,
      aiInsights,
    });
  } catch (error) {
    console.error('Get engagement data error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/donor/badges/claim
// @desc    Claim a badge for the donor
// @access  Private
router.post('/badges/claim', auth, [
  body('badgeName').notEmpty().trim(),
  body('criteria').notEmpty().trim(),
], async (req, res) => {
  try {
    const { badgeName, criteria } = req.body;

    const donor = await Donor.findOne({ user: req.user.id });
    if (!donor) {
      return res.status(404).json({ message: 'Donor profile not found' });
    }

    // Check if badge already exists
    const existingBadge = donor.engagement.badges.find(b => b.name === badgeName);
    if (existingBadge) {
      return res.status(400).json({ message: 'Badge already earned' });
    }

    // Add badge
    await donor.addBadge({
      name: badgeName,
      description: criteria,
      icon: `badge-${badgeName.toLowerCase().replace(/\s+/g, '-')}`,
    });

    // Add engagement points
    await donor.addEngagementPoints(100, `Earned ${badgeName} badge`);

    // Emit socket event for real-time notification
    if (req.io) {
      req.io.to(`user-${req.user.id}`).emit('badge-earned', {
        badge: badgeName,
        points: 100,
      });
    }

    res.json({
      message: 'Badge earned successfully!',
      badge: donor.engagement.badges[donor.engagement.badges.length - 1],
      newPoints: donor.engagement.points,
      newLevel: donor.engagement.level,
    });
  } catch (error) {
    console.error('Claim badge error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/donor/news-feed
// @desc    Get latest campaigns and updates for ticker/carousel
// @access  Private
router.get('/news-feed', auth, async (req, res) => {
  try {
    const campaigns = await Campaign.find({ status: 'active' })
      .populate('ngo', 'organizationName images')
      .sort({ createdAt: -1 })
      .limit(6);

    const allCampaigns = await Campaign.find({ status: 'active' })
      .populate('ngo', 'organizationName');

    let updates = [];
    allCampaigns.forEach(c => {
      if (c.updates && c.updates.length > 0) {
        c.updates.forEach(u => {
          updates.push({
            _id: u._id,
            title: u.title,
            content: u.content,
            postedAt: u.postedAt,
            ngoName: c.ngo.organizationName,
            campaignTitle: c.title,
            campaignId: c._id,
            ngoId: c.ngo._id,
            image: u.images?.[0] || c.images?.[0]?.url
          });
        });
      }
    });

    updates.sort((a, b) => new Date(b.postedAt) - new Date(a.postedAt));
    updates = updates.slice(0, 8);

    res.json({ campaigns, updates });
  } catch (error) {
    console.error('Get news feed error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/donor/leaderboard
// @desc    Get donor leaderboard
// @access  Private
router.get('/leaderboard', auth, async (req, res) => {
  try {
    const { type = 'points', timeframe = 'all' } = req.query;

    let sortField = 'engagement.points';
    if (type === 'donations') sortField = 'donationHistory.totalDonated';
    if (type === 'impact') sortField = 'impact.totalBeneficiaries';

    // Build date filter for timeframe
    let dateFilter = {};
    if (timeframe !== 'all') {
      const now = new Date();
      if (timeframe === 'month') {
        dateFilter = { updatedAt: { $gte: new Date(now.getFullYear(), now.getMonth(), 1) } };
      } else if (timeframe === 'year') {
        dateFilter = { updatedAt: { $gte: new Date(now.getFullYear(), 0, 1) } };
      }
    }

    const leaderboard = await Donor.find(dateFilter)
      .populate('user', 'profile.firstName profile.lastName profile.avatar')
      .sort({ [sortField]: -1 })
      .limit(50)
      .select('user engagement donationHistory impact');

    // Find current user's rank
    const currentDonor = await Donor.findOne({ user: req.user.id });
    const currentUserRank = await Donor.countDocuments({
      ...dateFilter,
      [sortField]: { $gt: currentDonor[sortField.split('.')[0]][sortField.split('.')[1]] }
    }) + 1;

    res.json({
      leaderboard: leaderboard.map((donor, index) => ({
        rank: index + 1,
        user: donor.user,
        score: sortField.split('.').reduce((obj, key) => obj[key], donor),
        badges: donor.engagement.badges.length,
        level: donor.engagement.level,
      })),
      currentUserRank,
      totalParticipants: await Donor.countDocuments(dateFilter),
    });
  } catch (error) {
    console.error('Get leaderboard error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/donor/dashboard
// @desc    Get donor dashboard data
// @access  Private
router.get('/dashboard', auth, async (req, res) => {
  try {
    let donor = await Donor.findOne({ user: req.user.id }).populate('user', '-password');

    // If donor profile doesn't exist, create one
    if (!donor) {
      console.log('Creating donor profile for user:', req.user.id);
      donor = new Donor({
        user: req.user.id,
        donorType: 'individual',
        preferences: {
          categories: [],
          communicationFrequency: 'monthly'
        },
        engagement: {
          points: 0,
          level: 1,
          badges: [],
          streaks: { current: 0, longest: 0 }
        }
      });
      await donor.save();

      // Populate the user data
      donor = await Donor.findById(donor._id).populate('user', '-password');
    }

    // Get donations for this donor
    const donations = await Donation.find({ donor: donor._id }).populate('ngo', 'organizationName');
    const totalDonated = donations.reduce((sum, d) => sum + d.amount, 0);
    const ngoCount = new Set(donations.filter(d => d.ngo).map(d => d.ngo._id.toString())).size;

    // Calculate monthly growth
    const now = new Date();
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const lastMonthDonations = donations.filter(d => d.createdAt >= lastMonth && d.createdAt < thisMonth);
    const thisMonthDonations = donations.filter(d => d.createdAt >= thisMonth);

    const lastMonthTotal = lastMonthDonations.reduce((sum, d) => sum + d.amount, 0);
    const thisMonthTotal = thisMonthDonations.reduce((sum, d) => sum + d.amount, 0);

    const donationGrowth = lastMonthTotal > 0 ? ((thisMonthTotal - lastMonthTotal) / lastMonthTotal * 100) : 0;

    // Get AI recommendations
    const recommendedNGOs = await NGO.find({ 'verification.status': 'verified' })
      .limit(5)
      .select('organizationName description categories location rating financials analytics');

    // Calculate impact metrics
    const totalBeneficiaries = donations.reduce((sum, d) => {
      return sum + (d.impactMetrics?.beneficiariesReached || 0);
    }, 0);

    // Dashboard data
    const dashboardData = {
      profile: {
        name: `${donor.user.profile.firstName} ${donor.user.profile.lastName}`,
        email: donor.user.email,
        donorType: donor.donorType,
        avatar: donor.user.profile.avatar,
        memberSince: donor.createdAt
      },
      stats: {
        totalDonated: {
          value: totalDonated,
          growth: donationGrowth.toFixed(1)
        },
        ngoSupported: {
          value: ngoCount,
          growth: '+2' // Would calculate actual growth
        },
        livesImpacted: {
          value: totalBeneficiaries,
          growth: '+15%' // Would calculate actual growth
        },
        donationCount: {
          value: donations.length,
          growth: '+5' // Would calculate actual growth
        }
      },
      engagement: {
        points: donor.engagement?.points || 0,
        level: donor.engagement?.level || 1,
        badges: donor.engagement?.badges || [],
        streaks: donor.engagement?.streaks || { current: 0, longest: 0 }
      },
      recentDonations: donations.slice(-5).reverse()
        .filter(d => d.ngo) // Filter out donations without NGO data
        .map(d => ({
          id: d._id,
          amount: d.amount,
          ngoName: d.ngo.organizationName,
          date: d.createdAt,
          status: d.status,
          category: d.category
        })),
      recommendedNGOs: recommendedNGOs.map(ngo => ({
        id: ngo._id,
        name: ngo.organizationName,
        description: ngo.description,
        categories: ngo.categories,
        location: `${ngo.location?.city || ''}, ${ngo.location?.country || ''}`.replace(/^,\s*|,\s*$/g, ''),
        rating: ngo.rating?.overall || 0,
        totalDonations: ngo.financials?.totalReceived || 0,
        beneficiaries: ngo.analytics?.impactMetrics?.beneficiariesReached || 0,
        matchScore: Math.floor(Math.random() * 30) + 70, // Would use AI matching
        impactScore: Math.floor(Math.random() * 30) + 70
      })),
      impactMetrics: {
        totalImpact: totalBeneficiaries,
        projectsSupported: donations.filter(d => d.status === 'completed').length,
        averageDonation: donations.length > 0 ? totalDonated / donations.length : 0,
        donationFrequency: 'Monthly' // Would calculate based on donation pattern
      },
      activities: donations.slice(-10).reverse()
        .filter(d => d.ngo) // Filter out donations without NGO data
        .map(d => ({
          id: d._id,
          type: 'donation',
          title: `Donated to ${d.ngo.organizationName}`,
          description: d.publicMessage || `${d.type === 'recurring' ? 'Recurring' : 'One-time'} donation`,
          amount: d.amount,
          date: d.createdAt,
          status: d.status,
          ngoId: d.ngo._id,
          ngoName: d.ngo.organizationName,
          paymentMethod: d.payment?.method,
          transactionId: d.payment?.transactionId,
          icon: '💝'
        }))
    };

    res.json(dashboardData);
  } catch (error) {
    console.error('Get donor dashboard error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/donor/profile
// @desc    Get donor profile data
// @access  Private
router.get('/profile', auth, async (req, res) => {
  try {
    console.log(`\n👤 GET /api/donor/profile - User ID: ${req.user.id}`);

    // Get user data with profile
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Get donor-specific data
    const donor = await Donor.findOne({ user: req.user.id });
    if (!donor) {
      return res.status(404).json({ message: 'Donor profile not found' });
    }

    console.log(`✅ Found profile for: ${user.profile?.firstName} ${user.profile?.lastName}`);

    res.json({
      user: {
        email: user.email,
        profile: user.profile || {}
      },
      donor: {
        donorType: donor.donorType,
        occupation: donor.occupation,
        employer: donor.employer,
        incomeRange: donor.incomeRange,
        organizationName: donor.organizationName,
        organizationSize: donor.organizationSize,
        industry: donor.industry,
        preferences: donor.preferences || {}
      }
    });
  } catch (error) {
    console.error('Get donor profile error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/donor/profile
// @desc    Update donor profile data (comprehensive - handles both User and Donor data)
// @access  Private
router.put('/profile', auth, async (req, res) => {
  try {
    console.log(`\n✏️ PUT /api/donor/profile - User ID: ${req.user.id}`);
    console.log('📨 Request body received:', req.body);
    console.log('📱 UserProfile in request:', req.body.userProfile);
    console.log('📞 Phone in userProfile:', req.body.userProfile?.phone);

    const { userProfile, donorProfile } = req.body;

    // Update user profile
    if (userProfile) {
      const user = await User.findById(req.user.id);
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      // Update user profile fields
      if (!user.profile) user.profile = {};

      console.log('📝 Updating user profile with data:', userProfile);
      console.log('📝 Current profile before update:', user.profile);

      // Handle nested location object properly
      if (userProfile.location) {
        if (!user.profile.location) user.profile.location = {};
        Object.assign(user.profile.location, userProfile.location);
        delete userProfile.location; // Remove from userProfile to avoid overwriting
      }

      // Update other profile fields
      Object.assign(user.profile, userProfile);
      await user.save();

      console.log(`✅ Updated user profile for: ${user.profile.firstName} ${user.profile.lastName}`);
      console.log('📝 Profile after update:', user.profile);
    }

    // Update donor-specific data
    if (donorProfile) {
      const donor = await Donor.findOne({ user: req.user.id });
      if (!donor) {
        return res.status(404).json({ message: 'Donor profile not found' });
      }

      // Update donor fields
      Object.assign(donor, donorProfile);
      await donor.save();

      console.log(`✅ Updated donor profile - Type: ${donor.donorType}, Occupation: ${donor.occupation}`);
    }

    res.json({
      message: 'Profile updated successfully'
    });
  } catch (error) {
    console.error('Update donor profile error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/donor/debug-profile
// @desc    Debug donor profile data (temporary endpoint)
// @access  Private
router.get('/debug-profile', auth, async (req, res) => {
  try {
    console.log(`\n🔍 DEBUG /api/donor/debug-profile - User ID: ${req.user.id}`);

    // Get user data
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      console.log('❌ User not found');
      return res.status(404).json({ message: 'User not found' });
    }

    console.log('👤 User data:', JSON.stringify(user, null, 2));

    // Get donor data
    const donor = await Donor.findOne({ user: req.user.id });
    if (!donor) {
      console.log('❌ Donor profile not found');
    } else {
      console.log('🎯 Donor data:', JSON.stringify(donor, null, 2));
    }

    const debugInfo = {
      userId: req.user.id,
      userExists: !!user,
      donorExists: !!donor,
      userPhone: user?.profile?.phone || 'NOT SET',
      userLocation: user?.profile?.location || 'NOT SET',
      donorOccupation: donor?.occupation || 'NOT SET',
      fullUserProfile: user?.profile
    };

    console.log('🔍 Debug summary:', debugInfo);

    res.json({
      user: user,
      donor: donor,
      debug: debugInfo
    });
  } catch (error) {
    console.error('❌ Debug profile error:', error);
    res.status(500).json({
      message: 'Server error',
      error: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// @route   GET /api/donor/certificates/:milestone
// @desc    Download a donor's certificate
// @access  Private
router.get('/certificates/:milestone', auth, async (req, res) => {
  try {
    const donor = await Donor.findOne({ user: req.user.id }).populate('user');
    if (!donor) {
      return res.status(404).json({ message: 'Donor profile not found' });
    }

    // Check if donor has earned this milestone
    const milestoneName = req.params.milestone;
    const badge = donor.engagement.badges.find(b => b.name === milestoneName);

    if (!badge && donor.donationHistory.totalDonations < 3) {
      return res.status(403).json({ message: 'Milestone not yet achieved' });
    }

    const donorName = `${donor.user?.profile?.firstName || ''} ${donor.user?.profile?.lastName || ''}`.trim() || 'Valued Donor';
    const date = badge ? new Date(badge.earnedAt).toLocaleDateString() : new Date().toLocaleDateString();

    const pdfBuffer = await generateCertificate({
      donorName,
      date,
      milestoneName
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=Certificate_${milestoneName.replace(/\s+/g, '_')}.pdf`);
    res.send(pdfBuffer);
  } catch (error) {
    console.error('Download certificate error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
