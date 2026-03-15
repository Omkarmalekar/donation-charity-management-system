/**
 * Debug script to check why recent donations aren't showing
 * 
 * This script checks:
 * 1. Are donations being created with correct status?
 * 2. Are donations properly linked to NGO?
 * 3. Are donor details populated correctly?
 * 4. Is the query returning the donations?
 */

require('dotenv').config();
const mongoose = require('mongoose');
const Donation = require('./models/Donation');
const Donor = require('./models/Donor');
const NGO = require('./models/NGO');
const User = require('./models/User');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/donation-platform';

async function debugRecentDonations() {
  try {
    console.log('\n🔍 DEBUGGING RECENT DONATIONS ISSUE\n');
    console.log('=' .repeat(70));
    
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    // Step 1: Check all donations
    console.log('📊 STEP 1: Checking all donations in database...\n');
    const allDonations = await Donation.find({}).sort({ createdAt: -1 });
    console.log(`Found ${allDonations.length} total donations`);
    
    if (allDonations.length > 0) {
      console.log('\nLatest 5 donations:');
      allDonations.slice(0, 5).forEach((d, i) => {
        console.log(`  ${i + 1}. ID: ${d._id}`);
        console.log(`     Amount: ₹${d.amount}`);
        console.log(`     Status: ${d.status}`);
        console.log(`     NGO: ${d.ngo}`);
        console.log(`     Donor: ${d.donor}`);
        console.log(`     Created: ${d.createdAt}`);
        console.log('');
      });
    }

    // Step 2: Check completed donations
    console.log('\n📊 STEP 2: Checking COMPLETED donations...\n');
    const completedDonations = await Donation.find({ status: 'completed' }).sort({ createdAt: -1 });
    console.log(`Found ${completedDonations.length} completed donations`);
    
    if (completedDonations.length === 0) {
      console.log('❌ NO COMPLETED DONATIONS FOUND!');
      console.log('   This is the problem - donations are not being marked as "completed"');
      console.log('   Check the donation processing code to ensure status is set to "completed"');
    }

    // Step 3: Check NGOs
    console.log('\n📊 STEP 3: Checking NGOs...\n');
    const ngos = await NGO.find({});
    console.log(`Found ${ngos.length} NGOs`);
    
    if (ngos.length > 0) {
      for (const ngo of ngos) {
        console.log(`\nNGO: ${ngo.organizationName} (${ngo._id})`);
        
        // Check donations for this NGO
        const ngoDonations = await Donation.find({ 
          ngo: ngo._id, 
          status: 'completed' 
        })
        .populate('donor', 'user')
        .populate({
          path: 'donor',
          populate: {
            path: 'user',
            select: 'profile.firstName profile.lastName email'
          }
        })
        .sort({ createdAt: -1 });
        
        console.log(`  Completed donations: ${ngoDonations.length}`);
        
        if (ngoDonations.length > 0) {
          console.log('  Recent donations:');
          ngoDonations.slice(0, 3).forEach((d, i) => {
            const donorName = d.donor?.user ? 
              `${d.donor.user.profile?.firstName || ''} ${d.donor.user.profile?.lastName || ''}`.trim() : 
              'No donor info';
            console.log(`    ${i + 1}. ${donorName} - ₹${d.amount}`);
            console.log(`       Donor populated: ${!!d.donor}`);
            console.log(`       User populated: ${!!d.donor?.user}`);
            console.log(`       Has firstName: ${!!d.donor?.user?.profile?.firstName}`);
            console.log(`       Has lastName: ${!!d.donor?.user?.profile?.lastName}`);
          });
        } else {
          console.log('  ⚠️ No completed donations for this NGO');
        }
      }
    }

    // Step 4: Check pending donations
    console.log('\n📊 STEP 4: Checking PENDING donations...\n');
    const pendingDonations = await Donation.find({ status: 'pending' }).sort({ createdAt: -1 });
    console.log(`Found ${pendingDonations.length} pending donations`);
    
    if (pendingDonations.length > 0) {
      console.log('\n⚠️ PENDING DONATIONS FOUND:');
      console.log('These donations have not been processed yet.');
      console.log('They need to be processed via POST /api/donation/:id/process');
      console.log('\nPending donations:');
      pendingDonations.slice(0, 5).forEach((d, i) => {
        console.log(`  ${i + 1}. ID: ${d._id}`);
        console.log(`     Amount: ₹${d.amount}`);
        console.log(`     Created: ${d.createdAt}`);
        console.log(`     Payment Status: ${d.payment?.status || 'unknown'}`);
        console.log('');
      });
    }

    // Step 5: Test the actual query used in dashboard
    console.log('\n📊 STEP 5: Testing dashboard query...\n');
    
    if (ngos.length > 0) {
      const testNGO = ngos[0];
      console.log(`Testing with NGO: ${testNGO.organizationName}`);
      
      const dashboardDonations = await Donation.find({ 
        ngo: testNGO._id, 
        status: 'completed' 
      })
      .populate('donor', 'user')
      .populate({
        path: 'donor',
        populate: {
          path: 'user',
          select: 'profile.firstName profile.lastName email'
        }
      })
      .sort({ createdAt: -1 });
      
      console.log(`\nQuery returned: ${dashboardDonations.length} donations`);
      
      if (dashboardDonations.length > 0) {
        console.log('✅ Query is working! Recent donations:');
        const recentDonations = dashboardDonations.slice(0, 10);
        recentDonations.forEach((d, i) => {
          const donorName = d.donor?.user ? 
            `${d.donor.user.profile?.firstName || ''} ${d.donor.user.profile?.lastName || ''}`.trim() : 
            'Unknown';
          console.log(`  ${i + 1}. ${donorName} - ₹${d.amount} - ${new Date(d.createdAt).toLocaleString()}`);
        });
      } else {
        console.log('❌ Query returned no results');
        console.log('\nPossible reasons:');
        console.log('  1. No donations with status="completed" for this NGO');
        console.log('  2. Donations exist but are pending/failed');
        console.log('  3. Donations exist but linked to different NGO');
      }
    }

    // Summary
    console.log('\n' + '='.repeat(70));
    console.log('📋 SUMMARY');
    console.log('='.repeat(70));
    console.log(`Total donations: ${allDonations.length}`);
    console.log(`Completed donations: ${completedDonations.length}`);
    console.log(`Pending donations: ${pendingDonations.length}`);
    console.log(`Total NGOs: ${ngos.length}`);
    
    if (completedDonations.length === 0 && allDonations.length > 0) {
      console.log('\n⚠️ ISSUE IDENTIFIED:');
      console.log('  Donations exist but NONE are marked as "completed"');
      console.log('  This means they are still pending or failed.');
      console.log('\n💡 SOLUTION:');
      console.log('  Process the donations via the payment endpoint:');
      console.log('  POST /api/donation/:id/process');
      console.log('  with body: { paymentMethod: "credit_card", paymentToken: "test_token" }');
    } else if (completedDonations.length === 0) {
      console.log('\n⚠️ ISSUE: No donations in database at all');
      console.log('  Create a donation first via POST /api/donation/create');
    } else {
      console.log('\n✅ Completed donations exist!');
      console.log('  If they are not showing in the UI, check:');
      console.log('  1. Frontend is calling correct API endpoint');
      console.log('  2. NGO user is logged in correctly');
      console.log('  3. Socket connection is working for real-time updates');
    }
    console.log('');

  } catch (error) {
    console.error('\n❌ Error:', error);
    console.error(error.stack);
  } finally {
    await mongoose.disconnect();
    console.log('👋 Disconnected from MongoDB\n');
  }
}

// Run the debug script
debugRecentDonations()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Script failed:', error);
    process.exit(1);
  });
