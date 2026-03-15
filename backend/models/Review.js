const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  donor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  ngo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'NGO',
    required: true
  },
  donation: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Donation',
    required: false // Optional - review can be independent of donation
  },
  ratings: {
    overall: {
      type: Number,
      required: true,
      min: 1,
      max: 5
    },
    transparency: {
      type: Number,
      min: 1,
      max: 5,
      default: function() { return this.ratings.overall; }
    },
    impact: {
      type: Number,
      min: 1,
      max: 5,
      default: function() { return this.ratings.overall; }
    },
    efficiency: {
      type: Number,
      min: 1,
      max: 5,
      default: function() { return this.ratings.overall; }
    },
    communication: {
      type: Number,
      min: 1,
      max: 5,
      default: function() { return this.ratings.overall; }
    }
  },
  review: {
    title: {
      type: String,
      required: true,
      maxlength: 100
    },
    content: {
      type: String,
      required: true,
      maxlength: 1000
    },
    pros: [String], // What the donor liked
    cons: [String], // Areas for improvement
    wouldRecommend: {
      type: Boolean,
      default: true
    }
  },
  metadata: {
    isAnonymous: {
      type: Boolean,
      default: false
    },
    isVerifiedDonor: {
      type: Boolean,
      default: false // Set to true if donor has actually donated
    },
    donationAmount: Number, // Total amount donated by this donor to this NGO
    donationCount: Number, // Number of donations made by this donor to this NGO
    helpfulVotes: {
      type: Number,
      default: 0
    },
    reportedCount: {
      type: Number,
      default: 0
    }
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'flagged'],
    default: 'approved' // Auto-approve for now, can add moderation later
  },
  moderatorNotes: String,
  responses: [{
    from: {
      type: String,
      enum: ['ngo', 'admin'],
      required: true
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    content: {
      type: String,
      required: true,
      maxlength: 500
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }]
}, {
  timestamps: true
});

// Indexes for better query performance
reviewSchema.index({ ngo: 1, status: 1 });
reviewSchema.index({ donor: 1, ngo: 1 }, { unique: true }); // One review per donor per NGO
reviewSchema.index({ 'ratings.overall': -1 });
reviewSchema.index({ createdAt: -1 });

// Virtual for average rating calculation
reviewSchema.virtual('averageRating').get(function() {
  const ratings = this.ratings;
  const sum = ratings.transparency + ratings.impact + ratings.efficiency + ratings.communication;
  return (sum / 4).toFixed(1);
});

// Method to check if review is helpful
reviewSchema.methods.isHelpful = function() {
  return this.metadata.helpfulVotes > 0;
};

// Static method to calculate NGO ratings
reviewSchema.statics.calculateNGORatings = async function(ngoId) {
  const reviews = await this.find({ ngo: ngoId, status: 'approved' });
  
  if (reviews.length === 0) {
    return {
      overall: 0,
      transparency: 0,
      impact: 0,
      efficiency: 0,
      communication: 0,
      totalReviews: 0
    };
  }

  const totals = reviews.reduce((acc, review) => {
    acc.overall += review.ratings.overall;
    acc.transparency += review.ratings.transparency;
    acc.impact += review.ratings.impact;
    acc.efficiency += review.ratings.efficiency;
    acc.communication += review.ratings.communication;
    return acc;
  }, {
    overall: 0,
    transparency: 0,
    impact: 0,
    efficiency: 0,
    communication: 0
  });

  const count = reviews.length;
  
  return {
    overall: Number((totals.overall / count).toFixed(1)),
    transparency: Number((totals.transparency / count).toFixed(1)),
    impact: Number((totals.impact / count).toFixed(1)),
    efficiency: Number((totals.efficiency / count).toFixed(1)),
    communication: Number((totals.communication / count).toFixed(1)),
    totalReviews: count
  };
};

module.exports = mongoose.model('Review', reviewSchema);
