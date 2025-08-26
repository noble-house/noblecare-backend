const mongoose = require('mongoose');

const adminActivitySchema = new mongoose.Schema({
  adminId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  action: {
    type: String,
    required: true,
    enum: [
      'profile_approved',
      'profile_rejected',
      'reminder_sent',
      'reminder_cancelled',
      'admin_created',
      'admin_updated',
      'admin_deleted',
      'config_updated',
      'export_generated',
      'user_blocked',
      'user_unblocked',
      'profile_viewed',
      'document_downloaded'
    ]
  },
  targetType: {
    type: String,
    required: true,
    enum: ['profile', 'user', 'reminder', 'admin', 'config', 'export']
  },
  targetId: {
    type: mongoose.Schema.Types.ObjectId,
    refPath: 'targetModel'
  },
  targetModel: {
    type: String,
    required: true,
    enum: ['Profile', 'User', 'Reminder', 'AdminActivity', 'AdminUser']
  },
  details: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  ipAddress: {
    type: String,
    trim: true
  },
  userAgent: {
    type: String,
    trim: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index for efficient querying
adminActivitySchema.index({ adminId: 1, timestamp: -1 });
adminActivitySchema.index({ action: 1, timestamp: -1 });
adminActivitySchema.index({ targetType: 1, targetId: 1 });

module.exports = mongoose.model('AdminActivity', adminActivitySchema);
