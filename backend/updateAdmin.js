const mongoose = require('mongoose');
const User = require('./models/User');

const updateAdmin = async () => {
  try {
    await mongoose.connect('mongodb://localhost:27017/donor-ngo-platform');
    console.log('✅ Connected to MongoDB');
    
    const admin = await User.findOne({ email: 'admin@example.com' });
    if (admin) {
      admin.profile = {
        firstName: "Admin",
        lastName: "User",
        bio: "System Administrator",
        avatar: null
      };
      await admin.save();
      console.log('✅ Admin user updated successfully!');
      console.log('👤 Name:', admin.profile.firstName, admin.profile.lastName);
    } else {
      console.log('❌ Admin user not found');
    }
    process.exit(0);
  } catch (err) {
    console.error('❌ Database error:', err);
    process.exit(1);
  }
};

updateAdmin();
