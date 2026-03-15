require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const NGO = require('../models/NGO');

async function verifyNGO() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/donorconnect');
    console.log('✅ Connected to MongoDB');

    const ngoId = '68ef6d8a29933a7bc21c2443';
    
    // Find and check the NGO
    const ngo = await NGO.findById(ngoId);
    if (!ngo) {
      console.log('❌ NGO not found');
      process.exit(1);
    }

    console.log(`🔍 Current NGO status: ${ngo.verification.status}`);
    console.log(`🏢 NGO Name: ${ngo.organizationName}`);

    // Force verify the NGO
    ngo.verification = {
      status: 'verified',
      verifiedAt: new Date(),
      note: 'Force verified by script for testing'
    };

    await ngo.save();
    console.log('✅ NGO force verified successfully!');
    
    // Verify it saved
    const updatedNgo = await NGO.findById(ngoId);
    console.log(`🎉 New status: ${updatedNgo.verification.status}`);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

verifyNGO();