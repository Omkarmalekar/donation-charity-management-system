const mongoose = require('mongoose');

const ngoSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  organizationName: {
    type: String,
    required: true,
    trim: true
  },
  registrationNumber: {
    type: String,
    required: true,
    unique: true
  },
  taxId: String,
  establishedYear: Number,
  description: {
    type: String,
    required: true,
    maxlength: 2000
  },
  mission: {
    type: String,
    required: true,
    maxlength: 500
  },
  vision: {
    type: String,
    maxlength: 500
  },
  categories: [{
    type: String,
    enum: [
      'Education', 'Healthcare', 'Environment', 'Poverty Alleviation',
      'Human Rights', 'Animal Welfare', 'Disaster Relief', 'Arts & Culture',
      'Technology', 'Sports', 'Women Empowerment', 'Child Welfare',
      'Elderly Care', 'Mental Health', 'Food Security', 'Clean Water',
      'Renewable Energy', 'Community Development'
    ]
  }],
  location: {
    address: String,
    city: String,
    state: String,
    country: String,
    zipCode: String
  },
  contact: {
    phone: String,
    email: String,
    website: String,
    socialMedia: {
      facebook: String,
      twitter: String,
      instagram: String,
      linkedin: String,
      youtube: String
    }
  },
  images: {
    logo: {
      url: String,
      publicId: String
    },
    coverImage: {
      url: String,
      publicId: String
    },
    gallery: [{
      url: String,
      publicId: String,
      caption: String,
      uploadedAt: { type: Date, default: Date.now }
    }]
  },
  verification: {
    status: {
      type: String,
      enum: ['pending', 'verified', 'rejected', 'suspended'],
      default: 'pending'
    },
    documents: [{
      type: String, // registration_certificate, tax_exemption, etc.
      url: String,
      uploadedAt: Date,
      verifiedAt: Date,
      verifiedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    }],
    // NGO License Document
    ngoLicense: {
      filename: String,
      filepath: String,
      mimetype: String,
      size: Number,
      uploadedAt: Date,
      verified: { type: Boolean, default: false },
      verifiedAt: Date
    },
    // Aadhaar Card of NGO Representative
    aadhaarCard: {
      filename: String,
      filepath: String,
      mimetype: String,
      size: Number,
      uploadedAt: Date,
      verified: { type: Boolean, default: false },
      verifiedAt: Date
    },
    verifiedAt: Date,
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    notes: String
  },
  financials: {
    annualBudget: Number,
    fundingGoal: Number,
    totalReceived: { type: Number, default: 0 },
    totalDisbursed: { type: Number, default: 0 },
    transparencyScore: { type: Number, default: 0 },
    auditReports: [{
      year: Number,
      url: String,
      uploadedAt: Date
    }]
  },
  team: [{
    name: String,
    position: String,
    bio: String,
    photo: String,
    linkedin: String,
    email: String
  }],
  projects: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project'
  }],
  donors: [{
    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    totalDonated: Number,
    firstDonation: Date,
    lastDonation: Date,
    relationship: {
      type: String,
      enum: ['one-time', 'recurring', 'major', 'corporate'],
      default: 'one-time'
    }
  }],
  analytics: {
    impactMetrics: {
      beneficiariesReached: { type: Number, default: 0 },
      projectsCompleted: { type: Number, default: 0 },
      communitiesServed: { type: Number, default: 0 },
      volunteersEngaged: { type: Number, default: 0 }
    },
    performance: {
      donorRetentionRate: { type: Number, default: 0 },
      projectSuccessRate: { type: Number, default: 0 },
      fundUtilizationRate: { type: Number, default: 0 },
      responseTime: { type: Number, default: 0 } // in hours
    },
    predictions: {
      nextMonthFunding: Number,
      donorChurnRisk: Number,
      optimalCampaignTiming: [String]
    }
  },
  certifications: [{
    name: String,
    issuedBy: String,
    issuedDate: Date,
    expiryDate: Date,
    certificateUrl: String
  }],
  partnerships: [{
    organization: String,
    type: String, // corporate, government, ngo, international
    startDate: Date,
    description: String
  }],
  rating: {
    overall: { type: Number, default: 0 },
    transparency: { type: Number, default: 0 },
    impact: { type: Number, default: 0 },
    efficiency: { type: Number, default: 0 },
    communication: { type: Number, default: 0 },
    totalReviews: { type: Number, default: 0 }
  },
  settings: {
    autoReporting: { type: Boolean, default: true },
    publicProfile: { type: Boolean, default: true },
    donorCommunication: {
      frequency: { type: String, default: 'monthly' },
      method: { type: String, default: 'email' }
    },
    fundraisingGoals: {
      monthly: Number,
      quarterly: Number,
      annual: Number
    },
    paymentQR: {
      enabled: { type: Boolean, default: false },
      qrCodeImage: String, // Base64 encoded image or file path
      paymentMethod: { type: String, enum: ['upi', 'bank', 'wallet', 'other'], default: 'upi' },
      paymentDetails: {
        upiId: String,
        bankAccount: {
          accountNumber: String,
          ifscCode: String,
          accountName: String,
          bankName: String
        },
        walletId: String,
        otherDetails: String
      },
      instructions: { type: String, maxlength: 500 },
      uploadedAt: Date,
      isActive: { type: Boolean, default: true }
    }
  }
}, {
  timestamps: true
});

// Indexes for better performance
ngoSchema.index({ categories: 1 });
ngoSchema.index({ 'verification.status': 1 });
ngoSchema.index({ 'rating.overall': -1 });

// Calculate overall rating
ngoSchema.methods.calculateRating = function() {
  const ratings = [
    this.rating.transparency,
    this.rating.impact,
    this.rating.efficiency,
    this.rating.communication
  ].filter(r => r > 0);
  
  if (ratings.length > 0) {
    this.rating.overall = ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length;
  }
  
  return this.rating.overall;
};

// Update impact metrics
ngoSchema.methods.updateImpactMetrics = function(metrics) {
  Object.assign(this.analytics.impactMetrics, metrics);
  return this.save();
};

module.exports = mongoose.model('NGO', ngoSchema);
