const express = require('express');
const User = require('../models/User');
const Profile = require('../models/Profile');
const { authenticateToken, generateToken } = require('../middleware/auth');
const { sendWelcomeEmail } = require('../utils/emailService');

const router = express.Router();

// Sign up
router.post('/signup', async (req, res) => {
  try {
    const { email, password, profile } = req.body;

    // Validate input
    if (!email || !password) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'Email and password are required'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        error: 'Invalid password',
        message: 'Password must be at least 6 characters long'
      });
    }

    // Validate profile data
    if (!profile?.fullName || profile.fullName.trim() === '') {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'Full name is required'
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(409).json({
        error: 'User already exists',
        message: 'A user with this email already exists'
      });
    }

    // Create new user
    const user = new User({
      email: email.toLowerCase(),
      password,
      role: 'candidate'
    });

    await user.save();

    // Create profile for the user
    console.log('Creating profile with data:', profile);
    const userProfile = new Profile({
      userId: user._id,
      fullName: profile?.fullName || 'New User',
      phone: profile?.phone || '',
      baseCity: profile?.baseCity || '',
      languages: profile?.languages || [],
      accountRole: 'candidate',
      jobTitle: profile?.jobTitle || 'nurse'
    });

    await userProfile.save();

    // Generate token
    const token = generateToken(user._id);

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Send welcome email (async, don't wait for it)
    sendWelcomeEmail(user.email, userProfile.fullName).catch(error => {
      console.error('Failed to send welcome email:', error);
    });

    res.status(201).json({
      message: 'User created successfully',
      token,
      user: {
        id: user._id,
        email: user.email,
        role: user.role
      },
      profile: userProfile
    });

  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({
      error: 'Signup failed',
      message: 'Internal server error'
    });
  }
});

// Sign in
router.post('/signin', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate input
    if (!email || !password) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'Email and password are required'
      });
    }

    // Find user
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({
        error: 'Invalid credentials',
        message: 'Email or password is incorrect'
      });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(401).json({
        error: 'Account disabled',
        message: 'Your account has been disabled'
      });
    }

    // Verify password
    const isValidPassword = await user.comparePassword(password);
    if (!isValidPassword) {
      return res.status(401).json({
        error: 'Invalid credentials',
        message: 'Email or password is incorrect'
      });
    }

    // Get user profile
    const profile = await Profile.findOne({ userId: user._id });

    // Generate token
    const token = generateToken(user._id);

    // Update last login and ensure fullName exists
    user.lastLogin = new Date();
    if (!user.fullName) {
      user.fullName = user.email.split('@')[0]; // Use email prefix as default name
    }
    await user.save();

    res.json({
      message: 'Sign in successful',
      token,
      user: {
        id: user._id,
        email: user.email,
        role: user.role
      },
      profile: profile || null
    });

  } catch (error) {
    console.error('Signin error:', error);
    res.status(500).json({
      error: 'Sign in failed',
      message: 'Internal server error'
    });
  }
});

// Sign out
router.post('/signout', authenticateToken, async (req, res) => {
  try {
    // In a more complex system, you might want to blacklist the token
    // For now, we'll just return success
    res.json({
      message: 'Sign out successful'
    });
  } catch (error) {
    console.error('Signout error:', error);
    res.status(500).json({
      error: 'Sign out failed',
      message: 'Internal server error'
    });
  }
});

// Get current user and profile
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const profile = await Profile.findOne({ userId: req.user._id });

    // Transform profile data to include all necessary fields
    const profileData = profile ? {
      id: profile._id,
      userId: profile.userId,
      fullName: profile.fullName,
      phone: profile.phone,
      baseCity: profile.baseCity,
      languages: profile.languages,
      accountRole: profile.accountRole,
      jobTitle: profile.jobTitle,
      onboardingStep: profile.onboardingStep,
      createdAt: profile.createdAt,
      updatedAt: profile.updatedAt,
      // Onboarding completion status
      prescreenCompleted: profile.prescreenCompleted,
      personalInfoCompleted: profile.personalInfoCompleted,
      identityVerified: profile.identityVerified,
      professionalBackgroundCompleted: profile.professionalBackgroundCompleted,
      healthAssessmentCompleted: profile.healthAssessmentCompleted,
      referencesCompleted: profile.referencesCompleted,
      documentsUploaded: profile.documentsUploaded,
      profileSubmitted: profile.profileSubmitted,
      // Application status
      applicationStatus: profile.applicationStatus || 'draft',
      submissionDate: profile.submissionDate,
      // Additional fields
      dateOfBirth: profile.dateOfBirth,
      gender: profile.gender,
      address: profile.address,
      emergencyContacts: profile.emergencyContacts,
      references: profile.references,
      prescreenData: profile.prescreenData,
      notes: profile.notes
    } : null;

    res.json({
      user: {
        id: req.user._id,
        email: req.user.email,
        role: req.user.role
      },
      profile: profileData
    });

  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      error: 'Failed to get user data',
      message: 'Internal server error'
    });
  }
});

// Change password
router.put('/change-password', authenticateToken, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'Current password and new password are required'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        error: 'Invalid password',
        message: 'New password must be at least 6 characters long'
      });
    }

    // Verify current password
    const isValidPassword = await req.user.comparePassword(currentPassword);
    if (!isValidPassword) {
      return res.status(401).json({
        error: 'Invalid password',
        message: 'Current password is incorrect'
      });
    }

    // Update password
    req.user.password = newPassword;
    await req.user.save();

    res.json({
      message: 'Password changed successfully'
    });

  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      error: 'Failed to change password',
      message: 'Internal server error'
    });
  }
});

module.exports = router;
