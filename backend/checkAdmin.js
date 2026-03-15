const mongoose = require('mongoose');
const User = require('./models/User');

const checkAdmin = async () => {
  try {
    console.log('🔄 Connecting to MongoDB...');
    await mongoose.connect('mongodb://localhost:27017/donor-ngo-platform');
    console.log('✅ Connected to MongoDB');
    
    console.log('🔍 Searching for admin user...');
    const admin = await User.findOne({ email: 'admin@example.com' });
    
    if (admin) {
      console.log('✅ Admin user found:');
      console.log('📧 Email:', admin.email);
      console.log('🔑 Role:', admin.role);
      console.log('✅ Verified:', admin.isVerified);
      console.log('🆔 ID:', admin._id);
      console.log('👤 Profile:', admin.profile);
      console.log('🔐 Password Hash:', admin.password ? 'Present' : 'Missing');
    } else {
      console.log('❌ Admin user not found');
      
      // Check if any users exist
      const userCount = await User.countDocuments();
      console.log('👥 Total users in database:', userCount);
      
      if (userCount > 0) {
        const allUsers = await User.find({}, 'email role').limit(5);
        console.log('📋 Sample users:');
        allUsers.forEach(user => {
          console.log(`  - ${user.email} (${user.role})`);
        });
      }
    }
    
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
    process.exit(0);
  } catch (err) {
    console.error('❌ Database error:', err.message);
    console.error('📍 Error details:', err);
    process.exit(1);
  }
};

checkAdmin();
