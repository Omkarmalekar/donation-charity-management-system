const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const NGO = require('../models/NGO');
require('dotenv').config();

const sampleNGOs = [
  {
    organizationName: 'Education for All Foundation',
    registrationNumber: 'NGO-EDU-001',
    taxId: 'TAX-EDU-001',
    establishedYear: 2015,
    description: 'Providing quality education to underprivileged children worldwide through innovative learning programs, teacher training, and infrastructure development.',
    mission: 'To ensure every child has access to quality education regardless of their socioeconomic background.',
    vision: 'A world where education is a fundamental right accessible to all.',
    categories: ['Education', 'Child Welfare'],
    location: {
      address: '123 Education Street',
      city: 'New York',
      state: 'NY',
      country: 'USA',
      zipCode: '10001'
    },
    contact: {
      phone: '+1-555-0101',
      email: 'contact@educationforall.org',
      website: 'https://educationforall.org',
      socialMedia: {
        facebook: 'educationforall',
        twitter: '@educationforall',
        instagram: 'educationforall'
      }
    },
    verification: {
      status: 'verified',
      verifiedAt: new Date('2023-01-15')
    },
    financials: {
      annualBudget: 500000,
      fundingGoal: 750000,
      totalReceived: 425000,
      totalDisbursed: 380000,
      transparencyScore: 95
    },
    analytics: {
      impactMetrics: {
        beneficiariesReached: 2500,
        projectsCompleted: 15,
        communitiesServed: 8,
        volunteersEngaged: 120
      }
    },
    rating: {
      overall: 4.8,
      transparency: 4.9,
      impact: 4.8,
      efficiency: 4.7,
      communication: 4.8,
      totalReviews: 156
    }
  },
  {
    organizationName: 'Clean Water Initiative',
    registrationNumber: 'NGO-WAT-002',
    taxId: 'TAX-WAT-002',
    establishedYear: 2018,
    description: 'Bringing clean and safe drinking water to rural communities through sustainable water systems, education, and community empowerment programs.',
    mission: 'To provide sustainable access to clean water for underserved communities worldwide.',
    vision: 'A world where clean water is accessible to every person on Earth.',
    categories: ['Environment', 'Community Development', 'Clean Water'],
    location: {
      address: '456 Water Way',
      city: 'San Francisco',
      state: 'CA',
      country: 'USA',
      zipCode: '94102'
    },
    contact: {
      phone: '+1-555-0202',
      email: 'info@cleanwaterinitiative.org',
      website: 'https://cleanwaterinitiative.org',
      socialMedia: {
        facebook: 'cleanwaterinitiative',
        twitter: '@cleanwater',
        instagram: 'cleanwaterinitiative'
      }
    },
    verification: {
      status: 'verified',
      verifiedAt: new Date('2023-02-20')
    },
    financials: {
      annualBudget: 300000,
      fundingGoal: 450000,
      totalReceived: 285000,
      totalDisbursed: 260000,
      transparencyScore: 92
    },
    analytics: {
      impactMetrics: {
        beneficiariesReached: 1800,
        projectsCompleted: 12,
        communitiesServed: 6,
        volunteersEngaged: 85
      }
    },
    rating: {
      overall: 4.7,
      transparency: 4.8,
      impact: 4.7,
      efficiency: 4.6,
      communication: 4.7,
      totalReviews: 98
    }
  },
  {
    organizationName: 'Healthcare Heroes',
    registrationNumber: 'NGO-HLT-003',
    taxId: 'TAX-HLT-003',
    establishedYear: 2020,
    description: 'Providing medical care, supplies, and health education to underserved communities, with a focus on preventive care and emergency response.',
    mission: 'To ensure healthcare accessibility for all, regardless of economic status or geographic location.',
    vision: 'Healthy communities where everyone has access to quality healthcare.',
    categories: ['Healthcare', 'Disaster Relief', 'Community Development'],
    location: {
      address: '789 Health Plaza',
      city: 'Chicago',
      state: 'IL',
      country: 'USA',
      zipCode: '60601'
    },
    contact: {
      phone: '+1-555-0303',
      email: 'support@healthcareheroes.org',
      website: 'https://healthcareheroes.org',
      socialMedia: {
        facebook: 'healthcareheroes',
        twitter: '@healthheroes',
        instagram: 'healthcareheroes'
      }
    },
    verification: {
      status: 'verified',
      verifiedAt: new Date('2023-03-10')
    },
    financials: {
      annualBudget: 800000,
      fundingGoal: 1200000,
      totalReceived: 720000,
      totalDisbursed: 680000,
      transparencyScore: 97
    },
    analytics: {
      impactMetrics: {
        beneficiariesReached: 3200,
        projectsCompleted: 20,
        communitiesServed: 12,
        volunteersEngaged: 200
      }
    },
    rating: {
      overall: 4.9,
      transparency: 4.9,
      impact: 4.9,
      efficiency: 4.8,
      communication: 4.9,
      totalReviews: 234
    }
  },
  {
    organizationName: 'Green Earth Project',
    registrationNumber: 'NGO-ENV-004',
    taxId: 'TAX-ENV-004',
    establishedYear: 2017,
    description: 'Fighting climate change through reforestation, conservation efforts, and environmental education programs that engage communities in sustainable practices.',
    mission: 'To combat climate change through community-driven environmental conservation and education.',
    vision: 'A sustainable planet where humans and nature coexist harmoniously.',
    categories: ['Environment', 'Community Development'],
    location: {
      address: '321 Green Street',
      city: 'Portland',
      state: 'OR',
      country: 'USA',
      zipCode: '97201'
    },
    contact: {
      phone: '+1-555-0404',
      email: 'hello@greenearthproject.org',
      website: 'https://greenearthproject.org',
      socialMedia: {
        facebook: 'greenearthproject',
        twitter: '@greenearth',
        instagram: 'greenearthproject'
      }
    },
    verification: {
      status: 'verified',
      verifiedAt: new Date('2023-01-25')
    },
    financials: {
      annualBudget: 400000,
      fundingGoal: 600000,
      totalReceived: 350000,
      totalDisbursed: 320000,
      transparencyScore: 89
    },
    analytics: {
      impactMetrics: {
        beneficiariesReached: 1500,
        projectsCompleted: 18,
        communitiesServed: 10,
        volunteersEngaged: 150
      }
    },
    rating: {
      overall: 4.6,
      transparency: 4.5,
      impact: 4.7,
      efficiency: 4.6,
      communication: 4.6,
      totalReviews: 87
    }
  },
  {
    organizationName: 'Tech for Good Alliance',
    registrationNumber: 'NGO-TEC-005',
    taxId: 'TAX-TEC-005',
    establishedYear: 2019,
    description: 'Bridging the digital divide by providing technology access, digital literacy training, and innovative solutions for social challenges.',
    mission: 'To democratize technology access and empower communities through digital innovation.',
    vision: 'A digitally inclusive world where technology serves as a catalyst for social good.',
    categories: ['Technology', 'Education', 'Community Development'],
    location: {
      address: '555 Innovation Drive',
      city: 'Austin',
      state: 'TX',
      country: 'USA',
      zipCode: '73301'
    },
    contact: {
      phone: '+1-555-0505',
      email: 'contact@techforgood.org',
      website: 'https://techforgoodalliance.org',
      socialMedia: {
        facebook: 'techforgoodalliance',
        twitter: '@techforgood',
        instagram: 'techforgoodalliance'
      }
    },
    verification: {
      status: 'verified',
      verifiedAt: new Date('2023-04-05')
    },
    financials: {
      annualBudget: 600000,
      fundingGoal: 900000,
      totalReceived: 520000,
      totalDisbursed: 480000,
      transparencyScore: 94
    },
    analytics: {
      impactMetrics: {
        beneficiariesReached: 2100,
        projectsCompleted: 25,
        communitiesServed: 15,
        volunteersEngaged: 180
      }
    },
    rating: {
      overall: 4.7,
      transparency: 4.8,
      impact: 4.6,
      efficiency: 4.7,
      communication: 4.8,
      totalReviews: 142
    }
  }
];

async function seedNGOs() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/donor-ngo-platform');
    console.log('📦 Connected to MongoDB');

    // Clear existing NGOs
    await NGO.deleteMany({});
    await User.deleteMany({ role: 'ngo' });
    console.log('🧹 Cleared existing NGO data');

    // Create NGO users and NGOs
    for (let i = 0; i < sampleNGOs.length; i++) {
      const ngoData = sampleNGOs[i];
      
      // Create user account for NGO
      const hashedPassword = await bcrypt.hash('password123', 10);
      const user = new User({
        email: ngoData.contact.email,
        password: hashedPassword,
        role: 'ngo',
        profile: {
          firstName: ngoData.organizationName.split(' ')[0],
          lastName: 'Organization',
          phone: ngoData.contact.phone,
          avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(ngoData.organizationName)}&background=667eea&color=fff&size=200`
        },
        isEmailVerified: true
      });
      
      await user.save();
      console.log(`👤 Created user for ${ngoData.organizationName}`);

      // Create NGO profile
      const ngo = new NGO({
        ...ngoData,
        user: user._id
      });

      await ngo.save();
      console.log(`🏢 Created NGO: ${ngoData.organizationName}`);
    }

    console.log(`✅ Successfully seeded ${sampleNGOs.length} NGOs`);
    
    // Display summary
    const totalNGOs = await NGO.countDocuments();
    const verifiedNGOs = await NGO.countDocuments({ 'verification.status': 'verified' });
    
    console.log('\n📊 Database Summary:');
    console.log(`Total NGOs: ${totalNGOs}`);
    console.log(`Verified NGOs: ${verifiedNGOs}`);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding NGOs:', error);
    process.exit(1);
  }
}

// Run the seeder
seedNGOs();
