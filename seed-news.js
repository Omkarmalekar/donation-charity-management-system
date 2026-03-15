const mongoose = require('mongoose');
const Campaign = require('./backend/models/Campaign');
const NGO = require('./backend/models/NGO');
const User = require('./backend/models/User');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, 'backend', '.env') });

const seedNews = async () => {
    try {
        const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/donorconnect';
        await mongoose.connect(uri);
        console.log('✅ Connected to MongoDB');

        // Check if we have an NGO
        let ngo = await NGO.findOne();

        if (!ngo) {
            console.log('🏗️ No NGO found. Creating a dummy NGO user first...');
            const ngoUser = new User({
                email: 'ngo@example.com',
                password: 'password123',
                role: 'ngo',
                isVerified: true,
                profile: {
                    firstName: 'Helping',
                    lastName: 'Hands'
                }
            });
            await ngoUser.save();

            ngo = new NGO({
                user: ngoUser._id,
                organizationName: 'Helping Hands Foundation',
                description: 'A global NGO helping children and elderly.',
                mission: 'To make the world a better place.',
                categories: ['Child Welfare', 'Healthcare'],
                location: {
                    city: 'Mumbai',
                    country: 'India'
                },
                verification: {
                    status: 'verified'
                }
            });
            await ngo.save();
            console.log('✅ Dummy NGO created');
        }

        const newsItems = [
            {
                ngo: ngo._id,
                title: 'Healthcare for All 2026',
                description: 'A major initiative to provide free health checkups in remote villages.',
                targetAmount: 500000,
                endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
                category: 'Healthcare',
                updates: [
                    {
                        title: 'First 10 Villages Covered!',
                        content: 'We have successfully reached the first milestone of our healthcare project.',
                        postedAt: new Date()
                    }
                ]
            },
            {
                ngo: ngo._id,
                title: 'Education Scholarship Fund',
                description: 'Providing scholarships to 100 meritorious students from underprivileged backgrounds.',
                targetAmount: 200000,
                endDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
                category: 'Education',
                updates: [
                    {
                        title: 'Application Process Started',
                        content: 'Students can now apply for the scholarship online.',
                        postedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000)
                    }
                ]
            },
            {
                ngo: ngo._id,
                title: 'Clean Water Initiative',
                description: 'Installing solar-powered water pumps in dry regions.',
                targetAmount: 350000,
                endDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
                category: 'Clean Water',
                updates: [
                    {
                        title: 'Solar Panels Arrived',
                        content: 'Equipment for the first 5 pumps has arrived at the site.',
                        postedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
                    }
                ]
            }
        ];

        for (const item of newsItems) {
            const existing = await Campaign.findOne({ title: item.title });
            if (!existing) {
                await new Campaign(item).save();
                console.log(`✅ Created: ${item.title}`);
            } else {
                console.log(`⚠️ Skipped: ${item.title} (already exists)`);
            }
        }

        console.log('🚀 Seed successful! News ticker will now show real data.');
        process.exit(0);
    } catch (error) {
        console.error('🚨 Error seeding news:', error);
        process.exit(1);
    }
};

seedNews();
