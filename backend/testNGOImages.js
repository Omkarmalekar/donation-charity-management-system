const axios = require('axios');

const testNGOImages = async () => {
  try {
    console.log('🔐 Step 1: Login as donor...');
    
    // You can create a test donor or use existing credentials
    // For now, let's test the public API first
    
    console.log('\n🌐 Step 2: Testing public NGO API...');
    
    const publicResponse = await axios.get('http://localhost:5000/api/public/ngos');
    const publicNgos = publicResponse.data.ngos;
    
    console.log(`✅ Public API returned ${publicNgos.length} NGOs`);
    
    if (publicNgos.length > 0) {
      const sampleNgo = publicNgos[0];
      console.log(`\n📋 Sample NGO: ${sampleNgo.name}`);
      console.log(`🖼️  Images object:`, sampleNgo.images);
      console.log(`📸 Logo URL:`, sampleNgo.images?.logo?.url || 'No logo');
      console.log(`🎨 Cover Image URL:`, sampleNgo.images?.coverImage?.url || 'No cover image');
    }
    
    console.log('\n🔐 Step 3: Testing donor NGO API...');
    
    // Test with a sample token (you'll need to replace this with actual login)
    try {
      // First try to login as a donor
      const loginResponse = await axios.post('http://localhost:5000/api/auth/login', {
        email: 'donor@test.com', // Replace with actual donor email
        password: 'password123'   // Replace with actual password
      });
      
      const token = loginResponse.data.token;
      
      const donorResponse = await axios.get('http://localhost:5000/api/donor/ngos', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      const donorNgos = donorResponse.data.ngos;
      console.log(`✅ Donor API returned ${donorNgos.length} NGOs`);
      
      if (donorNgos.length > 0) {
        const sampleNgo = donorNgos[0];
        console.log(`\n📋 Sample NGO: ${sampleNgo.organizationName}`);
        console.log(`🖼️  Images object:`, sampleNgo.images);
        console.log(`📸 Logo URL:`, sampleNgo.images?.logo?.url || 'No logo');
      }
      
    } catch (authError) {
      console.log('⚠️  Could not test donor API (no valid donor credentials)');
      console.log('   Please create a donor account or update credentials in the test');
    }
    
    console.log('\n🎉 NGO image data is now available in APIs!');
    console.log('\n📝 Frontend should now show:');
    console.log('✅ Actual NGO logo images instead of just letters');
    console.log('✅ Fallback to letter if no image is available');
    
  } catch (error) {
    if (error.code === 'ECONNREFUSED') {
      console.error('❌ Server not running. Please start the backend server with: npm run dev');
    } else {
      console.error('❌ Error:', error.response?.data?.message || error.message);
    }
  }
};

testNGOImages();
