const Reminder = require('../models/Reminder');
const Profile = require('../models/Profile');
const User = require('../models/User');
const { 
  sendWelcomeEmail, 
  sendProfileReminderEmail, 
  sendCompletionReminderEmail,
  sendSubmissionReminderEmail 
} = require('./emailService');

class ReminderService {
  constructor() {
    this.reminderConfig = {
      welcome: {
        delay: 1, // 1 day after signup
        maxAttempts: 1
      },
      progress: {
        delay: 3, // 3 days after last activity
        maxAttempts: 3,
        interval: 7 // 7 days between attempts
      },
      completion: {
        delay: 7, // 7 days after reaching 80% completion
        maxAttempts: 2,
        interval: 14 // 14 days between attempts
      },
      submission: {
        delay: 2, // 2 days after 100% completion
        maxAttempts: 2,
        interval: 5 // 5 days between attempts
      }
    };
  }

  // Calculate profile completion percentage
  calculateCompletionPercentage(profile) {
    const steps = [
      'prescreenCompleted',
      'personalInfoCompleted', 
      'identityVerified',
      'professionalBackgroundCompleted',
      'healthAssessmentCompleted',
      'referencesCompleted',
      'documentsUploaded',
      'profileSubmitted'
    ];

    const completedSteps = steps.filter(step => profile[step]).length;
    return Math.round((completedSteps / steps.length) * 100);
  }

  // Get incomplete steps
  getIncompleteSteps(profile) {
    const stepMapping = {
      prescreenCompleted: 'Prescreen Assessment',
      personalInfoCompleted: 'Personal Information',
      identityVerified: 'Identity Verification',
      professionalBackgroundCompleted: 'Professional Background',
      healthAssessmentCompleted: 'Health Assessment',
      referencesCompleted: 'References',
      documentsUploaded: 'Document Upload',
      profileSubmitted: 'Profile Submission'
    };

    return Object.entries(stepMapping)
      .filter(([key]) => !profile[key])
      .map(([, name]) => name);
  }

  // Calculate days since last activity
  calculateDaysSinceLastActivity(profile) {
    const lastActivity = profile.updatedAt || profile.createdAt;
    const now = new Date();
    const diffTime = Math.abs(now - lastActivity);
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  // Schedule a reminder
  async scheduleReminder(userId, profileId, type, customDelay = null) {
    try {
      const config = this.reminderConfig[type];
      if (!config) {
        throw new Error(`Invalid reminder type: ${type}`);
      }

      const delay = customDelay || config.delay;
      const scheduledFor = new Date();
      scheduledFor.setDate(scheduledFor.getDate() + delay);

      // Check if reminder already exists
      const existingReminder = await Reminder.findOne({
        userId,
        profileId,
        type,
        status: { $in: ['pending', 'sent'] }
      });

      if (existingReminder) {
        return existingReminder;
      }

      const reminder = new Reminder({
        userId,
        profileId,
        type,
        scheduledFor,
        status: 'pending'
      });

      await reminder.save();
      console.log(`Scheduled ${type} reminder for user ${userId} on ${scheduledFor}`);
      return reminder;
    } catch (error) {
      console.error('Error scheduling reminder:', error);
      throw error;
    }
  }

  // Process pending reminders
  async processPendingReminders() {
    try {
      const now = new Date();
      const pendingReminders = await Reminder.find({
        status: 'pending',
        scheduledFor: { $lte: now }
      }).populate('userId').populate('profileId');

      console.log(`Processing ${pendingReminders.length} pending reminders`);

      for (const reminder of pendingReminders) {
        await this.processReminder(reminder);
      }
    } catch (error) {
      console.error('Error processing pending reminders:', error);
    }
  }

    // Process a single reminder
  async processReminder(reminder) {
    try {
      const { userId, profileId, type } = reminder;

      if (!userId || !profileId) {
        console.error('Invalid reminder data:', reminder._id);
        return;
      }

      // Update attempt count
      reminder.metadata.attemptCount += 1;
      reminder.metadata.lastAttemptAt = new Date();

      // Get the actual profile data
      const profile = await Profile.findById(profileId._id || profileId);
      if (!profile) {
        console.error('Profile not found for reminder:', reminder._id);
        reminder.status = 'failed';
        reminder.emailError = 'Profile not found';
        await reminder.save();
        return;
      }

      // Calculate reminder data
      const completionPercentage = this.calculateCompletionPercentage(profile);
      const incompleteSteps = this.getIncompleteSteps(profile);
      const daysSinceLastActivity = this.calculateDaysSinceLastActivity(profile);

      reminder.reminderData = {
        completionPercentage,
        incompleteSteps,
        daysSinceLastActivity,
        profileUrl: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/dashboard`
      };

      // Send email based on reminder type
      let emailSent = false;
      let emailError = null;

      // Get user email and profile name safely
      const userEmail = userId.email || (typeof userId === 'object' ? userId.email : null);
      const profileName = profileId.fullName || (typeof profileId === 'object' ? profileId.fullName : null);

      console.log('Processing reminder with data:', {
        reminderId: reminder._id,
        userId: userId,
        profileId: profileId,
        userEmail: userEmail,
        profileName: profileName,
        type: type
      });

      if (!userEmail) {
        emailError = 'User email not found';
        console.error('User email is undefined for reminder:', reminder._id);
        console.error('User data:', userId);
      } else {
        try {
          let emailResult;
          switch (type) {
            case 'welcome':
              emailResult = await sendWelcomeEmail(userEmail, profileName || 'User');
              break;
            
            case 'progress':
              emailResult = await sendProfileReminderEmail(
                userEmail, 
                profileName || 'User', 
                completionPercentage, 
                incompleteSteps,
                daysSinceLastActivity
              );
              break;
            
            case 'completion':
              emailResult = await sendCompletionReminderEmail(
                userEmail,
                profileName || 'User',
                completionPercentage,
                incompleteSteps
              );
              break;
            
            case 'submission':
              emailResult = await sendSubmissionReminderEmail(
                userEmail,
                profileName || 'User'
              );
              break;
            
            default:
              emailError = `Unknown reminder type: ${type}`;
          }

          // Check if email was actually sent successfully
          if (emailResult && emailResult.success) {
            emailSent = true;
          } else {
            emailError = emailResult?.error || 'Email service failed';
            console.error(`Email service failed for ${type} reminder:`, emailResult);
          }
        } catch (error) {
          emailError = error.message;
          console.error(`Failed to send ${type} reminder email:`, error);
        }
      }

      // Update reminder status
      if (emailSent) {
        reminder.status = 'sent';
        reminder.sentAt = new Date();
        reminder.emailSent = true;
      } else {
        const config = this.reminderConfig[type];
        if (reminder.metadata.attemptCount >= config.maxAttempts) {
          reminder.status = 'failed';
          reminder.emailError = emailError;
        } else {
          // Schedule retry
          const nextAttempt = new Date();
          nextAttempt.setDate(nextAttempt.getDate() + config.interval);
          reminder.metadata.nextAttemptAt = nextAttempt;
          reminder.scheduledFor = nextAttempt;
        }
      }

      await reminder.save();
      console.log(`Processed ${type} reminder for user ${userEmail || 'unknown'}: ${reminder.status}`);
      console.log('Reminder saved with data:', {
        id: reminder._id,
        status: reminder.status,
        emailSent: reminder.emailSent,
        sentAt: reminder.sentAt,
        emailError: reminder.emailError
      });

    } catch (error) {
      console.error('Error processing reminder:', error);
      reminder.status = 'failed';
      reminder.emailError = error.message;
      await reminder.save();
    }
  }

  // Schedule reminders for a user based on their profile status
  async scheduleUserReminders(userId, profileId) {
    try {
      const profile = await Profile.findById(profileId);
      if (!profile) {
        throw new Error('Profile not found');
      }

      const completionPercentage = this.calculateCompletionPercentage(profile);
      const daysSinceLastActivity = this.calculateDaysSinceLastActivity(profile);

      // Schedule welcome reminder if user just signed up
      if (daysSinceLastActivity <= 1 && completionPercentage < 20) {
        await this.scheduleReminder(userId, profileId, 'welcome');
      }

      // Schedule progress reminder if user has been inactive
      if (daysSinceLastActivity >= 3 && completionPercentage < 80) {
        await this.scheduleReminder(userId, profileId, 'progress');
      }

      // Schedule completion reminder if user is close to completion
      if (completionPercentage >= 80 && completionPercentage < 100) {
        await this.scheduleReminder(userId, profileId, 'completion');
      }

      // Schedule submission reminder if profile is complete but not submitted
      if (completionPercentage === 100 && !profile.profileSubmitted) {
        await this.scheduleReminder(userId, profileId, 'submission');
      }

    } catch (error) {
      console.error('Error scheduling user reminders:', error);
    }
  }

  // Cancel reminders for a user
  async cancelUserReminders(userId, reason = 'profile_completed') {
    try {
      await Reminder.updateMany(
        { userId, status: 'pending' },
        { 
          status: 'cancelled',
          emailError: `Cancelled: ${reason}`,
          metadata: { ...this.metadata, cancelledAt: new Date() }
        }
      );
      console.log(`Cancelled pending reminders for user ${userId}`);
    } catch (error) {
      console.error('Error cancelling user reminders:', error);
    }
  }

  // Get reminder statistics
  async getReminderStats() {
    try {
      const stats = await Reminder.aggregate([
        {
          $group: {
            _id: '$type',
            total: { $sum: 1 },
            sent: { $sum: { $cond: [{ $eq: ['$status', 'sent'] }, 1, 0] } },
            pending: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
            failed: { $sum: { $cond: [{ $eq: ['$status', 'failed'] }, 1, 0] } }
          }
        }
      ]);

      return stats.reduce((acc, stat) => {
        acc[stat._id] = {
          total: stat.total,
          sent: stat.sent,
          pending: stat.pending,
          failed: stat.failed,
          successRate: stat.total > 0 ? Math.round((stat.sent / stat.total) * 100) : 0
        };
        return acc;
      }, {});
    } catch (error) {
      console.error('Error getting reminder stats:', error);
      return {};
    }
  }
}

module.exports = new ReminderService();
