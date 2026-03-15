const mongoose = require('mongoose');

const campaignSchema = new mongoose.Schema({
  ngo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'NGO',
    required: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true,
    minlength: 10
  },
  category: {
    type: String,
    enum: [
      'Education', 'Healthcare', 'Environment', 'Poverty Alleviation',
      'Human Rights', 'Animal Welfare', 'Disaster Relief', 'Arts & Culture',
      'Technology', 'Sports', 'Women Empowerment', 'Child Welfare',
      'Elderly Care', 'Mental Health', 'Food Security', 'Clean Water',
      'Renewable Energy', 'Community Development', 'General'
    ],
    default: 'General'
  },
  targetAmount: {
    type: Number,
    required: true,
    min: 0
  },
  raisedAmount: {
    type: Number,
    default: 0
  },
  startDate: {
    type: Date,
    default: Date.now
  },
  endDate: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['draft', 'active', 'paused', 'completed', 'cancelled'],
    default: 'active'
  },
  images: [{
    url: String,
    caption: String,
    uploadedAt: Date
  }],
  updates: [{
    title: String,
    content: String,
    postedAt: { type: Date, default: Date.now },
    images: [String]
  }],
  donations: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Donation'
  }],
  milestones: [{
    title: String,
    description: String,
    targetAmount: Number,
    achieved: { type: Boolean, default: false },
    achievedAt: Date
  }],
  featured: {
    type: Boolean,
    default: false
  },
  visibility: {
    type: String,
    enum: ['public', 'private', 'unlisted'],
    default: 'public'
  }
}, {
  timestamps: true
});

// Indexes
campaignSchema.index({ ngo: 1, status: 1 });
campaignSchema.index({ status: 1, endDate: 1 });
campaignSchema.index({ category: 1, status: 1 });
campaignSchema.index({ featured: 1, status: 1 });

// Calculate funding percentage
campaignSchema.virtual('fundingPercentage').get(function() {
  return this.targetAmount > 0 ? (this.raisedAmount / this.targetAmount) * 100 : 0;
});

// Check if campaign is expired
campaignSchema.virtual('isExpired').get(function() {
  return this.endDate < new Date();
});

// Auto-complete campaign if target reached or expired
campaignSchema.pre('save', function(next) {
  if (this.raisedAmount >= this.targetAmount || this.isExpired) {
    if (this.status === 'active') {
      this.status = 'completed';
    }
  }
  next();
});

module.exports = mongoose.model('Campaign', campaignSchema);
