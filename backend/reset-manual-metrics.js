const mongoose = require('mongoose');
const NGO = require('./models/NGO');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

async function resetManualMetrics() {
  try {
    // Connect to MongoDB
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/donor-ngo-platform';
    if (!process.env.MONGODB_URI) {
      console.log('⚠️  MONGODB_URI not found in .env, using default: mongodb://localhost:27017/donor-ngo-platform');
    }
    await mongoose.connect(mongoUri);
    console.log('✅ Connected to MongoDB');

    // Find all NGOs
    const ngos = await NGO.find({});
    console.log(`\n📋 Found ${ngos.length} NGO(s)`);

    for (const ngo of ngos) {
      console.log(`\n🏢 NGO: ${ngo.organizationName}`);
      console.log(`   Current Manual Metrics:`);
      console.log(`   - Lives Impacted: ${ngo.analytics?.impactMetrics?.beneficiariesReached || 0}`);
      console.log(`   - Projects Completed: ${ngo.analytics?.impactMetrics?.projectsCompleted || 0}`);
      console.log(`   - Communities Served: ${ngo.analytics?.impactMetrics?.communitiesServed || 0}`);
      console.log(`   - Volunteers Engaged: ${ngo.analytics?.impactMetrics?.volunteersEngaged || 0}`);

      // Reset to zero
      if (!ngo.analytics) ngo.analytics = {};
      if (!ngo.analytics.impactMetrics) ngo.analytics.impactMetrics = {};
      
      ngo.analytics.impactMetrics.beneficiariesReached = 0;
      ngo.analytics.impactMetrics.projectsCompleted = 0;
      ngo.analytics.impactMetrics.communitiesServed = 0;
      ngo.analytics.impactMetrics.volunteersEngaged = 0;

      await ngo.save();
      console.log(`   ✅ Reset all manual metrics to 0`);
    }

    console.log(`\n✅ All manual metrics have been reset!`);
    console.log(`\n💡 Note: These metrics should be updated by NGOs through the "Update Impact Metrics" feature.`);
    console.log(`   Real donation data (Total Donations, Active Donors) is calculated automatically.`);
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await mongoose.connection.close();
    console.log('\n👋 Disconnected from MongoDB');
  }
}

// Run the script
resetManualMetrics();
