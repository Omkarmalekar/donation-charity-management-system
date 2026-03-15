const express = require('express');
const { auth } = require('../middleware/auth');
const Donation = require('../models/Donation');
const Donor = require('../models/Donor');
const NGO = require('../models/NGO');

const router = express.Router();

// @route   GET /api/analytics/dashboard/:role
// @desc    Get dashboard analytics for specific role
// @access  Private
router.get('/dashboard/:role', auth, async (req, res) => {
  try {
    const { role } = req.params;
    
    if (role === 'donor') {
      const donor = await Donor.findOne({ user: req.user.id });
      if (!donor) {
        return res.status(404).json({ message: 'Donor profile not found' });
      }

      // Calculate donor dashboard metrics
      const donations = await Donation.find({ donor: donor._id, status: 'completed' });
      const thisMonth = new Date();
      thisMonth.setDate(1);
      thisMonth.setHours(0, 0, 0, 0);
      
      const monthlyDonations = donations.filter(d => d.createdAt >= thisMonth);
      
      const analytics = {
        totalDonated: donations.reduce((sum, d) => sum + d.amount, 0),
        totalDonations: donations.length,
        thisMonthTotal: monthlyDonations.reduce((sum, d) => sum + d.amount, 0),
        averageDonation: donations.length > 0 ? donations.reduce((sum, d) => sum + d.amount, 0) / donations.length : 0,
        impactScore: donor.impact.totalBeneficiaries || 0,
        engagementLevel: donor.engagement.level || 1,
        donationTrend: [] // Would calculate monthly trends
      };

      res.json(analytics);
    } else if (role === 'ngo') {
      const ngo = await NGO.findOne({ user: req.user.id });
      if (!ngo) {
        return res.status(404).json({ message: 'NGO profile not found' });
      }

      // Calculate NGO dashboard metrics
      const donations = await Donation.find({ ngo: ngo._id, status: 'completed' });
      const uniqueDonors = [...new Set(donations.map(d => d.donor.toString()))];
      
      const analytics = {
        totalReceived: donations.reduce((sum, d) => sum + d.amount, 0),
        totalDonations: donations.length,
        activeDonors: uniqueDonors.length,
        averageDonation: donations.length > 0 ? donations.reduce((sum, d) => sum + d.amount, 0) / donations.length : 0,
        impactMetrics: ngo.analytics.impactMetrics,
        verificationStatus: ngo.verification.status,
        fundingGoalProgress: ngo.financials.fundingGoal > 0 ? 
          (ngo.financials.totalReceived / ngo.financials.fundingGoal) * 100 : 0
      };

      res.json(analytics);
    } else {
      res.status(400).json({ message: 'Invalid role specified' });
    }
  } catch (error) {
    console.error('Get dashboard analytics error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/analytics/impact
// @desc    Get impact metrics
// @access  Private
router.get('/impact', auth, async (req, res) => {
  try {
    // Mock comprehensive impact data
    const impactData = {
      totalBeneficiaries: 50000,
      projectsCompleted: 125,
      communitiesServed: 45,
      environmentalImpact: {
        treesPlanted: 10000,
        carbonOffset: 5000,
        waterSaved: 100000
      },
      socialImpact: {
        childrenEducated: 15000,
        familiesFed: 8000,
        medicalTreatments: 3000
      },
      geographicReach: {
        countries: 12,
        states: 35,
        cities: 150
      }
    };

    res.json(impactData);
  } catch (error) {
    console.error('Get impact metrics error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
