const mongoose = require('mongoose');
const path = require('path');
const NGO = require('../models/NGO');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });

async function checkQRSetup() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB\n');

    // Get the Gaurav NGO
    const ngo = await NGO.findOne({ organizationName: 'Gaurav' });
    if (!ngo) {
      console.log('❌ NGO "Gaurav" not found');
      return;
    }

    console.log(`📋 NGO: ${ngo.organizationName}`);
    console.log(`🆔 NGO ID: ${ngo._id}`);
    console.log(`👤 User ID: ${ngo.user}\n`);

    console.log('🔍 Checking QR Code Setup:');
    
    if (!ngo.settings) {
      console.log('   ❌ No settings object found');
      return;
    }

    if (!ngo.settings.paymentQR) {
      console.log('   ❌ No paymentQR object found in settings');
      console.log('   💡 Solution: NGO needs to upload a QR code first');
      return;
    }

    const qr = ngo.settings.paymentQR;
    console.log('   📊 QR Code Status:');
    console.log(`      - Has QR Image: ${!!qr.qrCodeImage ? 'YES' : 'NO'}`);
    console.log(`      - Enabled: ${qr.enabled ? 'YES' : 'NO'}`);
    console.log(`      - Active: ${qr.isActive ? 'YES' : 'NO'}`);
    console.log(`      - Payment Method: ${qr.paymentMethod || 'Not Set'}`);
    console.log(`      - Instructions: ${qr.instructions ? `"${qr.instructions}"` : 'None'}`);
    
    if (qr.qrCodeImage) {
      console.log(`      - Image Size: ${qr.qrCodeImage.length} chars`);
      console.log(`      - Image Type: ${qr.qrCodeImage.substring(0, 50)}...`);
    }

    console.log('\n🎯 QR Code Availability for Donors:');
    
    if (!qr.qrCodeImage) {
      console.log('   ❌ No QR code image uploaded');
      console.log('   💡 Action: NGO needs to upload QR code image');
    } else if (!qr.enabled) {
      console.log('   ❌ QR code exists but is disabled');
      console.log('   💡 Action: NGO needs to enable QR code payments');
    } else if (!qr.isActive) {
      console.log('   ❌ QR code is enabled but not active');
      console.log('   💡 Action: Check QR code toggle status');
    } else {
      console.log('   ✅ QR code should be available for donors!');
      console.log(`   🔗 Public URL: /api/ngo/${ngo._id}/qr-code`);
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await mongoose.connection.close();
    console.log('\n✅ Database connection closed');
  }
}

checkQRSetup();