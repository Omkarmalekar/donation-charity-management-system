const axios = require('axios');

const testAdminLogin = async () => {
  try {
    console.log('🔐 Testing admin login...');
    
    const response = await axios.post('http://localhost:5000/api/auth/login', {
      email: 'admin@example.com',
      password: 'admin123'
    });
    
    console.log('✅ Login successful!');
    console.log('🔑 Token received:', response.data.token ? 'Yes' : 'No');
    console.log('👤 User role:', response.data.user.role);
    console.log('📧 User email:', response.data.user.email);
    console.log('✅ User verified:', response.data.user.isVerified);
    
  } catch (error) {
    console.error('❌ Login failed:', error.response?.data?.message || error.message);
  }
};

testAdminLogin();
