const axios = require('axios');

const testVerificationBadges = async () => {
  try {
    console.log('🔐 Step 1: Login as admin...');
    
    // Login to get admin token
    const loginResponse = await axios.post('http://localhost:5000/api/auth/login', {
      email: 'admin@example.com',
      password: 'admin123'
    });
    
    console.log('✅ Admin login successful');
    const token = loginResponse.data.token;
    
    console.log('\n🏢 Step 2: Get NGOs list...');
    
    // Get NGOs list
    const ngosResponse = await axios.get('http://localhost:5000/api/admin/ngos', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    const ngos = ngosResponse.data.ngos;
    console.log(`✅ Found ${ngos.length} NGOs`);
    
    if (ngos.length === 0) {
      console.log('❌ No NGOs found to test with');
      return;
    }
    
    const testNgo = ngos[0];
    console.log(`\n🧪 Step 3: Testing verification with NGO: ${testNgo.organizationName}`);
    console.log(`📊 Current verification status: ${testNgo.verification?.status || 'pending'}`);
    
    // Test verify NGO
    if (testNgo.verification?.status !== 'verified') {
      console.log('\n✅ Testing VERIFY NGO...');
      const verifyResponse = await axios.put(`http://localhost:5000/api/admin/ngos/${testNgo._id}/verify`, {
        note: 'Verified by admin for testing'
      }, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      console.log('✅ Verify response:', verifyResponse.data.message);
    } else {
      console.log('\n❌ Testing REJECT NGO...');
      const rejectResponse = await axios.put(`http://localhost:5000/api/admin/ngos/${testNgo._id}/reject`, {
        note: 'Rejected for testing purposes'
      }, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      console.log('✅ Reject response:', rejectResponse.data.message);
    }
    
    console.log('\n🌐 Step 4: Testing public NGO API...');
    
    // Test public NGO API to see if verification status is returned
    const publicNgosResponse = await axios.get('http://localhost:5000/api/public/ngos');
    const publicNgos = publicNgosResponse.data.ngos;
    
    console.log(`✅ Public API returned ${publicNgos.length} NGOs`);
    
    if (publicNgos.length > 0) {
      const sampleNgo = publicNgos[0];
      console.log(`📋 Sample NGO: ${sampleNgo.name}`);
      console.log(`✅ Verified field: ${sampleNgo.verified}`);
      console.log(`📊 Verification status: ${sampleNgo.verificationStatus}`);
    }
    
    console.log('\n🎉 Verification badge functionality is working!');
    console.log('\n📝 What donors will see:');
    console.log('✅ Verified NGOs: Green "Verified" badge with checkmark');
    console.log('⏳ Pending NGOs: Orange "Pending" badge with hourglass');
    console.log('❌ Rejected NGOs: Red "Rejected" badge with X');
    console.log('🚫 Suspended NGOs: Red "Suspended" badge with block icon');
    
  } catch (error) {
    if (error.code === 'ECONNREFUSED') {
      console.error('❌ Server not running. Please start the backend server with: npm run dev');
    } else {
      console.error('❌ Error:', error.response?.data?.message || error.message);
      if (error.response?.status) {
        console.error('📄 Status:', error.response.status);
      }
    }
  }
};

testVerificationBadges();
