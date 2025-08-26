require('dotenv').config();
const { sendWelcomeEmail } = require('./utils/emailService');

async function testSendGrid() {
  console.log('Testing SendGrid email functionality...');
  
  // Check if API key is configured
  if (!process.env.SENDGRID_API_KEY) {
    console.error('❌ SENDGRID_API_KEY not found in environment variables');
    console.log('Please add your SendGrid API key to the .env file:');
    console.log('SENDGRID_API_KEY=your_api_key_here');
    return;
  }

  console.log('✅ SendGrid API key found');

  // Check if FROM_EMAIL is configured
  if (!process.env.FROM_EMAIL) {
    console.warn('⚠️  FROM_EMAIL not configured, using default');
  } else {
    console.log('✅ FROM_EMAIL configured:', process.env.FROM_EMAIL);
  }

  // Test email sending
  const testEmail = process.env.TEST_EMAIL || 'test@example.com';
  const testUserName = 'Test User';

  console.log(`📧 Sending test email to: ${testEmail}`);

  try {
    const result = await sendWelcomeEmail(testEmail, testUserName);
    
    if (result.success) {
      console.log('✅ Test email sent successfully!');
      console.log('Message ID:', result.messageId);
    } else {
      console.error('❌ Failed to send test email:', result.error);
    }
  } catch (error) {
    console.error('❌ Error during email test:', error.message);
  }
}

// Run the test
testSendGrid().then(() => {
  console.log('\nTest completed. Check your SendGrid dashboard for delivery status.');
  process.exit(0);
}).catch(error => {
  console.error('Test failed:', error);
  process.exit(1);
});
