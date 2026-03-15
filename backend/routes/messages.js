const express = require('express');
const { body, validationResult } = require('express-validator');
const Message = require('../models/Message');
const NGO = require('../models/NGO');
const Donor = require('../models/Donor');
const User = require('../models/User');
const { auth } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/messages/conversations
// @desc    Get all conversations for the logged-in user
// @access  Private
router.get('/conversations', auth, async (req, res) => {
  try {
    const userRole = req.user.role;
    
    let conversations;
    
    if (userRole === 'ngo') {
      // Get NGO profile
      const ngo = await NGO.findOne({ user: req.user.id });
      if (!ngo) {
        return res.status(404).json({ message: 'NGO profile not found' });
      }
      
      // Get unique conversations with donors
      const messages = await Message.find({ ngo: ngo._id })
        .populate('donor', 'name email')
        .populate('sender', 'name')
        .populate('receiver', 'name')
        .sort({ createdAt: -1 });
      
      // Group by donor and get latest message
      const conversationMap = new Map();
      messages.forEach(msg => {
        const donorId = msg.donor._id.toString();
        if (!conversationMap.has(donorId) || 
            conversationMap.get(donorId).createdAt < msg.createdAt) {
          conversationMap.set(donorId, {
            conversationWith: msg.donor,
            conversationWithType: 'donor',
            lastMessage: {
              content: msg.content,
              createdAt: msg.createdAt,
              isRead: msg.isRead,
              senderId: msg.sender._id
            },
            unreadCount: 0
          });
        }
      });
      
      // Count unread messages per donor
      for (let [donorId, conv] of conversationMap) {
        const unreadCount = await Message.countDocuments({
          ngo: ngo._id,
          donor: donorId,
          receiver: req.user.id,
          isRead: false
        });
        conv.unreadCount = unreadCount;
      }
      
      conversations = Array.from(conversationMap.values());
      
    } else if (userRole === 'donor') {
      // Get donor profile
      const donor = await Donor.findOne({ user: req.user.id });
      if (!donor) {
        return res.status(404).json({ message: 'Donor profile not found' });
      }
      
      // Get unique conversations with NGOs
      const messages = await Message.find({ donor: req.user.id })
        .populate({
          path: 'ngo',
          populate: { path: 'user', select: 'profile.firstName profile.lastName email' }
        })
        .populate('sender', 'profile.firstName profile.lastName')
        .populate('receiver', 'profile.firstName profile.lastName')
        .sort({ createdAt: -1 });
      
      // Group by NGO and get latest message
      const conversationMap = new Map();
      messages.forEach(msg => {
        const ngoId = msg.ngo._id.toString();
        if (!conversationMap.has(ngoId) || 
            conversationMap.get(ngoId).createdAt < msg.createdAt) {
          conversationMap.set(ngoId, {
            conversationWith: {
              _id: msg.ngo._id,
              organizationName: msg.ngo.organizationName,
              description: msg.ngo.description,
              user: msg.ngo.user
            },
            conversationWithType: 'ngo',
            lastMessage: {
              content: msg.content,
              createdAt: msg.createdAt,
              isRead: msg.isRead,
              senderId: msg.sender._id
            },
            unreadCount: 0
          });
        }
      });
      
      // Count unread messages per NGO
      for (let [ngoId, conv] of conversationMap) {
        const unreadCount = await Message.countDocuments({
          ngo: ngoId,
          donor: req.user.id,
          receiver: req.user.id,
          isRead: false
        });
        conv.unreadCount = unreadCount;
      }
      
      conversations = Array.from(conversationMap.values());
    }
    
    res.json(conversations);
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/messages/:recipientId
// @desc    Get messages between logged-in user and recipient
// @access  Private
router.get('/:recipientId', auth, async (req, res) => {
  try {
    const { recipientId } = req.params;
    const userRole = req.user.role;
    
    let ngoId, donorId;
    
    if (userRole === 'ngo') {
      const ngo = await NGO.findOne({ user: req.user.id });
      if (!ngo) {
        return res.status(404).json({ message: 'NGO profile not found' });
      }
      ngoId = ngo._id;
      donorId = recipientId;
    } else {
      const donor = await Donor.findOne({ user: req.user.id });
      if (!donor) {
        return res.status(404).json({ message: 'Donor profile not found' });
      }
      donorId = req.user.id;
      ngoId = recipientId;
    }
    
    // Get all messages in this conversation
    const messages = await Message.find({
      ngo: ngoId,
      donor: donorId
    })
      .populate('sender', 'name email')
      .populate('receiver', 'name email')
      .sort({ createdAt: 1 });
    
    // Mark unread messages as read
    await Message.updateMany(
      {
        ngo: ngoId,
        donor: donorId,
        receiver: req.user.id,
        isRead: false
      },
      {
        isRead: true,
        readAt: new Date(),
        status: 'read'
      }
    );
    
    res.json(messages);
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/messages/send
// @desc    Send a message
// @access  Private
router.post('/send', auth, [
  body('recipientId').notEmpty().withMessage('Recipient ID is required'),
  body('recipientType').isIn(['donor', 'ngo']).withMessage('Invalid recipient type'),
  body('content').trim().notEmpty().withMessage('Message content is required'),
  body('content').isLength({ max: 5000 }).withMessage('Message too long (max 5000 characters)'),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    
    const { recipientId, recipientType, content, subject, category } = req.body;
    const senderRole = req.user.role;
    
    // Determine NGO and donor IDs
    let ngoId, ngoUserId, donorId;
    
    if (senderRole === 'ngo') {
      const ngo = await NGO.findOne({ user: req.user.id });
      if (!ngo) {
        return res.status(404).json({ message: 'NGO profile not found' });
      }
      ngoId = ngo._id;
      ngoUserId = req.user.id;
      donorId = recipientId;
    } else {
      const donor = await Donor.findOne({ user: req.user.id });
      if (!donor) {
        return res.status(404).json({ message: 'Donor profile not found' });
      }
      donorId = req.user.id;
      
      // Get NGO user ID
      const ngo = await NGO.findById(recipientId);
      if (!ngo) {
        return res.status(404).json({ message: 'NGO not found' });
      }
      ngoId = ngo._id;
      ngoUserId = ngo.user;
    }
    
    // Create message
    const message = new Message({
      sender: req.user.id,
      senderType: senderRole,
      receiver: recipientId === ngoId ? ngoUserId : recipientId,
      receiverType: recipientType,
      ngo: ngoId,
      donor: donorId,
      subject,
      content,
      category: category || 'general'
    });
    
    await message.save();
    
    // Populate sender/receiver info
    await message.populate('sender', 'name email');
    await message.populate('receiver', 'name email');
    
    res.status(201).json({
      message: 'Message sent successfully',
      data: message
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/messages/:messageId/read
// @desc    Mark message as read
// @access  Private
router.put('/:messageId/read', auth, async (req, res) => {
  try {
    const message = await Message.findById(req.params.messageId);
    
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }
    
    // Verify user is the receiver
    if (message.receiver.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    await message.markAsRead();
    
    res.json({ message: 'Message marked as read' });
  } catch (error) {
    console.error('Mark as read error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/messages/unread/count
// @desc    Get unread message count
// @access  Private
router.get('/unread/count', auth, async (req, res) => {
  try {
    const count = await Message.countDocuments({
      receiver: req.user.id,
      isRead: false
    });
    
    res.json({ unreadCount: count });
  } catch (error) {
    console.error('Get unread count error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
