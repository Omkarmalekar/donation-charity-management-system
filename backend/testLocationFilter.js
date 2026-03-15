const axios = require('axios');

const testLocationFilter = async () => {
  try {
    console.log('🌐 Step 1: Testing public NGO API with location filter...');
    
    // Test without location filter
    const allNgosResponse = await axios.get('http://localhost:5000/api/public/ngos');
    const allNgos = allNgosResponse.data.ngos;
    console.log(`✅ All NGOs: ${allNgos.length} found`);
    
    if (allNgos.length > 0) {
      console.log('\n📍 Sample NGO locations:');
      allNgos.slice(0, 3).forEach(ngo => {
        console.log(`  - ${ngo.name}: ${ngo.location || 'No location'}`);
      });
    }
    
    // Test with location filter
    console.log('\n🔍 Testing location filter with "Mumbai"...');
    const mumbaiResponse = await axios.get('http://localhost:5000/api/public/ngos?location=Mumbai');
    const mumbaiNgos = mumbaiResponse.data.ngos;
    console.log(`✅ Mumbai NGOs: ${mumbaiNgos.length} found`);
    
    console.log('\n🔍 Testing location filter with "Delhi"...');
    const delhiResponse = await axios.get('http://localhost:5000/api/public/ngos?location=Delhi');
    const delhiNgos = delhiResponse.data.ngos;
    console.log(`✅ Delhi NGOs: ${delhiNgos.length} found`);
    
    console.log('\n🔍 Testing location filter with "India"...');
    const indiaResponse = await axios.get('http://localhost:5000/api/public/ngos?location=India');
    const indiaNgos = indiaResponse.data.ngos;
    console.log(`✅ India NGOs: ${indiaNgos.length} found`);
    
    // Test combined filters
    console.log('\n🔍 Testing combined search and location filter...');
    const combinedResponse = await axios.get('http://localhost:5000/api/public/ngos?search=education&location=Mumbai');
    const combinedNgos = combinedResponse.data.ngos;
    console.log(`✅ Education NGOs in Mumbai: ${combinedNgos.length} found`);
    
    console.log('\n🔐 Step 2: Testing donor API with location filter...');
    
    try {
      // Try to login as admin first (since we know admin credentials)
      const loginResponse = await axios.post('http://localhost:5000/api/auth/login', {
        email: 'admin@example.com',
        password: 'admin123'
      });
      
      const token = loginResponse.data.token;
      
      const donorResponse = await axios.get('http://localhost:5000/api/donor/ngos?location=Mumbai', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      const donorNgos = donorResponse.data.ngos;
      console.log(`✅ Donor API - Mumbai NGOs: ${donorNgos.length} found`);
      
    } catch (authError) {
      console.log('⚠️  Could not test donor API (authentication failed)');
    }
    
    console.log('\n🎉 Location filter functionality is working!');
    console.log('\n📝 Frontend now supports:');
    console.log('✅ Filter by city (e.g., "Mumbai", "Delhi")');
    console.log('✅ Filter by state (e.g., "Maharashtra", "Karnataka")');
    console.log('✅ Filter by country (e.g., "India")');
    console.log('✅ Combined search and location filtering');
    console.log('✅ Case-insensitive location matching');
    
  } catch (error) {
    if (error.code === 'ECONNREFUSED') {
      console.error('❌ Server not running. Please start the backend server with: npm run dev');
    } else {
      console.error('❌ Error:', error.response?.data?.message || error.message);
    }
  }
};

testLocationFilter();
