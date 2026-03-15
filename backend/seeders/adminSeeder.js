const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

const createAdmin = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/donor-ngo-platform');
    console.log('✅ Connected to MongoDB');
    
    // Check if admin already exists
    const existingAdmin = await User.findOne({ email: 'admin@example.com' });
    if (existingAdmin) {
      console.log('✅ Admin user already exists');
      console.log('📧 Email: admin@example.com');
      console.log('🔑 Password: admin123');
      process.exit(0);
    }

    // Create admin user (password will be hashed by model pre-save hook)
    const admin = new User({
      email: "admin@example.com",
      password: "admin123", // Plain text - model will hash it automatically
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
    console.log("✅ Admin user created successfully!");
    console.log('📧 Email: admin@example.com');
    console.log('🔑 Password: admin123');
    console.log('⚠️  Please change the password after first login');
    process.exit(0);
  } catch (error) {
    console.error("❌ Error creating admin user:", error);
    process.exit(1);
  }
};

createAdmin();
