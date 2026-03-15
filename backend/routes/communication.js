const express = require('express');
const { auth } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/communication/conversations
// @desc    Get user conversations
// @access  Private
router.get('/conversations', auth, async (req, res) => {
  try {
    // Mock conversations data
    const conversations = [
      {
        id: '1',
        participants: ['user1', 'user2'],
        lastMessage: {
          content: 'Thank you for your donation!',
          timestamp: new Date(),
          sender: 'user2'
        },
        unreadCount: 2
      }
    ];

    res.json(conversations);
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/communication/conversations/:id/messages
// @desc    Get messages in a conversation
// @access  Private
router.get('/conversations/:id/messages', auth, async (req, res) => {
  try {
    // Mock messages data
    const messages = [
      {
        id: '1',
        content: 'Hello! Thank you for your interest in our cause.',
        sender: 'ngo',
        timestamp: new Date(Date.now() - 3600000),
        read: true
      },
      {
        id: '2',
        content: 'I would like to know more about your education program.',
        sender: 'donor',
        timestamp: new Date(Date.now() - 1800000),
        read: true
      }
    ];

    res.json(messages);
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/communication/conversations/:id/messages
// @desc    Send a message
// @access  Private
router.post('/conversations/:id/messages', auth, async (req, res) => {
  try {
    const { content } = req.body;
    
    if (!content || content.trim().length === 0) {
      return res.status(400).json({ message: 'Message content is required' });
    }

    // Mock message creation
    const message = {
      id: Date.now().toString(),
      content: content.trim(),
      sender: req.user.id,
      timestamp: new Date(),
      read: false
    };

    // Emit socket event for real-time messaging
    if (req.io) {
      req.io.to(`conversation-${req.params.id}`).emit('new-message', message);
    }

    res.status(201).json(message);
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
