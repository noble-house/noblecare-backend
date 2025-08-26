const mongoose = require('mongoose');

const adminUserSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  role: {
    type: String,
    required: true,
    enum: ['super_admin', 'admin', 'viewer'],
    default: 'admin'
  },
  permissions: {
    profiles: {
      view: { type: Boolean, default: true },
      approve: { type: Boolean, default: true },
      reject: { type: Boolean, default: true },
      export: { type: Boolean, default: true }
    },
    reminders: {
      view: { type: Boolean, default: true },
      send: { type: Boolean, default: true },
      cancel: { type: Boolean, default: true },
      configure: { type: Boolean, default: false }
    },
    users: {
      view: { type: Boolean, default: true },
      block: { type: Boolean, default: false },
      unblock: { type: Boolean, default: false }
    },
    admins: {
      view: { type: Boolean, default: false },
      create: { type: Boolean, default: false },
      update: { type: Boolean, default: false },
      delete: { type: Boolean, default: false }
    },
    analytics: {
      view: { type: Boolean, default: true },
      export: { type: Boolean, default: false }
    },
    system: {
      config: { type: Boolean, default: false },
      logs: { type: Boolean, default: false }
    }
  },
  isActive: {
    type: Boolean,
    default: true
  },
  lastLogin: {
    type: Date
  },
  loginCount: {
    type: Number,
    default: 0
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  notes: {
    type: String,
    trim: true
  }
}, {
  timestamps: true
});

// Set default permissions based on role
adminUserSchema.pre('save', function(next) {
  if (this.isModified('role')) {
    switch (this.role) {
      case 'super_admin':
        this.permissions = {
          profiles: { view: true, approve: true, reject: true, export: true },
          reminders: { view: true, send: true, cancel: true, configure: true },
          users: { view: true, block: true, unblock: true },
          admins: { view: true, create: true, update: true, delete: true },
          analytics: { view: true, export: true },
          system: { config: true, logs: true }
        };
        break;
      case 'admin':
        this.permissions = {
          profiles: { view: true, approve: true, reject: true, export: true },
          reminders: { view: true, send: true, cancel: true, configure: false },
          users: { view: true, block: false, unblock: false },
          admins: { view: false, create: false, update: false, delete: false },
          analytics: { view: true, export: false },
          system: { config: false, logs: false }
        };
        break;
      case 'viewer':
        this.permissions = {
          profiles: { view: true, approve: false, reject: false, export: false },
          reminders: { view: true, send: false, cancel: false, configure: false },
          users: { view: true, block: false, unblock: false },
          admins: { view: false, create: false, update: false, delete: false },
          analytics: { view: true, export: false },
          system: { config: false, logs: false }
        };
        break;
    }
  }
  next();
});

module.exports = mongoose.model('AdminUser', adminUserSchema);
