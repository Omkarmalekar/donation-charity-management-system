const mongoose = require('mongoose');

const materialDonationSchema = new mongoose.Schema({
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
  
  // Material donation details
  donationType: {
    type: String,
    enum: ['food', 'clothes', 'books', 'medicine', 'furniture', 'electronics', 'toys', 'other'],
    required: true
  },
  
  items: [{
    name: {
      type: String,
      required: true
    },
    category: String,
    quantity: {
      type: Number,
      required: true
    },
    unit: {
      type: String,
      enum: ['kg', 'lbs', 'pieces', 'boxes', 'bags', 'liters', 'gallons', 'units'],
      default: 'pieces'
    },
    condition: {
      type: String,
      enum: ['new', 'like-new', 'good', 'fair', 'acceptable'],
      default: 'good'
    },
    estimatedValue: Number, // Estimated monetary value
    description: String,
    expiryDate: Date, // For food/medicine
    images: [String]
  }],
  
  totalEstimatedValue: {
    type: Number,
    default: 0
  },
  
  // Logistics
  logistics: {
    method: {
      type: String,
      enum: ['pickup', 'drop-off', 'courier', 'mail'],
      required: true
    },
    pickupAddress: {
      street: String,
      city: String,
      state: String,
      zipCode: String,
      country: String,
      coordinates: {
        lat: Number,
        lng: Number
      }
    },
    dropoffLocation: {
      name: String,
      address: String,
      contactPerson: String,
      contactPhone: String
    },
    preferredDate: Date,
    preferredTimeSlot: {
      type: String,
      enum: ['morning', 'afternoon', 'evening', 'flexible']
    },
    scheduledDate: Date,
    completedDate: Date,
    trackingNumber: String,
    courierService: String,
    specialInstructions: String
  },
  
  // Status tracking
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'scheduled', 'in-transit', 'delivered', 'cancelled', 'rejected'],
    default: 'pending'
  },
  
  statusHistory: [{
    status: String,
    timestamp: { type: Date, default: Date.now },
    note: String,
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }],
  
  // Verification and quality check
  verification: {
    inspected: { type: Boolean, default: false },
    inspectedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    inspectionDate: Date,
    qualityRating: {
      type: Number,
      min: 1,
      max: 5
    },
    notes: String,
    photos: [String]
  },
  
  // Impact tracking
  impact: {
    beneficiariesHelped: Number,
    distributionDate: Date,
    distributionLocation: String,
    impactStory: String,
    photos: [String],
    videos: [String]
  },
  
  // Communication
  publicMessage: String,
  privateMessage: String,
  thankYouSent: { type: Boolean, default: false },
  thankYouSentAt: Date,
  
  // Receipt and tax
  receiptGenerated: { type: Boolean, default: false },
  receiptNumber: String,
  receiptUrl: String,
  taxDeductible: { type: Boolean, default: true },
  
  // Additional metadata
  anonymous: {
    type: Boolean,
    default: false
  },
  urgent: {
    type: Boolean,
    default: false
  },
  tags: [String],
  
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

// Indexes
materialDonationSchema.index({ donor: 1, createdAt: -1 });
materialDonationSchema.index({ ngo: 1, createdAt: -1 });
materialDonationSchema.index({ status: 1 });
materialDonationSchema.index({ donationType: 1 });
materialDonationSchema.index({ 'logistics.scheduledDate': 1 });

// Calculate total estimated value before saving
materialDonationSchema.pre('save', function(next) {
  if (this.items && this.items.length > 0) {
    this.totalEstimatedValue = this.items.reduce((total, item) => {
      return total + (item.estimatedValue || 0);
    }, 0);
  }
  next();
});

// Generate receipt number
materialDonationSchema.methods.generateReceiptNumber = function() {
  const year = new Date().getFullYear();
  const month = String(new Date().getMonth() + 1).padStart(2, '0');
  const random = Math.random().toString(36).substr(2, 6).toUpperCase();
  this.receiptNumber = `MAT-${year}${month}-${random}`;
  return this.receiptNumber;
};

// Update status with history
materialDonationSchema.methods.updateStatus = function(newStatus, note, userId) {
  this.status = newStatus;
  this.statusHistory.push({
    status: newStatus,
    note,
    updatedBy: userId,
    timestamp: new Date()
  });
  return this.save();
};

module.exports = mongoose.model('MaterialDonation', materialDonationSchema);
