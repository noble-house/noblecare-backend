const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

// Import User model
const User = require('./models/User');

// MongoDB Connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/noblecare';

async function resetAdminPassword() {
  try {
    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Find admin user
    const adminUser = await User.findOne({ email: 'admin@noblecare.com' });
    if (!adminUser) {
      console.log('❌ Admin user not found!');
      console.log('Please run createAdmin.js first to create the admin user.');
      process.exit(1);
    }

    // New password
    const newPassword = 'admin123456';

    // Hash new password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(newPassword, saltRounds);

    // Update password and ensure user is active
    adminUser.password = hashedPassword;
    adminUser.isActive = true;
    adminUser.emailVerified = true;
    adminUser.lastLogin = new Date();
    await adminUser.save();

    console.log('✅ Admin password reset successfully!');
    console.log('📧 Email: admin@noblecare.com');
    console.log('🔑 New Password: admin123456');
    console.log('👤 Role: admin');
    console.log('');
    console.log('⚠️  IMPORTANT: Change this password after login!');
    console.log('🔗 Login URL: http://localhost:5173/auth');

  } catch (error) {
    console.error('❌ Error resetting admin password:', error);
  } finally {
    // Close MongoDB connection
    await mongoose.connection.close();
    console.log('🔌 MongoDB connection closed');
    process.exit(0);
  }
}

// Run the script
resetAdminPassword();
