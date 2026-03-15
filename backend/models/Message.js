const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  senderType: {
    type: String,
    enum: ['donor', 'ngo'],
    required: true
  },
  receiver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  receiverType: {
    type: String,
    enum: ['donor', 'ngo'],
    required: true
  },
  // For grouping messages into conversations
  ngo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'NGO',
    required: true
  },
  donor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  subject: {
    type: String,
    trim: true,
    maxlength: 200
  },
  content: {
    type: String,
    required: true,
    trim: true,
    maxlength: 5000
  },
  attachments: [{
    filename: String,
    url: String,
    size: Number,
    uploadedAt: Date
  }],
  isRead: {
    type: Boolean,
    default: false
  },
  readAt: Date,
  // For categorizing messages
  category: {
    type: String,
    enum: ['general', 'donation_inquiry', 'feedback', 'support', 'complaint', 'other'],
    default: 'general'
  },
  // For threading replies
  replyTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Message'
  },
  status: {
    type: String,
    enum: ['sent', 'delivered', 'read', 'archived'],
    default: 'sent'
  }
}, {
  timestamps: true
});

// Indexes for efficient queries
messageSchema.index({ sender: 1, receiver: 1, createdAt: -1 });
messageSchema.index({ ngo: 1, donor: 1, createdAt: -1 });
messageSchema.index({ sender: 1, isRead: 1 });
messageSchema.index({ receiver: 1, isRead: 1 });
messageSchema.index({ status: 1, createdAt: -1 });

// Virtual for conversation participants
messageSchema.virtual('conversationId').get(function() {
  // Create a consistent conversation ID regardless of who sent the message
  const ids = [this.ngo.toString(), this.donor.toString()].sort();
  return ids.join('-');
});

// Mark message as read
messageSchema.methods.markAsRead = function() {
  this.isRead = true;
  this.readAt = new Date();
  this.status = 'read';
  return this.save();
};

// Pre-save hook to update status
messageSchema.pre('save', function(next) {
  if (this.isRead && !this.readAt) {
    this.readAt = new Date();
    this.status = 'read';
  }
  next();
});

module.exports = mongoose.model('Message', messageSchema);
