require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const User = require('../models/User');
const Donor = require('../models/Donor');

async function createTestUser() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/donorconnect');
    console.log('✅ Connected to MongoDB');

    // Check if user already exists
    const existingUser = await User.findOne({ email: 'test@example.com' });
    if (existingUser) {
      console.log('ℹ️  Test user already exists');
      process.exit(0);
    }

    // Create test user
    const user = new User({
      email: 'test@example.com',
      password: 'password123',
      role: 'donor',
      profile: {
        firstName: 'Test',
        lastName: 'User'
      },
      isVerified: true
    });

    await user.save();
    console.log('✅ Created test user');

    // Create donor profile
    const donor = new Donor({
      user: user._id,
      donorType: 'individual'
    });

    await donor.save();
    console.log('✅ Created donor profile');

    console.log('\n🎉 Test user created successfully!');
    console.log('Email: test@example.com');
    console.log('Password: password123');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

createTestUser();