const express = require('express');
const { auth } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/blockchain/transaction/:hash
// @desc    Get blockchain transaction details
// @access  Private
router.get('/transaction/:hash', auth, async (req, res) => {
  try {
    const { hash } = req.params;
    
    // Mock blockchain transaction data
    const transactionData = {
      transactionHash: hash,
      blockNumber: 12345678,
      network: 'ethereum',
      status: 'confirmed',
      confirmations: 15,
      gasUsed: 21000,
      gasFee: 0.002,
      timestamp: new Date(),
      from: '0x742d35Cc6634C0532925a3b8D4C0C8b3C2e6F8E9',
      to: '0x8ba1f109551bD432803012645Hac136c22C501e',
      value: '1.5',
      currency: 'ETH'
    };

    res.json(transactionData);
  } catch (error) {
    console.error('Get blockchain transaction error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/blockchain/verify/:donationId
// @desc    Verify donation on blockchain
// @access  Private
router.post('/verify/:donationId', auth, async (req, res) => {
  try {
    const { donationId } = req.params;
    
    // Mock blockchain verification
    const verificationResult = {
      donationId,
      verified: true,
      transactionHash: `0x${Math.random().toString(16).substr(2, 64)}`,
      blockNumber: Math.floor(Math.random() * 1000000) + 12000000,
      timestamp: new Date(),
      network: 'ethereum'
    };

    res.json(verificationResult);
  } catch (error) {
    console.error('Verify blockchain transaction error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
