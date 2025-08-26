const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

// Import User model
const User = require('./models/User');

// MongoDB Connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/noblecare';

async function createAdminUser() {
  try {
    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Check if admin already exists
    const existingAdmin = await User.findOne({ email: 'admin@noblecare.com' });
    if (existingAdmin) {
      console.log('❌ Admin user already exists!');
      console.log('Email: admin@noblecare.com');
      console.log('If you need to reset the password, please delete the user first.');
      process.exit(1);
    }

    // Create admin user
    const adminData = {
      email: 'admin@noblecare.com',
      password: 'admin123456',
      role: 'admin',
      active: true,
      emailVerified: true
    };

    // Hash password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(adminData.password, saltRounds);

    // Create user
    const adminUser = new User({
      email: adminData.email,
      password: hashedPassword,
      fullName: 'Administrator',
      role: adminData.role,
      isActive: adminData.active,
      emailVerified: adminData.emailVerified,
      lastLogin: new Date()
    });

    await adminUser.save();

    console.log('✅ Admin user created successfully!');
    console.log('📧 Email: admin@noblecare.com');
    console.log('🔑 Password: admin123456');
    console.log('👤 Role: admin');
    console.log('');
    console.log('⚠️  IMPORTANT: Change this password after first login!');
    console.log('🔗 Login URL: http://localhost:5173/auth');

  } catch (error) {
    console.error('❌ Error creating admin user:', error);
  } finally {
    // Close MongoDB connection
    await mongoose.connection.close();
    console.log('🔌 MongoDB connection closed');
    process.exit(0);
  }
}

// Run the script
createAdminUser();
