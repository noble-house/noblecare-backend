const express = require('express');
const Profile = require('../models/Profile');
const User = require('../models/User');
const { authenticateToken, requireRole, requirePermission, logAdminActivity } = require('../middleware/auth');
const { 
  sendProfileApprovedEmail, 
  sendProfileRejectedEmail,
  sendAdminNotification 
} = require('../utils/emailService');
const { 
  convertToCSV, 
  generateDetailedCSV, 
  generateStatsCSV, 
  createExportFile 
} = require('../utils/exportService');

const router = express.Router();

// Get all profiles (admin only)
router.get('/profiles', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const profiles = await Profile.find()
      .populate('userId', 'email')
      .sort({ createdAt: -1 });

    // Transform data for frontend
    const transformedProfiles = profiles.map(profile => ({
      _id: profile._id,
      userId: profile.userId._id,
      fullName: profile.fullName,
      email: profile.userId.email,
      phone: profile.phone,
      baseCity: profile.baseCity,
      jobTitle: profile.jobTitle,
      applicationStatus: profile.applicationStatus || 'draft',
      submissionDate: profile.submissionDate,
      prescreenResult: profile.prescreenResult,
      personalInfoCompleted: profile.personalInfoCompleted,
      identityVerified: profile.identityVerified,
      professionalBackgroundCompleted: profile.professionalBackgroundCompleted,
      healthAssessmentCompleted: profile.healthAssessmentCompleted,
      referencesCompleted: profile.referencesCompleted,
      documentsUploaded: profile.documentsUploaded,
      profileSubmitted: profile.profileSubmitted,
      createdAt: profile.createdAt,
      updatedAt: profile.updatedAt
    }));

    res.json({ profiles: transformedProfiles });
  } catch (error) {
    console.error('Get profiles error:', error);
    res.status(500).json({
      error: 'Failed to get profiles',
      message: 'Internal server error'
    });
  }
});

// Get dashboard statistics (admin only)
router.get('/stats', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const totalProfiles = await Profile.countDocuments();
    const submittedProfiles = await Profile.countDocuments({ profileSubmitted: true });
    const approvedProfiles = await Profile.countDocuments({ applicationStatus: 'approved' });
    const pendingReview = await Profile.countDocuments({ 
      applicationStatus: { $in: ['submitted', 'under_review'] },
      profileSubmitted: true
    });
    const rejectedProfiles = await Profile.countDocuments({ applicationStatus: 'rejected' });

    // Calculate new profiles this week
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    const newThisWeek = await Profile.countDocuments({
      createdAt: { $gte: oneWeekAgo }
    });

    // Calculate completion rate
    const completedProfiles = await Profile.countDocuments({
      personalInfoCompleted: true,
      identityVerified: true,
      professionalBackgroundCompleted: true,
      healthAssessmentCompleted: true,
      referencesCompleted: true,
      documentsUploaded: true,
      profileSubmitted: true
    });

    const completionRate = totalProfiles > 0 ? Math.round((completedProfiles / totalProfiles) * 100) : 0;

    const stats = {
      totalProfiles,
      submittedProfiles,
      approvedProfiles,
      pendingReview,
      rejectedProfiles,
      newThisWeek,
      completionRate
    };

    res.json({ stats });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({
      error: 'Failed to get statistics',
      message: 'Internal server error'
    });
  }
});

// Update profile status (admin only)
router.put('/profiles/:profileId/status', authenticateToken, requireRole('admin'), logAdminActivity('profile_approved', 'profile', 'Profile'), async (req, res) => {
  try {
    const { profileId } = req.params;
    const { status, feedback } = req.body;

    if (!['draft', 'submitted', 'under_review', 'approved', 'rejected'].includes(status)) {
      return res.status(400).json({
        error: 'Invalid status',
        message: 'Status must be one of: draft, submitted, under_review, approved, rejected'
      });
    }

    const profile = await Profile.findById(profileId);
    if (!profile) {
      return res.status(404).json({
        error: 'Profile not found',
        message: 'Profile does not exist'
      });
    }

    profile.applicationStatus = status;
    
    // If status is approved, set submission date if not already set
    if (status === 'approved' && !profile.submissionDate) {
      profile.submissionDate = new Date();
    }
    
    // If status is submitted or under_review, set submission date if not already set
    if ((status === 'submitted' || status === 'under_review') && !profile.submissionDate) {
      profile.submissionDate = new Date();
    }

    // Add feedback if provided (for rejections)
    if (feedback && status === 'rejected') {
      if (!profile.notes) {
        profile.notes = [];
      }
      profile.notes.push({
        content: `Profile rejected: ${feedback}`,
        author: 'Admin',
        createdAt: new Date()
      });
    }

    await profile.save();

    // Send email notifications
    const user = await User.findById(profile.userId);
    if (user) {
      if (status === 'approved') {
        sendProfileApprovedEmail(user.email, profile.fullName).catch(error => {
          console.error('Failed to send approval email:', error);
        });
      } else if (status === 'rejected') {
        sendProfileRejectedEmail(user.email, profile.fullName, feedback || 'No specific feedback provided').catch(error => {
          console.error('Failed to send rejection email:', error);
        });
      }
    }

    res.json({
      message: 'Profile status updated successfully',
      profile
    });
  } catch (error) {
    console.error('Update profile status error:', error);
    res.status(500).json({
      error: 'Failed to update profile status',
      message: 'Internal server error'
    });
  }
});

// Get detailed profile information (admin only)
router.get('/profiles/:profileId/details', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const { profileId } = req.params;

    const profile = await Profile.findById(profileId)
      .populate('userId', 'email');

    if (!profile) {
      return res.status(404).json({
        error: 'Profile not found',
        message: 'Profile does not exist'
      });
    }

    // Transform profile data to include all sections
    const detailedProfile = {
      _id: profile._id,
      userId: profile.userId._id,
      fullName: profile.fullName,
      email: profile.userId.email,
      phone: profile.phone,
      baseCity: profile.baseCity,
      jobTitle: profile.jobTitle,
      applicationStatus: profile.applicationStatus || 'draft',
      submissionDate: profile.submissionDate,
      createdAt: profile.createdAt,
      updatedAt: profile.updatedAt,
      
      // Personal Information
      personalInfo: {
        dateOfBirth: profile.dateOfBirth,
        gender: profile.gender,
        address: profile.address,
        emergencyContacts: profile.emergencyContacts,
        completed: profile.personalInfoCompleted
      },
      
      // Identity Verification
      identityVerification: {
        identityDocuments: profile.identityDocuments,
        verified: profile.identityVerified
      },
      
      // Professional Background
      professionalBackground: {
        experience: profile.experience,
        education: profile.education,
        certifications: profile.certifications,
        completed: profile.professionalBackgroundCompleted
      },
      
      // Health Assessment
      healthAssessment: {
        data: profile.healthAssessment,
        completed: profile.healthAssessmentCompleted
      },
      
      // References
      references: {
        data: profile.references,
        completed: profile.referencesCompleted
      },
      
      // Documents
      documents: {
        data: profile.documents,
        uploaded: profile.documentsUploaded
      },
      
      // Prescreen Data
      prescreen: {
        data: profile.prescreenData,
        result: profile.prescreenResult,
        completed: profile.prescreenCompleted
      },
      
      // Notes and feedback
      notes: profile.notes || []
    };

    res.json({ profile: detailedProfile });
  } catch (error) {
    console.error('Get profile details error:', error);
    res.status(500).json({
      error: 'Failed to get profile details',
      message: 'Internal server error'
    });
  }
});

// Get profile details (admin only) - keep for backward compatibility
router.get('/profiles/:profileId', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const { profileId } = req.params;

    const profile = await Profile.findById(profileId)
      .populate('userId', 'email');

    if (!profile) {
      return res.status(404).json({
        error: 'Profile not found',
        message: 'Profile does not exist'
      });
    }

    res.json({ profile });
  } catch (error) {
    console.error('Get profile details error:', error);
    res.status(500).json({
      error: 'Failed to get profile details',
      message: 'Internal server error'
    });
  }
});

// Get analytics data (admin only)
router.get('/analytics', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const { timeRange = '30d' } = req.query;
    
    // Calculate date range
    const endDate = new Date();
    const startDate = new Date();
    
    switch (timeRange) {
      case '7d':
        startDate.setDate(endDate.getDate() - 7);
        break;
      case '30d':
        startDate.setDate(endDate.getDate() - 30);
        break;
      case '90d':
        startDate.setDate(endDate.getDate() - 90);
        break;
      case '1y':
        startDate.setFullYear(endDate.getFullYear() - 1);
        break;
      default:
        startDate.setDate(endDate.getDate() - 30);
    }

    // Get basic stats
    const totalProfiles = await Profile.countDocuments();
    const submittedProfiles = await Profile.countDocuments({ profileSubmitted: true });
    const approvedProfiles = await Profile.countDocuments({ applicationStatus: 'approved' });
    const rejectedProfiles = await Profile.countDocuments({ applicationStatus: 'rejected' });
    const pendingProfiles = await Profile.countDocuments({ 
      applicationStatus: { $in: ['submitted', 'under_review'] } 
    });

    // Get completion rates for each onboarding step
    const completionRates = [
      {
        step: 'Personal Info',
        completed: await Profile.countDocuments({ personalInfoCompleted: true }),
        total: totalProfiles,
        percentage: totalProfiles > 0 ? (await Profile.countDocuments({ personalInfoCompleted: true }) / totalProfiles) * 100 : 0
      },
      {
        step: 'Identity Verification',
        completed: await Profile.countDocuments({ identityVerified: true }),
        total: totalProfiles,
        percentage: totalProfiles > 0 ? (await Profile.countDocuments({ identityVerified: true }) / totalProfiles) * 100 : 0
      },
      {
        step: 'Professional Background',
        completed: await Profile.countDocuments({ professionalBackgroundCompleted: true }),
        total: totalProfiles,
        percentage: totalProfiles > 0 ? (await Profile.countDocuments({ professionalBackgroundCompleted: true }) / totalProfiles) * 100 : 0
      },
      {
        step: 'Health Assessment',
        completed: await Profile.countDocuments({ healthAssessmentCompleted: true }),
        total: totalProfiles,
        percentage: totalProfiles > 0 ? (await Profile.countDocuments({ healthAssessmentCompleted: true }) / totalProfiles) * 100 : 0
      },
      {
        step: 'References',
        completed: await Profile.countDocuments({ referencesCompleted: true }),
        total: totalProfiles,
        percentage: totalProfiles > 0 ? (await Profile.countDocuments({ referencesCompleted: true }) / totalProfiles) * 100 : 0
      },
      {
        step: 'Documents',
        completed: await Profile.countDocuments({ documentsUploaded: true }),
        total: totalProfiles,
        percentage: totalProfiles > 0 ? (await Profile.countDocuments({ documentsUploaded: true }) / totalProfiles) * 100 : 0
      }
    ];

    // Get monthly submissions data
    const monthlySubmissions = await Profile.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate, $lte: endDate }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          submissions: { $sum: 1 },
          approvals: {
            $sum: {
              $cond: [{ $eq: ['$applicationStatus', 'approved'] }, 1, 0]
            }
          },
          rejections: {
            $sum: {
              $cond: [{ $eq: ['$applicationStatus', 'rejected'] }, 1, 0]
            }
          }
        }
      },
      {
        $sort: { '_id.year': 1, '_id.month': 1 }
      }
    ]);

    // Transform monthly data to include month names
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const transformedMonthlySubmissions = monthlySubmissions.map(item => ({
      month: `${monthNames[item._id.month - 1]} ${item._id.year}`,
      submissions: item.submissions,
      approvals: item.approvals,
      rejections: item.rejections
    }));

    // Get location distribution
    const locationDistribution = await Profile.aggregate([
      {
        $group: {
          _id: '$baseCity',
          count: { $sum: 1 }
        }
      },
      {
        $sort: { count: -1 }
      },
      {
        $limit: 10
      }
    ]);

    // Transform location data
    const transformedLocationDistribution = locationDistribution.map(item => ({
      location: item._id || 'Unknown',
      count: item.count
    }));

    // Get job title distribution
    const jobTitleDistribution = await Profile.aggregate([
      {
        $group: {
          _id: '$jobTitle',
          count: { $sum: 1 }
        }
      },
      {
        $sort: { count: -1 }
      },
      {
        $limit: 10
      }
    ]);

    // Transform job title data
    const transformedJobTitleDistribution = jobTitleDistribution.map(item => ({
      jobTitle: item._id || 'Unknown',
      count: item.count
    }));

    // Get status trends (daily for the last 30 days)
    const statusTrends = await Profile.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate, $lte: endDate }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
            day: { $dayOfMonth: '$createdAt' }
          },
          submitted: {
            $sum: {
              $cond: [{ $eq: ['$applicationStatus', 'submitted'] }, 1, 0]
            }
          },
          approved: {
            $sum: {
              $cond: [{ $eq: ['$applicationStatus', 'approved'] }, 1, 0]
            }
          },
          rejected: {
            $sum: {
              $cond: [{ $eq: ['$applicationStatus', 'rejected'] }, 1, 0]
            }
          }
        }
      },
      {
        $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 }
      }
    ]);

    // Transform status trends data
    const transformedStatusTrends = statusTrends.map(item => ({
      date: `${item._id.month}/${item._id.day}/${item._id.year}`,
      submitted: item.submitted,
      approved: item.approved,
      rejected: item.rejected
    }));

    // Calculate average completion time (days from creation to submission)
    const completionTimes = await Profile.aggregate([
      {
        $match: {
          profileSubmitted: true,
          submissionDate: { $exists: true },
          createdAt: { $exists: true }
        }
      },
      {
        $project: {
          completionTime: {
            $divide: [
              { $subtract: ['$submissionDate', '$createdAt'] },
              1000 * 60 * 60 * 24 // Convert to days
            ]
          }
        }
      }
    ]);

    const averageCompletionTime = completionTimes.length > 0 
      ? completionTimes.reduce((sum, item) => sum + item.completionTime, 0) / completionTimes.length
      : 0;

    // Get top performing locations (by approval rate)
    const locationStats = await Profile.aggregate([
      {
        $group: {
          _id: '$baseCity',
          totalProfiles: { $sum: 1 },
          approvedProfiles: {
            $sum: {
              $cond: [{ $eq: ['$applicationStatus', 'approved'] }, 1, 0]
            }
          }
        }
      },
      {
        $project: {
          location: '$_id',
          totalProfiles: 1,
          approvalRate: {
            $multiply: [
              {
                $cond: [
                  { $gt: ['$totalProfiles', 0] },
                  { $divide: ['$approvedProfiles', '$totalProfiles'] },
                  0
                ]
              },
              100
            ]
          }
        }
      },
      {
        $sort: { approvalRate: -1 }
      },
      {
        $limit: 10
      }
    ]);

    const topPerformingLocations = locationStats.map(item => ({
      location: item.location || 'Unknown',
      approvalRate: item.approvalRate,
      totalProfiles: item.totalProfiles
    }));

    res.json({
      totalProfiles,
      submittedProfiles,
      approvedProfiles,
      rejectedProfiles,
      pendingProfiles,
      completionRates,
      monthlySubmissions: transformedMonthlySubmissions,
      locationDistribution: transformedLocationDistribution,
      jobTitleDistribution: transformedJobTitleDistribution,
      statusTrends: transformedStatusTrends,
      averageCompletionTime,
      topPerformingLocations
    });
  } catch (error) {
    console.error('Get analytics error:', error);
    res.status(500).json({
      error: 'Failed to get analytics',
      message: 'Internal server error'
    });
  }
});

// Export profiles data (admin only)
router.get('/export', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const { type = 'basic' } = req.query;
    
    const profiles = await Profile.find()
      .populate('userId', 'email')
      .sort({ createdAt: -1 });

    // Transform data for export
    const transformedProfiles = profiles.map(profile => ({
      _id: profile._id,
      fullName: profile.fullName,
      email: profile.userId.email,
      phone: profile.phone,
      baseCity: profile.baseCity,
      jobTitle: profile.jobTitle,
      applicationStatus: profile.applicationStatus || 'draft',
      submissionDate: profile.submissionDate,
      createdAt: profile.createdAt,
      updatedAt: profile.updatedAt,
      personalInfoCompleted: profile.personalInfoCompleted,
      identityVerified: profile.identityVerified,
      professionalBackgroundCompleted: profile.professionalBackgroundCompleted,
      healthAssessmentCompleted: profile.healthAssessmentCompleted,
      referencesCompleted: profile.referencesCompleted,
      documentsUploaded: profile.documentsUploaded,
      profileSubmitted: profile.profileSubmitted,
      prescreenResult: profile.prescreenResult,
      // Include detailed data for detailed export
      dateOfBirth: profile.dateOfBirth,
      gender: profile.gender,
      address: profile.address,
      emergencyContacts: profile.emergencyContacts,
      identityDocuments: profile.identityDocuments,
      experience: profile.experience,
      education: profile.education,
      certifications: profile.certifications,
      references: profile.references,
      documents: profile.documents,
      notes: profile.notes
    }));

    let csvData;
    let filename;

    if (type === 'detailed') {
      csvData = generateDetailedCSV(transformedProfiles);
      filename = 'profiles-detailed-export';
    } else {
      csvData = convertToCSV(transformedProfiles);
      filename = 'profiles-basic-export';
    }

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=${filename}.csv`);
    res.send(csvData);
  } catch (error) {
    console.error('Export profiles error:', error);
    res.status(500).json({
      error: 'Failed to export profiles',
      message: 'Internal server error'
    });
  }
});

// Export statistics (admin only)
router.get('/export/stats', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const stats = await getStats();
    const csvData = generateStatsCSV(stats);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=statistics-export.csv');
    res.send(csvData);
  } catch (error) {
    console.error('Export stats error:', error);
    res.status(500).json({
      error: 'Failed to export statistics',
      message: 'Internal server error'
    });
  }
});

// Helper function to get stats (reused from stats endpoint)
async function getStats() {
  const totalProfiles = await Profile.countDocuments();
  const submittedProfiles = await Profile.countDocuments({ profileSubmitted: true });
  const approvedProfiles = await Profile.countDocuments({ applicationStatus: 'approved' });
  const pendingReview = await Profile.countDocuments({ 
    applicationStatus: { $in: ['submitted', 'under_review'] },
    profileSubmitted: true
  });
  const rejectedProfiles = await Profile.countDocuments({ applicationStatus: 'rejected' });

  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
  const newThisWeek = await Profile.countDocuments({
    createdAt: { $gte: oneWeekAgo }
  });

  const completedProfiles = await Profile.countDocuments({
    personalInfoCompleted: true,
    identityVerified: true,
    professionalBackgroundCompleted: true,
    healthAssessmentCompleted: true,
    referencesCompleted: true,
    documentsUploaded: true,
    profileSubmitted: true
  });

  const completionRate = totalProfiles > 0 ? Math.round((completedProfiles / totalProfiles) * 100) : 0;

  return {
    totalProfiles,
    submittedProfiles,
    approvedProfiles,
    pendingReview,
    rejectedProfiles,
    newThisWeek,
    completionRate
  };
}

module.exports = router;
