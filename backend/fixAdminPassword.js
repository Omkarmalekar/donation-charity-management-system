const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');

const fixAdminPassword = async () => {
  try {
    console.log('🔄 Connecting to MongoDB...');
    await mongoose.connect('mongodb://localhost:27017/donor-ngo-platform');
    console.log('✅ Connected to MongoDB');
    
    // Delete existing admin user
    await User.deleteOne({ email: 'admin@example.com' });
    console.log('🗑️  Deleted existing admin user');
    
    // Create new admin user with plain text password (model will hash it)
    console.log('🔐 Creating admin with plain text password (model will hash it)');
    
    const admin = new User({
      email: "admin@example.com",
      password: "admin123", // Plain text - model will hash it
      role: "admin",
      isVerified: true,
      profile: {
        firstName: "Admin",
        lastName: "User",
        bio: "System Administrator",
        avatar: null
      }
    });
    
    await admin.save();
    console.log('✅ Created new admin user');
    
    // Test the password
    const testAdmin = await User.findOne({ email: 'admin@example.com' });
    const isMatch = await bcrypt.compare('admin123', testAdmin.password);
    console.log('🧪 Password test:', isMatch ? '✅ SUCCESS' : '❌ FAILED');
    
    if (isMatch) {
      console.log('🎉 Admin user is ready!');
      console.log('📧 Email: admin@example.com');
      console.log('🔑 Password: admin123');
    }
    
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err);
    process.exit(1);
  }
};

fixAdminPassword();
