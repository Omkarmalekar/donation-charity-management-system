const express = require('express');
const NGO = require('../models/NGO');
const User = require('../models/User');

const router = express.Router();

// @route   GET /api/public/ngos
// @desc    Get public NGO directory (no auth required)
// @access  Public
router.get('/ngos', async (req, res) => {
  try {
    const { 
      category, 
      verified, 
      search, 
      location, 
      page = 1, 
      limit = 12 
    } = req.query;

    // Build query
    let query = {};
    
    // Show verified and pending NGOs (for testing, exclude only rejected)
    if (verified === 'true') {
      query['verification.status'] = { $in: ['verified', 'pending'] };
    }

    // Filter by category
    if (category) {
      query.categories = { $in: [category] };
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

    // Execute query with pagination
    const ngos = await NGO.find(query)
      .populate('user', 'profile.avatar')
      .select(`
        organizationName 
        description 
        mission 
        categories 
        location 
        verification.status 
        financials.totalReceived 
        analytics.impactMetrics 
        rating.overall 
        rating.count
        contact.website
        contact.phone
        contact.email
      `)
      .sort({ 'rating.overall': -1, 'financials.totalReceived': -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    // Get total count for pagination
    const total = await NGO.countDocuments(query);

    // Transform data for frontend
    const transformedNGOs = ngos.map(ngo => ({
      id: ngo._id,
      name: ngo.organizationName,
      description: ngo.description,
      mission: ngo.mission,
      categories: ngo.categories,
      location: `${ngo.location?.city || ''}, ${ngo.location?.state || ''}, ${ngo.location?.country || ''}`.replace(/^,\s*|,\s*$/g, ''),
      rating: ngo.rating?.overall || 0,
      ratingCount: ngo.rating?.count || 0,
      totalDonations: ngo.financials?.totalReceived || 0,
      beneficiaries: ngo.analytics?.impactMetrics?.beneficiariesReached || 0,
      verified: ngo.verification?.status === 'verified',
      verificationStatus: ngo.verification?.status || 'pending',
      impactScore: ngo.analytics?.impactMetrics?.impactScore || 0,
      website: ngo.contact?.website,
      avatar: ngo.user?.profile?.avatar,
      images: {
        logo: ngo.images?.logo,
        coverImage: ngo.images?.coverImage
      },
    }));

    res.json({
      ngos: transformedNGOs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
      filters: {
        categories: await NGO.distinct('categories', { 'verification.status': 'verified' }),
        locations: await NGO.distinct('location.country', { 'verification.status': 'verified' }),
      }
    });

  } catch (error) {
    console.error('Get NGO directory error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/public/stats
// @desc    Get public platform statistics
// @access  Public
router.get('/stats', async (req, res) => {
  try {
    const [ngoCount, totalDonations, totalBeneficiaries] = await Promise.all([
      NGO.countDocuments({ 'verification.status': 'verified' }),
      NGO.aggregate([
        { $match: { 'verification.status': 'verified' } },
        { $group: { _id: null, total: { $sum: '$financials.totalReceived' } } }
      ]),
      NGO.aggregate([
        { $match: { 'verification.status': 'verified' } },
        { $group: { _id: null, total: { $sum: '$analytics.impactMetrics.beneficiariesReached' } } }
      ])
    ]);

    res.json({
      verifiedNGOs: ngoCount,
      totalDonations: totalDonations[0]?.total || 0,
      totalBeneficiaries: totalBeneficiaries[0]?.total || 0,
      totalDonors: 15000, // This would need to be calculated from actual donor data
    });

  } catch (error) {
    console.error('Get platform stats error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
