const axios = require('axios');

const testUserVerification = async () => {
  try {
    console.log('🔐 Step 1: Login as admin...');
    
    // Login to get admin token
    const loginResponse = await axios.post('http://localhost:5000/api/auth/login', {
      email: 'admin@example.com',
      password: 'admin123'
    });
    
    console.log('✅ Admin login successful');
    const token = loginResponse.data.token;
    
    console.log('\n👥 Step 2: Get users list...');
    
    // Get users list
    const usersResponse = await axios.get('http://localhost:5000/api/admin/users', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    const users = usersResponse.data.users;
    console.log(`✅ Found ${users.length} users`);
    
    // Find a non-admin user to test with
    const testUser = users.find(user => user.role !== 'admin');
    if (!testUser) {
      console.log('❌ No non-admin users found to test with');
      return;
    }
    
    console.log(`\n🧪 Step 3: Testing verification with user: ${testUser.email}`);
    console.log(`📊 Current status - Verified: ${testUser.isVerified}, Blocked: ${testUser.isBlocked}`);
    
    // Test verify user
    if (!testUser.isVerified) {
      console.log('\n✅ Testing VERIFY user...');
      const verifyResponse = await axios.put(`http://localhost:5000/api/admin/users/${testUser._id}/verify`, {}, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      console.log('✅ Verify response:', verifyResponse.data.message);
    } else {
      console.log('\n❌ Testing UNVERIFY user...');
      const unverifyResponse = await axios.put(`http://localhost:5000/api/admin/users/${testUser._id}/unverify`, {}, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      console.log('✅ Unverify response:', unverifyResponse.data.message);
    }
    
    console.log('\n🎉 User verification functionality is working!');
    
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

testUserVerification();
