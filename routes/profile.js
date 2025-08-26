const express = require('express');
const Profile = require('../models/Profile');
const User = require('../models/User');
const { authenticateToken } = require('../middleware/auth');
const { 
  sendProfileSubmittedEmail, 
  sendProfileApprovedEmail, 
  sendProfileRejectedEmail 
} = require('../utils/emailService');
const reminderService = require('../utils/reminderService');

const router = express.Router();

// Get user profile
router.get('/', authenticateToken, async (req, res) => {
  try {
    const profile = await Profile.findOne({ userId: req.user._id });

    if (!profile) {
      return res.status(404).json({
        error: 'Profile not found',
        message: 'User profile does not exist'
      });
    }

    res.json({ profile });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      error: 'Failed to get profile',
      message: 'Internal server error'
    });
  }
});

// Update profile
router.put('/update', authenticateToken, async (req, res) => {
  try {
    const updates = req.body;

    let profile = await Profile.findOne({ userId: req.user._id });

    if (!profile) {
      // Create profile if it doesn't exist
      profile = new Profile({
        userId: req.user._id,
        fullName: updates.fullName || 'New User',
        phone: updates.phone || '',
        baseCity: updates.baseCity || '',
        languages: updates.languages || [],
        accountRole: 'candidate',
        jobTitle: updates.jobTitle || 'nurse'
      });
    } else {
      // Update existing profile
      Object.keys(updates).forEach(key => {
        if (updates[key] !== undefined) {
          profile[key] = updates[key];
        }
      });
    }

    await profile.save();

    res.json({
      message: 'Profile updated successfully',
      profile
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      error: 'Failed to update profile',
      message: 'Internal server error'
    });
  }
});

// Update prescreen data
router.put('/prescreen', authenticateToken, async (req, res) => {
  try {
    const prescreenData = req.body;
    console.log('Prescreen data update request:', prescreenData);

    let profile = await Profile.findOne({ userId: req.user._id });

    if (!profile) {
      return res.status(404).json({
        error: 'Profile not found',
        message: 'User profile does not exist'
      });
    }

    // Map frontend field names to backend field names
    const mappedPrescreenData = {
      experienceMonths: prescreenData.experience_months,
      icuExposure: prescreenData.icu_exposure,
      ventilatorHandling: prescreenData.ventilator_handling,
      shiftPreference: prescreenData.shift_preference,
      travelKm: prescreenData.travel_km,
      languages: prescreenData.languages,
      educationLevel: prescreenData.education_level,
      certifications: prescreenData.certifications,
      availability: prescreenData.availability,
      salaryExpectation: prescreenData.salary_expectation,
      currentLocation: prescreenData.current_location,
      willingToRelocate: prescreenData.willing_to_relocate,
      preferredCities: prescreenData.preferred_cities,
      emergencyContact: prescreenData.emergency_contact
    };

    console.log('Mapped prescreen data:', mappedPrescreenData);

    // Update prescreen data
    profile.prescreenData = mappedPrescreenData;
    profile.prescreenCompleted = true;

    await profile.save();
    console.log('Profile saved after prescreen update. prescreenCompleted:', profile.prescreenCompleted);

    res.json({
      message: 'Prescreen data updated successfully',
      profile
    });
  } catch (error) {
    console.error('Update prescreen data error:', error);
    res.status(500).json({
      error: 'Failed to update prescreen data',
      message: 'Internal server error'
    });
  }
});

// Update personal information
router.put('/personal-info', authenticateToken, async (req, res) => {
  try {
    const { fullName, phone, dateOfBirth, gender, address, emergencyContacts } = req.body;
    
    console.log('Personal info update request:', { fullName, phone, dateOfBirth, gender, address, emergencyContacts });

    let profile = await Profile.findOne({ userId: req.user._id });

    if (!profile) {
      return res.status(404).json({
        error: 'Profile not found',
        message: 'User profile does not exist'
      });
    }

    console.log('Found profile:', profile.fullName);

    // Update personal information
    profile.fullName = fullName || profile.fullName;
    profile.phone = phone || profile.phone;
    profile.dateOfBirth = dateOfBirth || profile.dateOfBirth;
    profile.gender = gender || profile.gender;
    profile.address = address || profile.address;
    profile.emergencyContacts = emergencyContacts || profile.emergencyContacts;
    profile.personalInfoCompleted = true;

    await profile.save();
    
    console.log('Profile saved successfully, personalInfoCompleted:', profile.personalInfoCompleted);

    res.json({
      message: 'Personal information updated successfully',
      profile
    });
  } catch (error) {
    console.error('Update personal info error:', error);
    res.status(500).json({
      error: 'Failed to update personal information',
      message: 'Internal server error'
    });
  }
});

// Update identity verification
router.put('/identity-verification', authenticateToken, async (req, res) => {
  try {
    const { identityDocuments, verificationStatus } = req.body;

    let profile = await Profile.findOne({ userId: req.user._id });

    if (!profile) {
      return res.status(404).json({
        error: 'Profile not found',
        message: 'User profile does not exist'
      });
    }

    // Update identity verification
    profile.identityDocuments = identityDocuments || profile.identityDocuments;
    // Mark as verified if documents are uploaded (for now, in real app you'd have admin verification)
    profile.identityVerified = (identityDocuments && identityDocuments.length > 0) || false;

    await profile.save();

    res.json({
      message: 'Identity verification updated successfully',
      profile
    });
  } catch (error) {
    console.error('Update identity verification error:', error);
    res.status(500).json({
      error: 'Failed to update identity verification',
      message: 'Internal server error'
    });
  }
});

// Update professional background
router.put('/professional-background', authenticateToken, async (req, res) => {
  try {
    const { experience, education, certifications } = req.body;

    let profile = await Profile.findOne({ userId: req.user._id });

    if (!profile) {
      return res.status(404).json({
        error: 'Profile not found',
        message: 'User profile does not exist'
      });
    }

    // Update professional background
    profile.experience = experience || profile.experience;
    profile.education = education || profile.education;
    profile.certifications = certifications || profile.certifications;
    profile.professionalBackgroundCompleted = true;

    await profile.save();

    res.json({
      message: 'Professional background updated successfully',
      profile
    });
  } catch (error) {
    console.error('Update professional background error:', error);
    res.status(500).json({
      error: 'Failed to update professional background',
      message: 'Internal server error'
    });
  }
});

// Update health assessment
router.put('/health-assessment', authenticateToken, async (req, res) => {
  try {
    const { healthAssessment } = req.body;

    let profile = await Profile.findOne({ userId: req.user._id });

    if (!profile) {
      return res.status(404).json({
        error: 'Profile not found',
        message: 'User profile does not exist'
      });
    }

    // Update health assessment
    profile.healthAssessment = healthAssessment || profile.healthAssessment;
    profile.healthAssessmentCompleted = true;

    await profile.save();

    res.json({
      message: 'Health assessment updated successfully',
      profile
    });
  } catch (error) {
    console.error('Update health assessment error:', error);
    res.status(500).json({
      error: 'Failed to update health assessment',
      message: 'Internal server error'
    });
  }
});

// Update references
router.put('/references', authenticateToken, async (req, res) => {
  try {
    const { references } = req.body;

    let profile = await Profile.findOne({ userId: req.user._id });

    if (!profile) {
      return res.status(404).json({
        error: 'Profile not found',
        message: 'User profile does not exist'
      });
    }

    // Update references
    profile.references = references || profile.references;
    profile.referencesCompleted = true;

    await profile.save();

    res.json({
      message: 'References updated successfully',
      profile
    });
  } catch (error) {
    console.error('Update references error:', error);
    res.status(500).json({
      error: 'Failed to update references',
      message: 'Internal server error'
    });
  }
});

// Update document upload
router.put('/documents', authenticateToken, async (req, res) => {
  try {
    const { documents } = req.body;

    let profile = await Profile.findOne({ userId: req.user._id });

    if (!profile) {
      return res.status(404).json({
        error: 'Profile not found',
        message: 'User profile does not exist'
      });
    }

    // Update documents
    profile.documents = documents || profile.documents;
    profile.documentsUploaded = true;

    await profile.save();

    res.json({
      message: 'Documents updated successfully',
      profile
    });
  } catch (error) {
    console.error('Update documents error:', error);
    res.status(500).json({
      error: 'Failed to update documents',
      message: 'Internal server error'
    });
  }
});

// Get onboarding progress
router.get('/progress', authenticateToken, async (req, res) => {
  try {
    const profile = await Profile.findOne({ userId: req.user._id });

    if (!profile) {
      return res.status(404).json({
        error: 'Profile not found',
        message: 'User profile does not exist'
      });
    }

    console.log('Progress request for profile:', profile.fullName);
    console.log('Profile completion status:', {
      prescreenCompleted: profile.prescreenCompleted,
      personalInfoCompleted: profile.personalInfoCompleted,
      identityVerified: profile.identityVerified,
      professionalBackgroundCompleted: profile.professionalBackgroundCompleted,
      healthAssessmentCompleted: profile.healthAssessmentCompleted,
      referencesCompleted: profile.referencesCompleted,
      documentsUploaded: profile.documentsUploaded,
      profileSubmitted: profile.profileSubmitted
    });

    const progress = {
      prescreen_completed: profile.prescreenCompleted || false,
      personal_info_completed: profile.personalInfoCompleted || false,
      identity_verified: profile.identityVerified || false,
      professional_background_completed: profile.professionalBackgroundCompleted || false,
      health_assessment_completed: profile.healthAssessmentCompleted || false,
      references_completed: profile.referencesCompleted || false,
      documents_uploaded: profile.documentsUploaded || false,
      profile_submitted: profile.profileSubmitted || false
    };

    console.log('Returning progress:', progress);
    res.json({ progress });
  } catch (error) {
    console.error('Get progress error:', error);
    res.status(500).json({
      error: 'Failed to get progress',
      message: 'Internal server error'
    });
  }
});

// Update onboarding step
router.put('/onboarding-step', authenticateToken, async (req, res) => {
  try {
    const { step, completed } = req.body;
    
    console.log('Onboarding step update request:', { step, completed });

    if (!step) {
      return res.status(400).json({
        error: 'Missing step',
        message: 'Step is required'
      });
    }

    const profile = await Profile.findOne({ userId: req.user._id });

    if (!profile) {
      return res.status(404).json({
        error: 'Profile not found',
        message: 'User profile does not exist'
      });
    }
    
    console.log('Found profile for step update:', profile.fullName);

    // Update the specific step
    console.log('Updating step:', step, 'to completed:', completed);
    switch (step) {
      case 'prescreen':
        profile.prescreenCompleted = completed;
        console.log('Updated prescreenCompleted to:', completed);
        break;
      case 'personal_info':
        profile.personalInfoCompleted = completed;
        console.log('Updated personalInfoCompleted to:', completed);
        break;
      case 'identity':
      case 'identity_verification':
        profile.identityVerified = completed;
        console.log('Updated identityVerified to:', completed);
        break;
      case 'professional_background':
        profile.professionalBackgroundCompleted = completed;
        console.log('Updated professionalBackgroundCompleted to:', completed);
        break;
      case 'health_assessment':
        profile.healthAssessmentCompleted = completed;
        console.log('Updated healthAssessmentCompleted to:', completed);
        break;
      case 'references':
        profile.referencesCompleted = completed;
        console.log('Updated referencesCompleted to:', completed);
        break;
      case 'documents':
        profile.documentsUploaded = completed;
        console.log('Updated documentsUploaded to:', completed);
        break;
      case 'profile_submission':
        profile.profileSubmitted = completed;
        console.log('Updated profileSubmitted to:', completed);
        break;
      default:
        console.log('Invalid step:', step);
        return res.status(400).json({
          error: 'Invalid step',
          message: 'Invalid onboarding step'
        });
    }

    // Update onboarding step number
    const steps = [
      'prescreen', 'personal_info', 'identity', 'professional_background',
      'health_assessment', 'references', 'documents', 'profile_submission'
    ];

    const currentStepIndex = steps.indexOf(step);
    if (completed && currentStepIndex >= profile.onboardingStep - 1) {
      profile.onboardingStep = Math.min(currentStepIndex + 2, steps.length);
    }

    await profile.save();
    
    console.log('Profile saved after step update. personalInfoCompleted:', profile.personalInfoCompleted);

    // Schedule reminders based on profile completion status
    if (completed) {
      await reminderService.scheduleUserReminders(req.user._id, profile._id);
    }

    res.json({
      message: 'Onboarding step updated successfully',
      profile
    });
  } catch (error) {
    console.error('Update onboarding step error:', error);
    res.status(500).json({
      error: 'Failed to update onboarding step',
      message: 'Internal server error'
    });
  }
});

// Update prescreen data
router.put('/prescreen', authenticateToken, async (req, res) => {
  try {
    const prescreenData = req.body;

    const profile = await Profile.findOne({ userId: req.user._id });

    if (!profile) {
      return res.status(404).json({
        error: 'Profile not found',
        message: 'User profile does not exist'
      });
    }

    // Update prescreen data
    profile.prescreenData = {
      ...profile.prescreenData,
      ...prescreenData
    };

    await profile.save();

    res.json({
      message: 'Prescreen data updated successfully',
      profile
    });
  } catch (error) {
    console.error('Update prescreen error:', error);
    res.status(500).json({
      error: 'Failed to update prescreen data',
      message: 'Internal server error'
    });
  }
});

// Submit profile for review
router.post('/submit', authenticateToken, async (req, res) => {
  try {
    const profile = await Profile.findOne({ userId: req.user._id });

    if (!profile) {
      return res.status(404).json({
        error: 'Profile not found',
        message: 'User profile does not exist'
      });
    }

    // Check if all required steps are completed
    const requiredSteps = [
      profile.prescreenCompleted,
      profile.personalInfoCompleted,
      profile.identityVerified,
      profile.professionalBackgroundCompleted,
      profile.healthAssessmentCompleted,
      profile.referencesCompleted,
      profile.documentsUploaded
    ];

    const allCompleted = requiredSteps.every(step => step === true);

    if (!allCompleted) {
      return res.status(400).json({
        error: 'Incomplete profile',
        message: 'All required onboarding steps must be completed before submission'
      });
    }

    // Update profile status
    profile.profileSubmitted = true;
    profile.applicationStatus = 'submitted';
    profile.submissionDate = new Date();
    profile.onboardingStep = 8; // Profile submission step
    
    // Clear any previous rejection feedback when resubmitting
    if (profile.notes && profile.notes.length > 0) {
      profile.notes = profile.notes.filter(note => !note.content.includes('Profile rejected:'));
    }

    await profile.save();

    // Send profile submitted email (async, don't wait for it)
    const user = await User.findById(req.user._id);
    if (user) {
      sendProfileSubmittedEmail(user.email, profile.fullName).catch(error => {
        console.error('Failed to send profile submitted email:', error);
      });
    }

    // Cancel any pending reminders since profile is now submitted
    await reminderService.cancelUserReminders(req.user._id, 'profile_submitted');

    res.json({
      message: 'Profile submitted successfully',
      profile
    });
  } catch (error) {
    console.error('Submit profile error:', error);
    res.status(500).json({
      error: 'Failed to submit profile',
      message: 'Internal server error'
    });
  }
});

// Auto-save form data (without marking as complete)
router.put('/auto-save/:step', authenticateToken, async (req, res) => {
  try {
    const { step } = req.params;
    const formData = req.body;
    const userId = req.user._id;

    let profile = await Profile.findOne({ userId });
    if (!profile) {
      return res.status(404).json({
        error: 'Profile not found',
        message: 'Profile does not exist'
      });
    }

    // Update profile based on step
    switch (step) {
      case 'personal-info':
        profile.dateOfBirth = formData.dateOfBirth;
        profile.gender = formData.gender;
        profile.address = formData.address;
        profile.emergencyContacts = formData.emergencyContacts;
        break;

      case 'identity-verification':
        profile.identityDocuments = formData.identityDocuments || profile.identityDocuments;
        break;

      case 'professional-background':
        profile.experience = formData.experience || [];
        profile.education = formData.education || [];
        profile.certifications = formData.certifications || [];
        break;

      case 'health-assessment':
        profile.healthAssessment = formData.healthAssessment;
        break;

      case 'references':
        profile.references = formData.references || [];
        break;

      case 'documents':
        profile.documents = formData.documents || [];
        break;

      case 'prescreen':
        profile.prescreenData = formData.prescreenData;
        break;

      default:
        return res.status(400).json({
          error: 'Invalid step',
          message: 'Step must be one of: personal-info, identity-verification, professional-background, health-assessment, references, documents, prescreen'
        });
    }

    // Update timestamp
    profile.updatedAt = new Date();

    await profile.save();

    res.json({
      message: 'Form data auto-saved successfully',
      profile: {
        id: profile._id,
        updatedAt: profile.updatedAt
      }
    });

  } catch (error) {
    console.error('Auto-save error:', error);
    res.status(500).json({
      error: 'Failed to auto-save form data',
      message: 'Internal server error'
    });
  }
});

module.exports = router;
