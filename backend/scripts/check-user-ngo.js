const mongoose = require('mongoose');
const path = require('path');
const NGO = require('../models/NGO');
const User = require('../models/User');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });

async function checkUserNGOMapping() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB\n');

    // Get all NGOs with their user info
    const ngos = await NGO.find().populate('user', 'email role');
    console.log(`📋 Found ${ngos.length} NGOs\n`);

    for (const ngo of ngos) {
      console.log(`${'='.repeat(50)}`);
      console.log(`NGO: ${ngo.organizationName}`);
      console.log(`NGO ID: ${ngo._id}`);
      console.log(`User ID: ${ngo.user?._id || 'NOT POPULATED'}`);
      console.log(`User Email: ${ngo.user?.email || 'NOT POPULATED'}`);
      console.log(`User Role: ${ngo.user?.role || 'NOT POPULATED'}`);
      console.log(`Donors Count: ${ngo.donors.length}`);
      
      if (ngo.donors.length > 0) {
        console.log(`First Donor ID: ${ngo.donors[0].donor}`);
        console.log(`First Donor Total: ₹${ngo.donors[0].totalDonated}`);
      }
      console.log(`${'='.repeat(50)}\n`);
    }

    // Also check all users with role 'ngo'
    const ngoUsers = await User.find({ role: 'ngo' }).select('_id email role');
    console.log(`👤 Found ${ngoUsers.length} users with 'ngo' role:`);
    ngoUsers.forEach(user => {
      console.log(`   - ${user.email} (ID: ${user._id})`);
    });

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await mongoose.connection.close();
    console.log('\n✅ Database connection closed');
  }
}

// Run the check
checkUserNGOMapping();