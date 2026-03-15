const mongoose = require('mongoose');
require('dotenv').config();

async function testBackend() {
  try {
    console.log('🧪 Testing Backend Components...\n');
    
    // 1. Test MongoDB Connection
    console.log('1. Testing MongoDB connection...');
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/donor-ngo-platform');
    console.log('✅ MongoDB connected successfully');
    
    // 2. Test Models
    console.log('\n2. Testing Models...');
    try {
      const Donor = require('./backend/models/Donor');
      const NGO = require('./backend/models/NGO');
      const Donation = require('./backend/models/Donation');
      const MaterialDonation = require('./backend/models/MaterialDonation');
      console.log('✅ All models loaded successfully');
    } catch (err) {
      console.log('❌ Model loading error:', err.message);
      return;
    }
    
    // 3. Test Payment Gateway
    console.log('\n3. Testing Payment Gateway...');
    try {
      const paymentGateway = require('./backend/services/DummyPaymentGateway');
      const result = await paymentGateway.processPayment({
        amount: 100,
        currency: 'USD',
        paymentMethod: 'credit_card',
        cardNumber: '4111111111111111',
        cardHolder: 'Test User',
        expiryMonth: '12',
        expiryYear: '25',
        cvv: '123',
        email: 'test@example.com'
      });
      
      if (result.success) {
        console.log('✅ Payment Gateway working');
        console.log('   Transaction ID:', result.transactionId);
      } else {
        console.log('❌ Payment Gateway failed:', result.error);
      }
    } catch (err) {
      console.log('❌ Payment Gateway error:', err.message);
      return;
    }
    
    // 4. Test Recurring Scheduler
    console.log('\n4. Testing Recurring Scheduler...');
    try {
      const recurringScheduler = require('./backend/services/RecurringPaymentScheduler');
      console.log('✅ Recurring Scheduler loaded');
    } catch (err) {
      console.log('❌ Recurring Scheduler error:', err.message);
      return;
    }
    
    // 5. Check Database Data
    console.log('\n5. Checking Database Data...');
    const Donor = require('./backend/models/Donor');
    const NGO = require('./backend/models/NGO');
    
    const donorCount = await Donor.countDocuments();
    const ngoCount = await NGO.countDocuments();
    const verifiedNGOs = await NGO.countDocuments({ 'verification.status': 'verified' });
    
    console.log(`   Donors in DB: ${donorCount}`);
    console.log(`   NGOs in DB: ${ngoCount}`);
    console.log(`   Verified NGOs: ${verifiedNGOs}`);
    
    if (verifiedNGOs === 0) {
      console.log('⚠️  WARNING: No verified NGOs found. Donations will fail.');
      console.log('   Create a verified NGO first!');
    }
    
    // 6. Show a sample NGO ID
    if (ngoCount > 0) {
      const sampleNGO = await NGO.findOne();
      console.log(`   Sample NGO ID: ${sampleNGO._id}`);
      console.log(`   NGO Name: ${sampleNGO.organizationName}`);
      console.log(`   Verified: ${sampleNGO.verification?.status || 'unknown'}`);
    }
    
    console.log('\n✅ Backend test completed successfully!');
    
  } catch (error) {
    console.log('❌ Backend test failed:', error.message);
    console.log('Full error:', error);
  } finally {
    await mongoose.disconnect();
    console.log('\n🔌 Database disconnected');
  }
}

testBackend();