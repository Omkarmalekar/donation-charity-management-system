const express = require('express');
const { body, validationResult } = require('express-validator');
const mongoose = require('mongoose');
const { auth } = require('../middleware/auth');
const Review = require('../models/Review');
const NGO = require('../models/NGO');
const Donation = require('../models/Donation');
const User = require('../models/User');
const { sendEmail } = require('../services/emailService');

const router = express.Router();
// @route   POST /api/reviews
// @desc    Create a new review for an NGO
// @access  Private (Donor only)
router.post('/',
  auth,
  body('ngoId').isMongoId().withMessage('Valid NGO ID required'),
  body('ratings.overall').isFloat({ min: 1, max: 5 }).withMessage('Overall rating must be between 1 and 5'),
  body('review.title').isLength({ min: 5, max: 100 }).withMessage('Review title must be 5-100 characters'),
  body('review.content').isLength({ min: 10, max: 1000 }).withMessage('Review content must be 10-1000 characters'),
  async (req, res) => {
  try {
    const { ngoId, ratings, review, metadata = {} } = req.body;
    const donorId = req.user.id;

    console.log(`\n📝 Creating review for NGO ${ngoId} by donor ${donorId}`);

    // Check if NGO exists
    const ngo = await NGO.findById(ngoId);
    if (!ngo) {
      return res.status(404).json({ message: 'NGO not found' });
    }

    // Check if donor has already reviewed this NGO
    const existingReview = await Review.findOne({ donor: donorId, ngo: ngoId });
    if (existingReview) {
      return res.status(400).json({ message: 'You have already reviewed this NGO' });
    }

    // Check if donor has donated to this NGO (for verified donor status)
    const donations = await Donation.find({ 
      donor: donorId, 
      ngo: ngoId, 
      status: 'completed' 
    });

    const totalDonated = donations.reduce((sum, donation) => sum + donation.amount, 0);
    const isVerifiedDonor = donations.length > 0;

    // Set default ratings if not provided
    const finalRatings = {
      overall: ratings.overall,
      transparency: ratings.transparency || ratings.overall,
      impact: ratings.impact || ratings.overall,
      efficiency: ratings.efficiency || ratings.overall,
      communication: ratings.communication || ratings.overall
    };

    // Create the review
    const newReview = new Review({
      donor: donorId,
      ngo: ngoId,
      ratings: finalRatings,
      review: {
        title: review.title,
        content: review.content,
        pros: review.pros || [],
        cons: review.cons || [],
        wouldRecommend: review.wouldRecommend !== undefined ? review.wouldRecommend : true
      },
      metadata: {
        isAnonymous: metadata.isAnonymous || false,
        isVerifiedDonor,
        donationAmount: totalDonated,
        donationCount: donations.length
      }
    });

    await newReview.save();

    // Update NGO ratings
    const updatedRatings = await Review.calculateNGORatings(ngoId);
    await NGO.findByIdAndUpdate(ngoId, { rating: updatedRatings });

    // Populate the review for response
    const populatedReview = await Review.findById(newReview._id)
      .populate('donor', 'name profile.firstName profile.lastName email')
      .populate('ngo', 'organizationName user');

    console.log(`✅ Review created successfully with rating ${finalRatings.overall}/5`);

    // Send email notifications
    try {
      // Email to donor
      const donorUser = await User.findById(req.user.id);
      if (donorUser && donorUser.email) {
        await sendEmail(donorUser.email, 'reviewSubmitted', {
          donorName: `${donorUser.profile?.firstName || ''} ${donorUser.profile?.lastName || ''}`.trim() || 'Donor',
          ngoName: populatedReview.ngo.organizationName,
          reviewTitle: review.title,
          rating: ratings.overall,
          reviewContent: review.content
        });
        console.log('📧 Review confirmation email sent to donor');
      }

      // Email to NGO
      const ngoUser = await User.findById(populatedReview.ngo.user);
      if (ngoUser && ngoUser.email) {
        await sendEmail(ngoUser.email, 'newReviewReceived', {
          ngoName: populatedReview.ngo.organizationName,
          donorName: metadata.isAnonymous ? 'Anonymous' : `${donorUser.profile?.firstName || ''} ${donorUser.profile?.lastName || ''}`.trim(),
          reviewTitle: review.title,
          rating: ratings.overall,
          reviewContent: review.content
        });
        console.log('📧 New review email sent to NGO');
      }
    } catch (emailError) {
      console.error('⚠️ Email notification error:', emailError);
      // Don't fail the review submission if email fails
    }

    res.status(201).json({
      message: 'Review created successfully',
      review: populatedReview
    });

  } catch (error) {
    console.error('Create review error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/reviews/ngo/:ngoId
// @desc    Get all reviews for a specific NGO
// @access  Public
router.get('/ngo/:ngoId', async (req, res) => {
  try {
    const { ngoId } = req.params;
    const { page = 1, limit = 10, sortBy = 'createdAt', order = 'desc' } = req.query;

    console.log(`\n📖 Fetching reviews for NGO ${ngoId}`);

    // Build sort object
    const sortOrder = order === 'asc' ? 1 : -1;
    const sortObj = {};
    
    if (sortBy === 'rating') {
      sortObj['ratings.overall'] = sortOrder;
    } else if (sortBy === 'helpful') {
      sortObj['metadata.helpfulVotes'] = sortOrder;
    } else {
      sortObj[sortBy] = sortOrder;
    }

    const reviews = await Review.find({ 
      ngo: ngoId, 
      status: 'approved' 
    })
    .populate('donor', 'name profile.firstName profile.lastName profile.avatar')
    .sort(sortObj)
    .limit(limit * 1)
    .skip((page - 1) * limit);

    const total = await Review.countDocuments({ ngo: ngoId, status: 'approved' });

    // Calculate rating distribution
    const ratingDistribution = await Review.aggregate([
      { $match: { ngo: new mongoose.Types.ObjectId(ngoId), status: 'approved' } },
      { $group: { 
          _id: '$ratings.overall',
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: -1 } }
    ]);

    // Get average ratings
    const avgRatings = await Review.calculateNGORatings(ngoId);

    console.log(`✅ Found ${reviews.length} reviews for NGO`);

    res.json({
      reviews,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      },
      statistics: {
        averageRatings: avgRatings,
        ratingDistribution,
        totalReviews: total
      }
    });

  } catch (error) {
    console.error('Get NGO reviews error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/reviews/donor/:donorId
// @desc    Get all reviews by a specific donor
// @access  Private (Own reviews or Admin)
router.get('/donor/:donorId', auth, async (req, res) => {
  try {
    const { donorId } = req.params;
    const { page = 1, limit = 10 } = req.query;

    // Check if user is accessing their own reviews or is admin
    if (req.user.id !== donorId && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    console.log(`\n📖 Fetching reviews by donor ${donorId}`);

    const reviews = await Review.find({ donor: donorId })
      .populate('ngo', 'organizationName images.logo')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Review.countDocuments({ donor: donorId });

    console.log(`✅ Found ${reviews.length} reviews by donor`);

    res.json({
      reviews,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Get donor reviews error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/reviews/:reviewId
// @desc    Update a review
// @access  Private (Review owner only)
router.put('/:reviewId', auth, async (req, res) => {
  try {
    const { reviewId } = req.params;
    const updates = req.body;

    console.log(`\n✏️ Updating review ${reviewId}`);

    const review = await Review.findById(reviewId);
    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    // Check if user owns the review
    if (review.donor.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Update the review
    Object.keys(updates).forEach(key => {
      if (key === 'ratings' || key === 'review') {
        Object.assign(review[key], updates[key]);
      } else {
        review[key] = updates[key];
      }
    });

    await review.save();

    // Recalculate NGO ratings
    const updatedRatings = await Review.calculateNGORatings(review.ngo);
    await NGO.findByIdAndUpdate(review.ngo, { rating: updatedRatings });

    const populatedReview = await Review.findById(reviewId)
      .populate('donor', 'name profile.firstName profile.lastName')
      .populate('ngo', 'organizationName');

    console.log(`✅ Review updated successfully`);

    res.json({
      message: 'Review updated successfully',
      review: populatedReview
    });

  } catch (error) {
    console.error('Update review error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/reviews/:reviewId
// @desc    Delete a review
// @access  Private (Review owner or Admin)
router.delete('/:reviewId', auth, async (req, res) => {
  try {
    const { reviewId } = req.params;

    console.log(`\n🗑️ Deleting review ${reviewId}`);

    const review = await Review.findById(reviewId);
    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    // Check if user owns the review or is admin
    if (review.donor.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const ngoId = review.ngo;
    await Review.findByIdAndDelete(reviewId);

    // Recalculate NGO ratings
    const updatedRatings = await Review.calculateNGORatings(ngoId);
    await NGO.findByIdAndUpdate(ngoId, { rating: updatedRatings });

    console.log(`✅ Review deleted successfully`);

    res.json({ message: 'Review deleted successfully' });

  } catch (error) {
    console.error('Delete review error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/reviews/:reviewId/helpful
// @desc    Mark a review as helpful
// @access  Private
router.post('/:reviewId/helpful', auth, async (req, res) => {
  try {
    const { reviewId } = req.params;

    console.log(`\n👍 Marking review ${reviewId} as helpful`);

    const review = await Review.findById(reviewId);
    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    // Increment helpful votes
    review.metadata.helpfulVotes += 1;
    await review.save();

    console.log(`✅ Review marked as helpful (${review.metadata.helpfulVotes} votes)`);

    res.json({ 
      message: 'Review marked as helpful',
      helpfulVotes: review.metadata.helpfulVotes
    });

  } catch (error) {
    console.error('Mark review helpful error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
