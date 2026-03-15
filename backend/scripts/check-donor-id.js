const mongoose = require('mongoose');
const path = require('path');
const NGO = require('../models/NGO');
const Donor = require('../models/Donor');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });

async function checkDonorId() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB\n');

    // Get the Gaurav NGO
    const ngo = await NGO.findOne({ organizationName: 'Gaurav' });
    console.log(`📋 NGO: ${ngo.organizationName}`);
    console.log(`📊 Donors in array: ${ngo.donors.length}\n`);

    // Check each donor in the array
    for (let i = 0; i < ngo.donors.length; i++) {
      const donorEntry = ngo.donors[i];
      console.log(`${i + 1}. Donor Entry:`);
      console.log(`   - Donor ID in NGO array: ${donorEntry.donor}`);
      console.log(`   - Total donated: ₹${donorEntry.totalDonated}`);
      
      // Try to find this donor
      const donor = await Donor.findById(donorEntry.donor);
      console.log(`   - Donor exists in DB: ${donor ? 'YES' : 'NO'}`);
      
      if (donor) {
        console.log(`   - Donor user: ${donor.user}`);
        console.log(`   - Donor name: ${donor.user ? 'Has user' : 'No user'}`);
      } else {
        console.log(`   - ❌ This donor ID does not exist in the Donor collection!`);
        
        // Search for donors with similar characteristics
        console.log(`   - 🔍 Looking for donors who might match...`);
        const similarDonors = await Donor.find({
          'donationHistory.totalDonated': { $gte: donorEntry.totalDonated - 1000, $lte: donorEntry.totalDonated + 1000 }
        }).limit(5);
        
        console.log(`   - Found ${similarDonors.length} donors with similar donation totals:`);
        similarDonors.forEach(d => {
          console.log(`     * ${d._id} - Total: ₹${d.donationHistory.totalDonated}`);
        });
      }
      console.log('');
    }

    // Also check the specific donor ID that failed
    const failedDonorId = '68e9e09a03807d5b0e066625';
    console.log(`🔍 Checking the failed donor ID: ${failedDonorId}`);
    const failedDonor = await Donor.findById(failedDonorId);
    console.log(`   - Exists in DB: ${failedDonor ? 'YES' : 'NO'}`);
    
    if (failedDonor) {
      console.log(`   - User: ${failedDonor.user}`);
      console.log(`   - Total donated: ₹${failedDonor.donationHistory.totalDonated}`);
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await mongoose.connection.close();
    console.log('\n✅ Database connection closed');
  }
}

checkDonorId();