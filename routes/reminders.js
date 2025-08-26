const express = require('express');
const Reminder = require('../models/Reminder');
const Profile = require('../models/Profile');
const User = require('../models/User');
const { authenticateToken, requireRole } = require('../middleware/auth');
const reminderService = require('../utils/reminderService');

const router = express.Router();

// Get all reminders (admin only)
router.get('/', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const { page = 1, limit = 20, status, type, userId } = req.query;
    
    const filter = {};
    if (status) filter.status = status;
    if (type) filter.type = type;
    if (userId) filter.userId = userId;

    const reminders = await Reminder.find(filter)
      .populate('userId', 'email')
      .populate('profileId', 'fullName')
      .sort({ scheduledFor: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Reminder.countDocuments(filter);

    res.json({
      reminders,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Get reminders error:', error);
    res.status(500).json({
      error: 'Failed to get reminders',
      message: 'Internal server error'
    });
  }
});

// Get reminder statistics (admin only)
router.get('/stats', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const stats = await reminderService.getReminderStats();
    
    // Get additional stats
    const totalReminders = await Reminder.countDocuments();
    const pendingReminders = await Reminder.countDocuments({ status: 'pending' });
    const sentReminders = await Reminder.countDocuments({ status: 'sent' });
    const failedReminders = await Reminder.countDocuments({ status: 'failed' });

    // Get reminders scheduled for today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const todayReminders = await Reminder.countDocuments({
      scheduledFor: { $gte: today, $lt: tomorrow }
    });

    console.log('Stats endpoint called - Current counts:', {
      total: totalReminders,
      pending: pendingReminders,
      sent: sentReminders,
      failed: failedReminders,
      today: todayReminders
    });

    res.json({
      stats,
      summary: {
        total: totalReminders,
        pending: pendingReminders,
        sent: sentReminders,
        failed: failedReminders,
        today: todayReminders
      }
    });
  } catch (error) {
    console.error('Get reminder stats error:', error);
    res.status(500).json({
      error: 'Failed to get reminder statistics',
      message: 'Internal server error'
    });
  }
});

// Schedule reminder for a specific user (admin only)
router.post('/schedule', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const { userId, type, delay } = req.body;

    if (!userId || !type) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'User ID and reminder type are required'
      });
    }

    // Find user's profile
    const profile = await Profile.findOne({ userId });
    if (!profile) {
      return res.status(404).json({
        error: 'Profile not found',
        message: 'User profile does not exist'
      });
    }

    const reminder = await reminderService.scheduleReminder(userId, profile._id, type, delay);

    res.status(201).json({
      message: 'Reminder scheduled successfully',
      reminder
    });
  } catch (error) {
    console.error('Schedule reminder error:', error);
    res.status(500).json({
      error: 'Failed to schedule reminder',
      message: 'Internal server error'
    });
  }
});

// Cancel reminder (admin only)
router.put('/:reminderId/cancel', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const { reminderId } = req.params;
    const { reason } = req.body;

    const reminder = await Reminder.findById(reminderId);
    if (!reminder) {
      return res.status(404).json({
        error: 'Reminder not found',
        message: 'Reminder does not exist'
      });
    }

    reminder.status = 'cancelled';
    reminder.emailError = `Cancelled by admin: ${reason || 'No reason provided'}`;
    await reminder.save();

    res.json({
      message: 'Reminder cancelled successfully',
      reminder
    });
  } catch (error) {
    console.error('Cancel reminder error:', error);
    res.status(500).json({
      error: 'Failed to cancel reminder',
      message: 'Internal server error'
    });
  }
});

// Reschedule reminder (admin only)
router.put('/:reminderId/reschedule', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const { reminderId } = req.params;
    const { scheduledFor } = req.body;

    if (!scheduledFor) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'Scheduled date is required'
      });
    }

    const reminder = await Reminder.findById(reminderId);
    if (!reminder) {
      return res.status(404).json({
        error: 'Reminder not found',
        message: 'Reminder does not exist'
      });
    }

    reminder.scheduledFor = new Date(scheduledFor);
    reminder.status = 'pending';
    reminder.emailError = null;
    await reminder.save();

    res.json({
      message: 'Reminder rescheduled successfully',
      reminder
    });
  } catch (error) {
    console.error('Reschedule reminder error:', error);
    res.status(500).json({
      error: 'Failed to reschedule reminder',
      message: 'Internal server error'
    });
  }
});

// Process pending reminders manually (admin only)
router.post('/process', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    await reminderService.processPendingReminders();
    
    res.json({
      message: 'Pending reminders processed successfully'
    });
  } catch (error) {
    console.error('Process reminders error:', error);
    res.status(500).json({
      error: 'Failed to process reminders',
      message: 'Internal server error'
    });
  }
});

// Send specific reminder to user (admin only)
router.post('/send', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const { userId, type, delay = 0 } = req.body;

    if (!userId || !type) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'User ID and reminder type are required'
      });
    }

    // Find user's profile
    const profile = await Profile.findOne({ userId });
    if (!profile) {
      return res.status(404).json({
        error: 'Profile not found',
        message: 'User profile does not exist'
      });
    }

    let reminder;

    // If delay is 0, create and process immediately without scheduling
    if (delay === 0) {
      // Create a reminder for immediate processing
      reminder = new Reminder({
        userId,
        profileId: profile._id,
        type,
        scheduledFor: new Date(),
        status: 'pending'
      });
      
      await reminder.save();
      
      // Populate the reminder with user and profile data before processing
      const populatedReminder = await Reminder.findById(reminder._id)
        .populate('userId', 'email')
        .populate('profileId', 'fullName');
      
      await reminderService.processReminder(populatedReminder);
      
      // Add a small delay to ensure database is updated
      await new Promise(resolve => setTimeout(resolve, 100));
    } else {
      // Schedule the reminder for later
      reminder = await reminderService.scheduleReminder(userId, profile._id, type, delay);
    }

    res.status(201).json({
      message: 'Reminder sent successfully',
      reminder
    });
  } catch (error) {
    console.error('Send reminder error:', error);
    res.status(500).json({
      error: 'Failed to send reminder',
      message: 'Internal server error'
    });
  }
});

// Get reminders for a specific user (admin only)
router.get('/user/:userId', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const { userId } = req.params;
    const { status, type } = req.query;

    const filter = { userId };
    if (status) filter.status = status;
    if (type) filter.type = type;

    const reminders = await Reminder.find(filter)
      .populate('profileId', 'fullName')
      .sort({ scheduledFor: -1 });

    res.json({ reminders });
  } catch (error) {
    console.error('Get user reminders error:', error);
    res.status(500).json({
      error: 'Failed to get user reminders',
      message: 'Internal server error'
    });
  }
});

// Cancel all reminders for a user (admin only)
router.delete('/user/:userId', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const { userId } = req.params;
    const { reason } = req.body;

    await reminderService.cancelUserReminders(userId, reason);

    res.json({
      message: 'All user reminders cancelled successfully'
    });
  } catch (error) {
    console.error('Cancel user reminders error:', error);
    res.status(500).json({
      error: 'Failed to cancel user reminders',
      message: 'Internal server error'
    });
  }
});

// Get reminder configuration (admin only)
router.get('/config', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    res.json({
      config: reminderService.reminderConfig
    });
  } catch (error) {
    console.error('Get reminder config error:', error);
    res.status(500).json({
      error: 'Failed to get reminder configuration',
      message: 'Internal server error'
    });
  }
});

// Update reminder configuration (admin only)
router.put('/config', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const { config } = req.body;

    if (!config || typeof config !== 'object') {
      return res.status(400).json({
        error: 'Invalid configuration',
        message: 'Configuration object is required'
      });
    }

    // Update the reminder service configuration
    Object.assign(reminderService.reminderConfig, config);

    res.json({
      message: 'Reminder configuration updated successfully',
      config: reminderService.reminderConfig
    });
  } catch (error) {
    console.error('Update reminder config error:', error);
    res.status(500).json({
      error: 'Failed to update reminder configuration',
      message: 'Internal server error'
    });
  }
});

module.exports = router;
