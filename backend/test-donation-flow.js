const mongoose = require('mongoose');
const Donation = require('./models/Donation');
const NGO = require('./models/NGO');
const Donor = require('./models/Donor');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

async function testDonationFlow() {
  try {
    // Connect to MongoDB
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/donor-ngo-platform';
    if (!process.env.MONGODB_URI) {
      console.log('⚠️  MONGODB_URI not found in .env, using default: mongodb://localhost:27017/donor-ngo-platform');
    }
    await mongoose.connect(mongoUri);
    console.log('✅ Connected to MongoDB');

    // Find an NGO (preferably verified)
    const ngo = await NGO.findOne({ 'verification.status': 'verified' });
    if (!ngo) {
      console.log('❌ No verified NGO found. Please create one first.');
      return;
    }

    console.log(`\n📋 NGO Found: ${ngo.organizationName}`);
    console.log(`   ID: ${ngo._id}`);
    console.log(`   Current Total Received: $${ngo.financials.totalReceived}`);
    console.log(`   Current Donors Count: ${ngo.donors.length}`);

    // Find all donations for this NGO
    const donations = await Donation.find({ ngo: ngo._id, status: 'completed' });
    const totalFromDonations = donations.reduce((sum, d) => sum + d.amount, 0);
    
    console.log(`\n💰 Donations from Database:`);
    console.log(`   Total Donations: ${donations.length}`);
    console.log(`   Total Amount: $${totalFromDonations}`);
    
    // Check if they match
    if (Math.abs(ngo.financials.totalReceived - totalFromDonations) > 0.01) {
      console.log(`\n⚠️  MISMATCH DETECTED!`);
      console.log(`   NGO Model: $${ngo.financials.totalReceived}`);
      console.log(`   Donation Records: $${totalFromDonations}`);
      console.log(`   Difference: $${Math.abs(ngo.financials.totalReceived - totalFromDonations)}`);
      
      // Option to sync
      console.log(`\n🔧 Syncing NGO statistics with actual donations...`);
      ngo.financials.totalReceived = totalFromDonations;
      await ngo.save();
      console.log(`✅ Synced! NGO.financials.totalReceived is now $${ngo.financials.totalReceived}`);
    } else {
      console.log(`\n✅ NGO statistics are in sync with donations!`);
    }

    // Show recent donations
    const recentDonations = donations.slice(-5).reverse();
    console.log(`\n📊 Recent Donations (last 5):`);
    for (const donation of recentDonations) {
      const donorInfo = await Donor.findById(donation.donor);
      console.log(`   - $${donation.amount} (${donation.type}) at ${donation.createdAt.toLocaleString()}`);
    }

    // Show donor breakdown
    const uniqueDonors = new Set(donations.map(d => d.donor.toString())).size;
    console.log(`\n👥 Donor Statistics:`);
    console.log(`   Unique Donors: ${uniqueDonors}`);
    console.log(`   NGO Donors Array: ${ngo.donors.length}`);
    
    if (uniqueDonors !== ngo.donors.length) {
      console.log(`   ⚠️  Donor count mismatch! This might be due to donors not being tracked properly.`);
    }

    console.log(`\n✅ Test completed!`);
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await mongoose.connection.close();
    console.log('\n👋 Disconnected from MongoDB');
  }
}

// Run the test
testDonationFlow();
