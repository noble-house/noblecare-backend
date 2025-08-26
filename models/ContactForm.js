const mongoose = require('mongoose');

const contactFormSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true
  },
  phone: {
    type: String,
    trim: true
  },
  subject: {
    type: String,
    required: true,
    trim: true
  },
  message: {
    type: String,
    required: true,
    trim: true
  },
  status: {
    type: String,
    enum: ['new', 'in_progress', 'completed', 'spam'],
    default: 'new'
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  },
  adminNotes: {
    type: String,
    trim: true
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'AdminUser'
  },
  ipAddress: {
    type: String,
    trim: true
  },
  userAgent: {
    type: String,
    trim: true
  },
  source: {
    type: String,
    enum: ['website', 'mobile', 'api'],
    default: 'website'
  },
  tags: [{
    type: String,
    trim: true
  }],
  isRead: {
    type: Boolean,
    default: false
  },
  readAt: {
    type: Date
  },
  respondedAt: {
    type: Date
  },
  responseMessage: {
    type: String,
    trim: true
  }
}, {
  timestamps: true
});

// Index for better query performance
contactFormSchema.index({ status: 1, createdAt: -1 });
contactFormSchema.index({ email: 1 });
contactFormSchema.index({ isRead: 1 });

// Virtual for time since submission
contactFormSchema.virtual('timeSinceSubmission').get(function() {
  return Date.now() - this.createdAt.getTime();
});

// Method to mark as read
contactFormSchema.methods.markAsRead = function() {
  this.isRead = true;
  this.readAt = new Date();
  return this.save();
};

// Method to update status
contactFormSchema.methods.updateStatus = function(status, adminNotes = '') {
  this.status = status;
  if (adminNotes) {
    this.adminNotes = adminNotes;
  }
  if (status === 'completed') {
    this.respondedAt = new Date();
  }
  return this.save();
};

const ContactForm = mongoose.model('ContactForm', contactFormSchema);

module.exports = ContactForm;
