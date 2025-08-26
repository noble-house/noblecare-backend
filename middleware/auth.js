const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AdminUser = require('../models/AdminUser');
const AdminActivityService = require('../utils/adminActivityService');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

// Middleware to verify JWT token
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({ 
        error: 'Access token required',
        message: 'No token provided' 
      });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Check if user still exists and is active
    const user = await User.findById(decoded.userId);
    if (!user || !user.isActive) {
      return res.status(401).json({ 
        error: 'Invalid token',
        message: 'User not found or inactive' 
      });
    }

    // For admin users, get additional admin permissions
    if (user.role === 'admin') {
      const adminUser = await AdminUser.findOne({ userId: user._id, isActive: true });
      if (adminUser) {
        req.adminUser = adminUser;
        req.adminPermissions = adminUser.permissions;
      }
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ 
        error: 'Invalid token',
        message: 'Token is invalid' 
      });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ 
        error: 'Token expired',
        message: 'Token has expired' 
      });
    }
    
    console.error('Auth middleware error:', error);
    res.status(500).json({ 
      error: 'Authentication error',
      message: 'Internal server error' 
    });
  }
};

// Middleware to check if user has required role
const requireRole = (roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ 
        error: 'Authentication required',
        message: 'User not authenticated' 
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ 
        error: 'Insufficient permissions',
        message: 'You do not have permission to access this resource' 
      });
    }

    next();
  };
};

// Generate JWT token
const generateToken = (userId) => {
  return jwt.sign(
    { userId },
    JWT_SECRET,
    { expiresIn: '7d' } // Token expires in 7 days
  );
};

// Middleware to check specific admin permissions
const requirePermission = (permission) => {
  return async (req, res, next) => {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ 
        error: 'Admin access required',
        message: 'Only admin users can access this resource' 
      });
    }

    if (!req.adminUser || !req.adminUser.isActive) {
      return res.status(403).json({ 
        error: 'Admin account inactive',
        message: 'Your admin account is not active' 
      });
    }

    const [category, action] = permission.split('.');
    const hasPermission = req.adminPermissions?.[category]?.[action];

    if (!hasPermission) {
      return res.status(403).json({ 
        error: 'Insufficient permissions',
        message: `You don't have permission to ${action} ${category}` 
      });
    }

    next();
  };
};

// Middleware to log admin activities
const logAdminActivity = (action, targetType, targetModel) => {
  return async (req, res, next) => {
    const originalSend = res.send;
    
    res.send = function(data) {
      // Log activity after response is sent successfully
      if (res.statusCode >= 200 && res.statusCode < 300) {
        const targetId = req.params.id || req.body.targetId || req.body.userId;
        const details = {
          method: req.method,
          path: req.path,
          body: req.body,
          params: req.params,
          query: req.query
        };

        AdminActivityService.logActivity(
          req.user._id,
          action,
          targetType,
          targetId,
          targetModel,
          details,
          req
        ).catch(err => console.error('Error logging activity:', err));
      }
      
      originalSend.call(this, data);
    };
    
    next();
  };
};

module.exports = {
  authenticateToken,
  requireRole,
  requirePermission,
  generateToken,
  logAdminActivity
};
