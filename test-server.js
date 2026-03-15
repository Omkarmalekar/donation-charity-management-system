// Simple server test script
const http = require('http');

// Test server health
const testServer = () => {
  const options = {
    hostname: 'localhost',
    port: 5000,
    path: '/api/health',
    method: 'GET'
  };

  const req = http.request(options, (res) => {
    console.log(`✅ Server Status: ${res.statusCode}`);
    
    let data = '';
    res.on('data', (chunk) => {
      data += chunk;
    });
    
    res.on('end', () => {
      try {
        const response = JSON.parse(data);
        console.log('📊 Server Response:', response);
        console.log('🎉 Server is working correctly!');
      } catch (error) {
        console.log('📄 Raw Response:', data);
      }
    });
  });

  req.on('error', (error) => {
    console.error('❌ Server Error:', error.message);
    console.log('💡 Make sure the backend server is running on port 5000');
  });

  req.end();
};

console.log('🔍 Testing DonorConnect server...');
testServer();

// Test again after 2 seconds
setTimeout(() => {
  console.log('\n🔄 Testing again...');
  testServer();
}, 2000);
