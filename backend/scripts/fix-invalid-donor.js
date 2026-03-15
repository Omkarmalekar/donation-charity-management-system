const mongoose = require('mongoose');
const path = require('path');
const NGO = require('../models/NGO');
const Donor = require('../models/Donor');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });

async function fixInvalidDonor() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB\n');

    // Get the Gaurav NGO
    const ngo = await NGO.findOne({ organizationName: 'Gaurav' });
    console.log(`📋 NGO: ${ngo.organizationName}`);
    console.log(`📊 Current donors in array: ${ngo.donors.length}\n`);

    console.log('🔍 Current donor entries:');
    ngo.donors.forEach((entry, index) => {
      console.log(`   ${index + 1}. ID: ${entry.donor} - Total: ₹${entry.totalDonated}`);
    });

    // Remove invalid donor entries (those that don't exist as Donor records)
    const validDonorEntries = [];
    
    for (const donorEntry of ngo.donors) {
      console.log(`\n🔍 Checking donor: ${donorEntry.donor}`);
      
      const donor = await Donor.findById(donorEntry.donor);
      if (donor) {
        console.log(`   ✅ Valid - keeping this entry`);
        validDonorEntries.push(donorEntry);
      } else {
        console.log(`   ❌ Invalid - this ID doesn't exist in Donor collection`);
        console.log(`   🗑️ Removing entry: ₹${donorEntry.totalDonated} donated`);
      }
    }

    // Update the NGO's donors array
    ngo.donors = validDonorEntries;
    
    console.log(`\n💾 Updating NGO donors array:`);
    console.log(`   - Before: ${ngo.donors.length + (ngo.donors.length - validDonorEntries.length)} entries`);
    console.log(`   - After: ${validDonorEntries.length} entries`);
    console.log(`   - Removed: ${(ngo.donors.length + (ngo.donors.length - validDonorEntries.length)) - validDonorEntries.length} invalid entries`);

    await ngo.save();
    console.log('✅ NGO updated successfully!');

    // Show final state
    console.log('\n📊 Final donor entries:');
    ngo.donors.forEach((entry, index) => {
      console.log(`   ${index + 1}. ID: ${entry.donor} - Total: ₹${entry.totalDonated}`);
    });

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await mongoose.connection.close();
    console.log('\n✅ Database connection closed');
  }
}

fixInvalidDonor();