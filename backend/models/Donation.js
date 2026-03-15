const mongoose = require('mongoose');

const donationSchema = new mongoose.Schema({
  donor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Donor',
    required: true
  },
  ngo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'NGO',
    required: true
  },
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project'
  },
  campaign: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Campaign'
  },
  
  // Financial details
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  currency: {
    type: String,
    default: 'INR'
  },
  exchangeRate: Number, // Rate at time of donation
  amountInINR: Number, // Converted amount for analytics
  
  // Donation type and frequency
  type: {
    type: String,
    enum: ['one-time', 'recurring', 'pledge', 'in-kind', 'cryptocurrency'],
    default: 'one-time'
  },
  recurringSchedule: {
    frequency: {
      type: String,
      enum: ['weekly', 'monthly', 'quarterly', 'annually']
    },
    nextDonation: Date,
    endDate: Date,
    scheduledTime: { type: String, default: '09:00' }, // Time in HH:MM format (24-hour)
    totalInstallments: Number,
    completedInstallments: { type: Number, default: 0 }
  },
  
  // Scheduled Auto-Pay
  scheduledPayment: {
    enabled: { type: Boolean, default: false },
    scheduledDate: Date, // Specific date for one-time scheduled donation
    scheduledTime: String, // Time in HH:MM format (24-hour)
    timeZone: { type: String, default: 'Asia/Kolkata' },
    autoRenew: { type: Boolean, default: false }, // Auto-renew after completion
    reminderSent: { type: Boolean, default: false },
    reminderDate: Date,
    lastProcessedAt: Date,
    failedAttempts: { type: Number, default: 0 },
    maxRetries: { type: Number, default: 3 },
    status: {
      type: String,
      enum: ['scheduled', 'processing', 'completed', 'failed', 'cancelled'],
      default: 'scheduled'
    }
  },
  
  // Payment processing
  payment: {
    method: {
      type: String,
      enum: ['credit_card', 'debit_card', 'bank_transfer', 'paypal', 'stripe', 'cryptocurrency', 'check', 'cash', 'qr_code']
    },
    processor: String, // stripe, paypal, etc.
    transactionId: String,
    processorFee: Number,
    netAmount: Number, // Amount after fees
    status: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed', 'refunded', 'disputed'],
      default: 'pending'
    },
    processedAt: Date,
    failureReason: String
  },
  
  // Blockchain integration
  blockchain: {
    network: String, // ethereum, polygon, etc.
    transactionHash: String,
    blockNumber: Number,
    gasUsed: Number,
    gasFee: Number,
    smartContract: String,
    tokenAddress: String, // For token donations
    confirmations: { type: Number, default: 0 },
    nftCertificate: {
      tokenId: String,
      contractAddress: String,
      metadataUri: String,
      mintedAt: Date
    }
  },
  
  // Donation purpose and allocation
  purpose: {
    category: String,
    description: String,
    allocation: [{
      area: String, // program, admin, fundraising
      percentage: Number,
      amount: Number
    }]
  },
  
  // Anonymous donation settings
  anonymous: {
    type: Boolean,
    default: false
  },
  publicMessage: String,
  privateMessage: String,
  
  // Tax and receipts
  tax: {
    deductible: { type: Boolean, default: true },
    receiptGenerated: { type: Boolean, default: false },
    receiptUrl: String,
    receiptNumber: String,
    taxYear: Number
  },
  
  // Impact tracking
  impact: {
    expectedBeneficiaries: Number,
    actualBeneficiaries: Number,
    impactMetrics: [{
      metric: String,
      value: Number,
      unit: String,
      verifiedAt: Date
    }],
    updates: [{
      date: Date,
      title: String,
      description: String,
      photos: [String],
      videos: [String],
      documents: [String]
    }],
    completionPercentage: { type: Number, default: 0 }
  },
  
  // Communication and updates
  communication: {
    thankYouSent: { type: Boolean, default: false },
    thankYouSentAt: Date,
    updatesRequested: { type: Boolean, default: true },
    lastUpdateSent: Date,
    communicationPreference: {
      type: String,
      enum: ['none', 'minimal', 'regular', 'detailed'],
      default: 'regular'
    }
  },
  
  // Matching and corporate giving
  matching: {
    isMatched: { type: Boolean, default: false },
    matchingDonor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Donor'
    },
    matchingRatio: Number, // 1:1, 2:1, etc.
    matchedAmount: Number,
    matchingCampaign: String
  },
  
  // Verification and fraud prevention
  verification: {
    status: {
      type: String,
      enum: ['pending', 'verified', 'flagged', 'rejected'],
      default: 'pending'
    },
    verifiedAt: Date,
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    riskScore: { type: Number, min: 0, max: 100 },
    fraudChecks: [{
      check: String,
      result: String,
      timestamp: Date
    }]
  },
  
  // Metadata and tracking
  metadata: {
    source: String, // website, mobile_app, event, etc.
    campaign: String,
    referrer: String,
    utmSource: String,
    utmMedium: String,
    utmCampaign: String,
    deviceInfo: {
      type: String,
      browser: String,
      os: String,
      ip: String
    }
  },
  
  // Status and lifecycle
  status: {
    type: String,
    enum: ['draft', 'pending', 'processing', 'completed', 'cancelled', 'refunded'],
    default: 'pending'
  },
  
  // Timestamps for different stages
  timestamps: {
    initiated: { type: Date, default: Date.now },
    processed: Date,
    completed: Date,
    cancelled: Date,
    refunded: Date
  },
  
  // Notes and internal comments
  notes: [{
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    content: String,
    timestamp: { type: Date, default: Date.now },
    type: {
      type: String,
      enum: ['internal', 'donor_facing', 'system'],
      default: 'internal'
    }
  }]
}, {
  timestamps: true
});

// Indexes for better performance
donationSchema.index({ donor: 1, createdAt: -1 });
donationSchema.index({ ngo: 1, createdAt: -1 });
donationSchema.index({ 'payment.status': 1 });
donationSchema.index({ 'blockchain.transactionHash': 1 });
donationSchema.index({ amount: -1 });
donationSchema.index({ createdAt: -1 });

// Pre-save middleware to calculate net amount
donationSchema.pre('save', function(next) {
  if (this.payment.processorFee) {
    this.payment.netAmount = this.amount - this.payment.processorFee;
  } else {
    this.payment.netAmount = this.amount;
  }
  
  // Set tax year if not set
  if (!this.tax.taxYear) {
    this.tax.taxYear = new Date().getFullYear();
  }
  
  next();
});

// Generate receipt number
donationSchema.methods.generateReceiptNumber = function() {
  const year = new Date().getFullYear();
  const month = String(new Date().getMonth() + 1).padStart(2, '0');
  const random = Math.random().toString(36).substr(2, 6).toUpperCase();
  this.tax.receiptNumber = `RCP-${year}${month}-${random}`;
  return this.tax.receiptNumber;
};

// Calculate impact metrics
donationSchema.methods.calculateImpact = function() {
  // This would integrate with NGO's impact calculation logic
  // For now, return basic metrics
  return {
    beneficiariesPerDollar: this.impact.actualBeneficiaries / this.amount,
    impactScore: this.impact.completionPercentage / 100
  };
};

// Update completion percentage
donationSchema.methods.updateCompletion = function(percentage) {
  this.impact.completionPercentage = Math.min(100, Math.max(0, percentage));
  
  // Add system note
  this.notes.push({
    content: `Completion updated to ${percentage}%`,
    type: 'system'
  });
  
  return this.save();
};

// Add impact update
donationSchema.methods.addImpactUpdate = function(update) {
  this.impact.updates.push({
    ...update,
    date: new Date()
  });
  return this.save();
};

module.exports = mongoose.model('Donation', donationSchema);
