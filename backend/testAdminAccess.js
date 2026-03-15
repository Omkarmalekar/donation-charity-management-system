const axios = require('axios');

const testAdminAccess = async () => {
  try {
    console.log('🔐 Step 1: Testing admin login...');
    
    // First, login to get token
    const loginResponse = await axios.post('http://localhost:5000/api/auth/login', {
      email: 'admin@example.com',
      password: 'admin123'
    });
    
    console.log('✅ Login successful!');
    console.log('👤 User role:', loginResponse.data.user.role);
    
    const token = loginResponse.data.token;
    
    console.log('\n🏠 Step 2: Testing admin dashboard access...');
    
    // Test admin dashboard access
    const dashboardResponse = await axios.get('http://localhost:5000/api/admin/dashboard', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('✅ Admin dashboard access successful!');
    console.log('📊 Dashboard data received:', Object.keys(dashboardResponse.data));
    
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

testAdminAccess();
