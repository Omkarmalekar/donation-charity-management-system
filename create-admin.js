const mongoose = require('mongoose');
const User = require('./backend/models/User');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, 'backend', '.env') });

const createAdmin = async () => {
    try {
        const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/donor-ngo-platform';
        console.log(`Connecting to MongoDB at: ${uri}`);
        await mongoose.connect(uri, {
            useNewUrlParser: true,
            useUnifiedTopology: true,
        });
        console.log('✅ Connected to MongoDB');

        const adminEmail = 'omalekar2083@gmail.com';
        const adminPassword = '123456';

        // Check if admin already exists
        const existingAdmin = await User.findOne({ email: adminEmail });
        if (existingAdmin) {
            console.log('⚠️ Admin user already exists');
            process.exit(0);
        }

        const admin = new User({
            email: adminEmail,
            password: adminPassword,
            role: 'admin',
            isVerified: true,
            profile: {
                firstName: 'System',
                lastName: 'Admin'
            }
        });

        await admin.save();
        console.log('✅ Admin user created successfully');
        console.log('---------------------------');
        console.log(`Email: ${adminEmail}`);
        console.log(`Password: ${adminPassword}`);
        console.log('---------------------------');

        process.exit(0);
    } catch (error) {
        console.error('🚨 Error creating admin:', error);
        process.exit(1);
    }
};

createAdmin();
