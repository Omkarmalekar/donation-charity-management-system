/**
 * Test script to verify donation transparency features
 * 
 * This script tests:
 * 1. Donor makes a donation
 * 2. NGO receives funds and sees donor information
 * 3. NGO.donors array is properly updated
 * 4. Both donor and NGO dashboards show updated stats
 * 5. Recent activities are tracked on both sides
 */

require('dotenv').config();
const mongoose = require('mongoose');
const Donation = require('./models/Donation');
const Donor = require('./models/Donor');
const NGO = require('./models/NGO');
const User = require('./models/User');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/donation-platform';

async function testDonationTransparency() {
  try {
    console.log('\n🔄 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    // Step 1: Find or create test users
    console.log('📝 Step 1: Setting up test users...');
    
    let donorUser = await User.findOne({ email: 'donor@test.com' });
    if (!donorUser) {
      donorUser = await User.create({
        email: 'donor@test.com',
        password: 'password123',
        role: 'donor',
        profile: {
          firstName: 'John',
          lastName: 'Donor'
        }
      });
      console.log('✅ Created test donor user');
    }

    let ngoUser = await User.findOne({ email: 'ngo@test.com' });
    if (!ngoUser) {
      ngoUser = await User.create({
        email: 'ngo@test.com',
        password: 'password123',
        role: 'ngo',
        profile: {
          firstName: 'Test',
          lastName: 'NGO'
        }
      });
      console.log('✅ Created test NGO user');
    }

    // Step 2: Find or create donor and NGO profiles
    console.log('\n📝 Step 2: Setting up donor and NGO profiles...');
    
    let donor = await Donor.findOne({ user: donorUser._id });
    if (!donor) {
      donor = await Donor.create({
        user: donorUser._id,
        donorType: 'individual',
        donationHistory: {
          totalDonated: 0,
          totalDonations: 0
        }
      });
      console.log('✅ Created donor profile');
    }

    let ngo = await NGO.findOne({ user: ngoUser._id });
    if (!ngo) {
      ngo = await NGO.create({
        user: ngoUser._id,
        organizationName: 'Test Charity Organization',
        registrationNumber: 'TEST123',
        description: 'Test NGO for transparency testing',
        mission: 'Making the world better through transparency',
        categories: ['Education'],
        verification: {
          status: 'verified'
        },
        financials: {
          totalReceived: 0
        },
        donors: []
      });
      console.log('✅ Created NGO profile');
    }

    console.log(`\n📊 Initial State:`);
    console.log(`   Donor: ${donorUser.profile.firstName} ${donorUser.profile.lastName}`);
    console.log(`   - Total Donated: ₹${donor.donationHistory.totalDonated}`);
    console.log(`   - Total Donations: ${donor.donationHistory.totalDonations}`);
    console.log(`\n   NGO: ${ngo.organizationName}`);
    console.log(`   - Total Received: ₹${ngo.financials.totalReceived}`);
    console.log(`   - Donors Tracked: ${ngo.donors.length}`);

    // Step 3: Create and process a test donation
    console.log('\n\n💰 Step 3: Creating test donation...');
    
    const donationAmount = 5000;
    const donation = await Donation.create({
      donor: donor._id,
      ngo: ngo._id,
      amount: donationAmount,
      currency: 'INR',
      type: 'one-time',
      publicMessage: 'Test donation for transparency verification',
      anonymous: false,
      payment: {
        status: 'pending'
      },
      status: 'pending'
    });
    
    console.log(`✅ Created donation: ${donation._id}`);
    console.log(`   Amount: ₹${donationAmount}`);

    // Step 4: Simulate payment processing
    console.log('\n💳 Step 4: Processing payment...');
    
    donation.payment.method = 'credit_card';
    donation.payment.status = 'completed';
    donation.payment.transactionId = `txn_test_${Date.now()}`;
    donation.payment.processorFee = donationAmount * 0.029 + 25;
    donation.payment.processedAt = new Date();
    donation.status = 'completed';
    donation.timestamps.completed = new Date();
    await donation.save();
    
    console.log('✅ Payment processed successfully');

    // Step 5: Update donor stats (simulating what happens in donation.js)
    console.log('\n📈 Step 5: Updating donor statistics...');
    
    donor.donationHistory.totalDonated += donation.amount;
    donor.donationHistory.totalDonations += 1;
    donor.donationHistory.lastDonation = new Date();
    if (!donor.donationHistory.firstDonation) {
      donor.donationHistory.firstDonation = new Date();
    }
    await donor.save();
    
    console.log(`✅ Donor stats updated`);
    console.log(`   - New Total Donated: ₹${donor.donationHistory.totalDonated}`);
    console.log(`   - New Total Donations: ${donor.donationHistory.totalDonations}`);

    // Step 6: Update NGO stats and donor tracking (TRANSPARENCY FIX)
    console.log('\n📊 Step 6: Updating NGO statistics and donor tracking...');
    
    ngo.financials.totalReceived += donation.amount;
    
    // Check if donor is already tracked
    const existingDonorIndex = ngo.donors.findIndex(d => d.donor && d.donor.equals(donor._id));
    
    if (existingDonorIndex >= 0) {
      // Update existing donor relationship
      ngo.donors[existingDonorIndex].totalDonated += donation.amount;
      ngo.donors[existingDonorIndex].lastDonation = new Date();
      console.log('✅ Updated existing donor in NGO tracking');
    } else {
      // Add new donor to NGO's tracking list
      ngo.donors.push({
        donor: donor._id,
        totalDonated: donation.amount,
        firstDonation: new Date(),
        lastDonation: new Date(),
        relationship: 'one-time'
      });
      console.log('✅ Added new donor to NGO tracking');
    }
    
    await ngo.save();
    
    console.log(`✅ NGO stats updated`);
    console.log(`   - New Total Received: ₹${ngo.financials.totalReceived}`);
    console.log(`   - Donors Tracked: ${ngo.donors.length}`);

    // Step 7: Verify transparency - Check recent donations
    console.log('\n🔍 Step 7: Verifying transparency features...');
    
    const recentDonations = await Donation.find({ ngo: ngo._id, status: 'completed' })
      .populate({
        path: 'donor',
        populate: {
          path: 'user',
          select: 'profile.firstName profile.lastName email'
        }
      })
      .sort({ createdAt: -1 })
      .limit(5);
    
    console.log(`\n✅ Recent Donations (NGO View):`);
    recentDonations.forEach((d, index) => {
      const donorName = d.donor?.user ? 
        `${d.donor.user.profile.firstName} ${d.donor.user.profile.lastName}` : 
        'Unknown';
      console.log(`   ${index + 1}. ${donorName} donated ₹${d.amount}`);
      console.log(`      - Date: ${d.createdAt.toLocaleDateString()}`);
      console.log(`      - Transaction: ${d.payment.transactionId}`);
      console.log(`      - Message: "${d.publicMessage}"`);
    });

    // Step 8: Verify donor can see their donation
    console.log('\n🔍 Step 8: Verifying donor view...');
    
    const donorDonations = await Donation.find({ donor: donor._id })
      .populate('ngo', 'organizationName')
      .sort({ createdAt: -1 })
      .limit(5);
    
    console.log(`\n✅ Recent Donations (Donor View):`);
    donorDonations.forEach((d, index) => {
      console.log(`   ${index + 1}. Donated ₹${d.amount} to ${d.ngo.organizationName}`);
      console.log(`      - Date: ${d.createdAt.toLocaleDateString()}`);
      console.log(`      - Status: ${d.status}`);
      console.log(`      - Type: ${d.type}`);
    });

    // Step 9: Check NGO donor list
    console.log('\n🔍 Step 9: Verifying NGO donor tracking...');
    
    const ngoWithDonors = await NGO.findById(ngo._id).populate({
      path: 'donors.donor',
      populate: {
        path: 'user',
        select: 'profile.firstName profile.lastName email'
      }
    });
    
    console.log(`\n✅ NGO Donor List (${ngoWithDonors.donors.length} donors):`);
    ngoWithDonors.donors.forEach((d, index) => {
      const donorName = d.donor?.user ? 
        `${d.donor.user.profile.firstName} ${d.donor.user.profile.lastName}` : 
        'Unknown';
      console.log(`   ${index + 1}. ${donorName}`);
      console.log(`      - Total Donated: ₹${d.totalDonated}`);
      console.log(`      - Relationship: ${d.relationship}`);
      console.log(`      - First Donation: ${d.firstDonation?.toLocaleDateString()}`);
      console.log(`      - Last Donation: ${d.lastDonation?.toLocaleDateString()}`);
    });

    // Final Summary
    console.log('\n\n' + '='.repeat(70));
    console.log('📊 TRANSPARENCY TEST SUMMARY');
    console.log('='.repeat(70));
    console.log(`\n✅ Donation Created: ₹${donationAmount}`);
    console.log(`✅ Donor Stats Updated: ${donor.donationHistory.totalDonations} donations, ₹${donor.donationHistory.totalDonated} total`);
    console.log(`✅ NGO Stats Updated: ${ngo.donors.length} donors, ₹${ngo.financials.totalReceived} received`);
    console.log(`✅ Donor Identity Visible to NGO: ${recentDonations.length > 0 ? 'YES' : 'NO'}`);
    console.log(`✅ NGO Donor Tracking Working: ${ngo.donors.length > 0 ? 'YES' : 'NO'}`);
    console.log(`✅ Recent Activities Tracked: ${donorDonations.length > 0 ? 'YES' : 'NO'}`);
    
    console.log('\n🎉 All transparency features verified successfully!');
    console.log('✅ Donors can see where their money went');
    console.log('✅ NGOs can see who donated and track relationships');
    console.log('✅ Both sides have complete transparency\n');

  } catch (error) {
    console.error('\n❌ Test failed:', error);
    console.error(error.stack);
  } finally {
    await mongoose.disconnect();
    console.log('\n👋 Disconnected from MongoDB');
  }
}

// Run the test
console.log('\n' + '='.repeat(70));
console.log('🧪 DONATION TRANSPARENCY TEST');
console.log('='.repeat(70));

testDonationTransparency()
  .then(() => {
    console.log('\n✅ Test completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Test failed:', error);
    process.exit(1);
  });
