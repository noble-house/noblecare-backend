const mongoose = require('mongoose');

const reminderSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  profileId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Profile',
    required: true
  },
  type: {
    type: String,
    enum: ['welcome', 'progress', 'completion', 'submission'],
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'sent', 'failed'],
    default: 'pending'
  },
  scheduledFor: {
    type: Date,
    required: true
  },
  sentAt: {
    type: Date
  },
  emailSent: {
    type: Boolean,
    default: false
  },
  emailError: {
    type: String
  },
  reminderData: {
    completionPercentage: Number,
    incompleteSteps: [String],
    daysSinceLastActivity: Number,
    profileUrl: String
  },
  metadata: {
    attemptCount: {
      type: Number,
      default: 0
    },
    lastAttemptAt: Date,
    nextAttemptAt: Date
  }
}, {
  timestamps: true
});

// Indexes for efficient queries
reminderSchema.index({ userId: 1, type: 1 });
reminderSchema.index({ status: 1, scheduledFor: 1 });
reminderSchema.index({ profileId: 1 });

module.exports = mongoose.model('Reminder', reminderSchema);
