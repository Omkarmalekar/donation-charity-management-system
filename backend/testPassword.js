const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');

const testPassword = async () => {
  try {
    console.log('🔄 Connecting to MongoDB...');
    await mongoose.connect('mongodb://localhost:27017/donor-ngo-platform');
    console.log('✅ Connected to MongoDB');
    
    const admin = await User.findOne({ email: 'admin@example.com' });
    if (!admin) {
      console.log('❌ Admin user not found');
      return;
    }
    
    console.log('🔍 Testing password comparison...');
    console.log('📧 Email:', admin.email);
    console.log('🔐 Stored hash:', admin.password.substring(0, 20) + '...');
    
    // Test password comparison
    const testPassword = 'admin123';
    console.log('🧪 Testing password:', testPassword);
    
    // Method 1: Direct bcrypt compare
    const isMatch1 = await bcrypt.compare(testPassword, admin.password);
    console.log('✅ Direct bcrypt.compare:', isMatch1);
    
    // Method 2: Using User model method (if exists)
    if (admin.comparePassword) {
      const isMatch2 = await admin.comparePassword(testPassword);
      console.log('✅ User.comparePassword method:', isMatch2);
    } else {
      console.log('⚠️  User.comparePassword method not found');
    }
    
    // Test with wrong password
    const isMatch3 = await bcrypt.compare('wrongpassword', admin.password);
    console.log('❌ Wrong password test:', isMatch3);
    
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err);
    process.exit(1);
  }
};

testPassword();
