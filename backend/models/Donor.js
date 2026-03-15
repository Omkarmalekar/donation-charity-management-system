const mongoose = require('mongoose');

const donorSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  donorType: {
    type: String,
    enum: ['individual', 'corporate', 'foundation', 'trust'],
    default: 'individual'
  },
  // Corporate/Foundation specific fields
  organizationName: String,
  organizationSize: String, // small, medium, large, enterprise
  industry: String,
  
  // Individual specific fields
  occupation: String,
  employer: String,
  incomeRange: {
    type: String,
    enum: ['<25k', '25k-50k', '50k-100k', '100k-250k', '250k-500k', '500k+']
  },
  
  // KYC Documents
  documents: {
    aadhaarCard: {
      filename: String,
      path: String,
      uploadedAt: Date,
      verified: { type: Boolean, default: false },
      verifiedAt: Date,
      verifiedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    }
  },
  
  // Donation preferences
  preferences: {
    causes: [{
      category: String,
      priority: { type: Number, min: 1, max: 10 }
    }],
    donationStyle: {
      type: String,
      enum: ['one-time', 'recurring', 'project-based', 'emergency-response'],
      default: 'one-time'
    },
    preferredAmount: {
      min: Number,
      max: Number,
      currency: { type: String, default: 'INR' }
    },
    frequency: {
      type: String,
      enum: ['weekly', 'monthly', 'quarterly', 'annually', 'as-needed'],
      default: 'monthly'
    },
    geography: {
      local: Boolean,
      national: Boolean,
      international: Boolean,
      specificRegions: [String]
    },
    impactTracking: {
      type: String,
      enum: ['basic', 'detailed', 'real-time'],
      default: 'basic'
    }
  },
  
  // Donation history and analytics
  donationHistory: {
    totalDonated: { type: Number, default: 0 },
    totalDonations: { type: Number, default: 0 },
    firstDonation: Date,
    lastDonation: Date,
    averageDonation: { type: Number, default: 0 },
    largestDonation: { type: Number, default: 0 },
    monthlyAverage: { type: Number, default: 0 },
    yearlyTotal: { type: Number, default: 0 }
  },
  
  // Supported NGOs and projects
  supportedNGOs: [{
    ngo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'NGO'
    },
    totalDonated: Number,
    firstSupport: Date,
    lastSupport: Date,
    relationship: {
      type: String,
      enum: ['supporter', 'regular-donor', 'major-donor', 'board-member', 'volunteer'],
      default: 'supporter'
    },
    communicationPreference: {
      type: String,
      enum: ['minimal', 'regular', 'detailed'],
      default: 'regular'
    }
  }],
  
  // AI and ML features
  aiProfile: {
    givingPersonality: {
      type: String,
      enum: ['strategic', 'emotional', 'impact-driven', 'community-focused', 'innovative']
    },
    riskTolerance: {
      type: String,
      enum: ['conservative', 'moderate', 'aggressive'],
      default: 'moderate'
    },
    predictedLifetimeValue: Number,
    churnRisk: { type: Number, min: 0, max: 1 },
    nextDonationPrediction: {
      amount: Number,
      date: Date,
      confidence: Number
    },
    recommendedNGOs: [{
      ngo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'NGO'
      },
      matchScore: Number,
      reasons: [String],
      generatedAt: Date
    }]
  },
  
  // Gamification and engagement
  engagement: {
    level: { type: Number, default: 1 },
    points: { type: Number, default: 0 },
    badges: [{
      name: String,
      description: String,
      earnedAt: Date,
      icon: String
    }],
    streaks: {
      current: { type: Number, default: 0 },
      longest: { type: Number, default: 0 },
      lastDonation: Date
    },
    challenges: [{
      title: String,
      description: String,
      target: Number,
      current: Number,
      deadline: Date,
      completed: Boolean,
      reward: String
    }]
  },
  
  // Social impact tracking
  impact: {
    totalBeneficiaries: { type: Number, default: 0 },
    projectsSupported: { type: Number, default: 0 },
    communitiesHelped: { type: Number, default: 0 },
    environmentalImpact: {
      carbonOffset: Number,
      treesPlanted: Number,
      waterSaved: Number
    },
    socialImpact: {
      livesImproved: Number,
      educationProvided: Number,
      healthcareAccess: Number
    }
  },
  
  // Blockchain and transparency
  blockchain: {
    walletAddress: String,
    donationHashes: [String],
    smartContracts: [{
      address: String,
      network: String,
      purpose: String,
      createdAt: Date
    }],
    nftCertificates: [{
      tokenId: String,
      contractAddress: String,
      donationId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Donation'
      },
      mintedAt: Date
    }]
  },
  
  // Communication preferences
  communication: {
    newsletter: { type: Boolean, default: true },
    impactReports: { type: Boolean, default: true },
    eventInvitations: { type: Boolean, default: true },
    donationReminders: { type: Boolean, default: true },
    preferredChannel: {
      type: String,
      enum: ['email', 'sms', 'push', 'mail'],
      default: 'email'
    },
    frequency: {
      type: String,
      enum: ['immediate', 'daily', 'weekly', 'monthly'],
      default: 'weekly'
    }
  },
  
  // Tax and financial
  tax: {
    country: String,
    taxId: String,
    needsReceipts: { type: Boolean, default: true },
    preferredReceiptFormat: {
      type: String,
      enum: ['pdf', 'email', 'mail'],
      default: 'pdf'
    }
  },
  
  // Verification and trust
  verification: {
    identityVerified: { type: Boolean, default: false },
    paymentMethodVerified: { type: Boolean, default: false },
    addressVerified: { type: Boolean, default: false },
    phoneVerified: { type: Boolean, default: false },
    trustScore: { type: Number, default: 50, min: 0, max: 100 }
  }
}, {
  timestamps: true
});

// Indexes for better performance
donorSchema.index({ 'user': 1 });
donorSchema.index({ 'donorType': 1 });
donorSchema.index({ 'donationHistory.totalDonated': -1 });
donorSchema.index({ 'aiProfile.churnRisk': 1 });

// Calculate average donation
donorSchema.methods.calculateAverageDonation = function() {
  if (this.donationHistory.totalDonations > 0) {
    this.donationHistory.averageDonation = 
      this.donationHistory.totalDonated / this.donationHistory.totalDonations;
  }
  return this.donationHistory.averageDonation;
};

// Update engagement points
donorSchema.methods.addEngagementPoints = function(points, reason) {
  this.engagement.points += points;
  
  // Level up logic
  const newLevel = Math.floor(this.engagement.points / 1000) + 1;
  if (newLevel > this.engagement.level) {
    this.engagement.level = newLevel;
  }
  
  return this.save();
};

// Add badge
donorSchema.methods.addBadge = function(badge) {
  const existingBadge = this.engagement.badges.find(b => b.name === badge.name);
  if (!existingBadge) {
    this.engagement.badges.push({
      ...badge,
      earnedAt: new Date()
    });
  }
  return this.save();
};

// Update donation streak
donorSchema.methods.updateStreak = function() {
  const now = new Date();
  const lastDonation = this.engagement.streaks.lastDonation;
  
  if (lastDonation) {
    const daysDiff = Math.floor((now - lastDonation) / (1000 * 60 * 60 * 24));
    
    if (daysDiff <= 32) { // Within a month
      this.engagement.streaks.current += 1;
    } else {
      this.engagement.streaks.current = 1;
    }
  } else {
    this.engagement.streaks.current = 1;
  }
  
  if (this.engagement.streaks.current > this.engagement.streaks.longest) {
    this.engagement.streaks.longest = this.engagement.streaks.current;
  }
  
  this.engagement.streaks.lastDonation = now;
  return this.save();
};

module.exports = mongoose.model('Donor', donorSchema);
