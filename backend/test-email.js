require('dotenv').config();
const { sendEmail } = require('./services/emailService');

console.log('Testing email service...');
console.log('SMTP_USER:', process.env.SMTP_USER);
console.log('SMTP_PASS:', process.env.SMTP_PASS ? '***configured***' : 'NOT SET');
console.log('SMTP_HOST:', process.env.SMTP_HOST);
console.log('SMTP_PORT:', process.env.SMTP_PORT);

async function testEmail() {
  try {
    console.log('\nSending test email...');
    
    const result = await sendEmail(
      process.env.SMTP_USER, // Send to yourself
      'donationSuccess',
      {
        donorName: 'Test Donor',
        amount: 1000,
        ngoName: 'Test NGO',
        date: new Date(),
        transactionId: 'TEST123',
        paymentMethod: 'Test'
      }
    );
    
    console.log('\n✅ Email test result:', result);
    
    if (result.success) {
      console.log('\n🎉 SUCCESS! Email sent successfully!');
      console.log('Check your inbox:', process.env.SMTP_USER);
    } else {
      console.log('\n❌ FAILED! Email was not sent.');
      console.log('Error:', result.error || result.message);
    }
  } catch (error) {
    console.error('\n❌ Error:', error);
  }
  
  process.exit(0);
}

testEmail();
