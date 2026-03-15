const mongoose = require('mongoose');
const path = require('path');
const NGO = require('../models/NGO');
const Donation = require('../models/Donation');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });

async function rebuildDonors() {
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

      // Get all completed donations for this NGO
      const donations = await Donation.find({ 
        ngo: ngo._id, 
        status: 'completed' 
      }).sort({ createdAt: 1 }); // Sort by oldest first

      console.log(`💰 Total completed donations: ${donations.length}`);
      console.log(`👥 Current donors in array: ${ngo.donors.length}\n`);

      if (donations.length === 0) {
        console.log('   No donations to process\n');
        continue;
      }

      // Build donor statistics from donations
      const donorStats = {};
      
      donations.forEach(donation => {
        if (donation.donor) {
          const donorId = donation.donor.toString();
          
          if (!donorStats[donorId]) {
            donorStats[donorId] = {
              donor: donation.donor,
              totalDonated: 0,
              firstDonation: donation.createdAt,
              lastDonation: donation.createdAt,
              count: 0,
              hasRecurring: false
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
          
          if (donation.type === 'recurring') {
            donorStats[donorId].hasRecurring = true;
          }
        }
      });

      const uniqueDonors = Object.keys(donorStats).length;
      console.log(`📊 Unique donors who donated: ${uniqueDonors}`);
      console.log(`\n📝 Rebuilding donors array...\n`);

      // Rebuild the donors array
      ngo.donors = Object.entries(donorStats).map(([donorId, stats], index) => {
        console.log(`   ${index + 1}. Donor ${donorId.substring(0, 8)}... - ₹${stats.totalDonated} (${stats.count} donations)`);
        
        return {
          donor: stats.donor,
          totalDonated: stats.totalDonated,
          firstDonation: stats.firstDonation,
          lastDonation: stats.lastDonation,
          relationship: stats.hasRecurring ? 'recurring' : (stats.count > 1 ? 'repeat' : 'one-time')
        };
      });

      // Also update the total received in financials
      const totalReceived = donations.reduce((sum, d) => sum + d.amount, 0);
      ngo.financials.totalReceived = totalReceived;

      console.log(`\n💾 Saving NGO with ${ngo.donors.length} donors and ₹${totalReceived} total received...`);
      
      await ngo.save();
      
      console.log('✅ NGO donors array rebuilt successfully!\n');
    }

    console.log(`\n${'='.repeat(60)}`);
    console.log('✅ REBUILD COMPLETE - All NGO donors arrays have been synchronized with actual donations');
    console.log(`${'='.repeat(60)}\n`);

  } catch (error) {
    console.error('❌ Error:', error);
    console.error('Stack:', error.stack);
  } finally {
    await mongoose.connection.close();
    console.log('✅ Database connection closed');
  }
}

// Run the rebuild
rebuildDonors();
