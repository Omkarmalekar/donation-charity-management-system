const mongoose = require('mongoose');
const User = require('../models/User');
const NGO = require('../models/NGO');
require('dotenv').config();

async function createMissingNGOProfiles() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/donor-ngo-platform');
    console.log('📦 Connected to MongoDB');

    // Find all NGO users without corresponding NGO profiles
    const ngoUsers = await User.find({ role: 'ngo' });
    console.log(`Found ${ngoUsers.length} NGO users`);

    for (const user of ngoUsers) {
      // Check if NGO profile already exists
      const existingNGO = await NGO.findOne({ user: user._id });
      
      if (!existingNGO) {
        console.log(`Creating NGO profile for: ${user.email}`);
        
        // Generate a unique registration number
        const registrationNumber = `NGO-${Date.now()}-${Math.random().toString(36).substr(2, 5).toUpperCase()}`;
        
        // Create NGO profile
        const ngo = new NGO({
          user: user._id,
          organizationName: `${user.profile.firstName} ${user.profile.lastName} Foundation`,
          registrationNumber,
          description: `${user.profile.firstName} ${user.profile.lastName} Foundation is committed to making a positive impact in the community.`,
          mission: 'To create positive change and help those in need.',
          categories: ['Community Development'],
          location: {
            city: 'Not specified',
            state: 'Not specified',
            country: 'Not specified'
          },
          contact: {
            email: user.email,
            phone: user.profile.phone || 'Not provided'
          },
          verification: {
            status: 'verified' // Set as verified for testing
          },
          financials: {
            totalReceived: Math.floor(Math.random() * 100000) + 10000, // Random amount for demo
            totalDisbursed: 0,
            transparencyScore: Math.floor(Math.random() * 30) + 70 // Random score 70-100
          },
          analytics: {
            impactMetrics: {
              beneficiariesReached: Math.floor(Math.random() * 1000) + 100,
              projectsCompleted: Math.floor(Math.random() * 10) + 1,
              communitiesServed: Math.floor(Math.random() * 5) + 1,
              volunteersEngaged: Math.floor(Math.random() * 50) + 10
            }
          },
          rating: {
            overall: (Math.random() * 1.5 + 3.5).toFixed(1), // Random rating 3.5-5.0
            transparency: (Math.random() * 1.5 + 3.5).toFixed(1),
            impact: (Math.random() * 1.5 + 3.5).toFixed(1),
            efficiency: (Math.random() * 1.5 + 3.5).toFixed(1),
            communication: (Math.random() * 1.5 + 3.5).toFixed(1),
            totalReviews: Math.floor(Math.random() * 50) + 10
          }
        });

        await ngo.save();
        console.log(`✅ Created NGO profile for ${user.email}`);
      } else {
        console.log(`NGO profile already exists for ${user.email}`);
      }
    }

    // Display summary
    const totalNGOs = await NGO.countDocuments();
    const verifiedNGOs = await NGO.countDocuments({ 'verification.status': 'verified' });
    const pendingNGOs = await NGO.countDocuments({ 'verification.status': 'pending' });
    
    console.log('\n📊 Final Summary:');
    console.log(`Total NGO profiles: ${totalNGOs}`);
    console.log(`Verified NGOs: ${verifiedNGOs}`);
    console.log(`Pending NGOs: ${pendingNGOs}`);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating NGO profiles:', error);
    process.exit(1);
  }
}

// Run the script
createMissingNGOProfiles();
