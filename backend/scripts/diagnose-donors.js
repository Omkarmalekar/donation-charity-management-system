const mongoose = require('mongoose');
const path = require('path');
const NGO = require('../models/NGO');
const Donation = require('../models/Donation');
const Donor = require('../models/Donor');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });

async function diagnoseDonors() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB\n');

    // Get all NGOs
    const ngos = await NGO.find();
    console.log(`📋 Found ${ngos.length} NGOs\n`);

    for (const ngo of ngos) {
      console.log(`\n${'='.repeat(60)}`);
      console.log(`NGO: ${ngo.organizationName}`);
      console.log(`ID: ${ngo._id}`);
      console.log(`${'='.repeat(60)}\n`);

      // Get donations for this NGO
      const donations = await Donation.find({ 
        ngo: ngo._id, 
        status: 'completed' 
      }).populate('donor');

      console.log(`💰 Donations in Donation collection: ${donations.length}`);
      console.log(`👥 Donors in NGO.donors array: ${ngo.donors.length}\n`);

      if (donations.length > 0) {
        console.log('📋 DONATIONS FROM DONATION COLLECTION:');
        const donorIds = new Set();
        
        donations.forEach((donation, index) => {
          if (donation.donor) {
            donorIds.add(donation.donor._id.toString());
            console.log(`   ${index + 1}. Donor ID: ${donation.donor._id} - Amount: ₹${donation.amount} - Date: ${new Date(donation.createdAt).toLocaleDateString()}`);
          } else {
            console.log(`   ${index + 1}. ⚠️ Donation ${donation._id} has no donor reference!`);
          }
        });

        console.log(`\n📊 Unique donors who donated: ${donorIds.size}\n`);

        console.log('📋 DONORS IN NGO.DONORS ARRAY:');
        if (ngo.donors.length === 0) {
          console.log('   ⚠️ NGO.donors array is EMPTY!\n');
        } else {
          ngo.donors.forEach((donorEntry, index) => {
            console.log(`   ${index + 1}. Donor ID: ${donorEntry.donor} - Total: ₹${donorEntry.totalDonated} - First: ${new Date(donorEntry.firstDonation).toLocaleDateString()}`);
          });
        }

        // Check for mismatches
        console.log('\n🔍 DIAGNOSIS:');
        if (donations.length > 0 && ngo.donors.length === 0) {
          console.log('   ❌ PROBLEM FOUND: Donations exist but NGO.donors array is empty!');
          console.log('   💡 FIX: Need to rebuild NGO.donors array from existing donations');
          
          // Show what the donors array SHOULD contain
          console.log('\n   📝 NGO.donors array SHOULD contain:');
          const donorStats = {};
          
          donations.forEach(donation => {
            if (donation.donor) {
              const donorId = donation.donor._id.toString();
              if (!donorStats[donorId]) {
                donorStats[donorId] = {
                  totalDonated: 0,
                  firstDonation: donation.createdAt,
                  lastDonation: donation.createdAt,
                  count: 0
                };
              }
              donorStats[donorId].totalDonated += donation.amount;
              donorStats[donorId].count += 1;
              if (donation.createdAt < donorStats[donorId].firstDonation) {
                donorStats[donorId].firstDonation = donation.createdAt;
              }
              if (donation.createdAt > donorStats[donorId].lastDonation) {
                donorStats[donorId].lastDonation = donation.createdAt;
              }
            }
          });

          Object.entries(donorStats).forEach(([donorId, stats], index) => {
            console.log(`   ${index + 1}. Donor ${donorId.substring(0, 8)}... - ₹${stats.totalDonated} (${stats.count} donations)`);
          });

        } else if (donations.length === ngo.donors.length) {
          console.log('   ✅ Donor counts match');
        } else {
          console.log(`   ⚠️ Mismatch: ${donations.length} donations but ${ngo.donors.length} donor entries`);
        }
      } else {
        console.log('   No completed donations for this NGO');
      }
    }

    console.log(`\n${'='.repeat(60)}`);
    console.log('DIAGNOSIS COMPLETE');
    console.log(`${'='.repeat(60)}\n`);

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await mongoose.connection.close();
    console.log('✅ Database connection closed');
  }
}

// Run the diagnostic
diagnoseDonors();
