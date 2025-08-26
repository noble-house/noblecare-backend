const express = require('express');
const AdminUser = require('../models/AdminUser');
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const { authenticateToken, requirePermission, logAdminActivity } = require('../middleware/auth');

const router = express.Router();

// Get all admin users
router.get('/', authenticateToken, requirePermission('admins.view'), async (req, res) => {
  try {
    const { page = 1, limit = 20, role, isActive } = req.query;
    
    const filter = {};
    if (role) filter.role = role;
    // Remove isActive filter to show all admin users regardless of status
    // if (isActive !== undefined) filter.isActive = isActive === 'true';

    console.log('🔍 Admin users query filter:', filter);
    console.log('🔍 Query params:', { page, limit, role, isActive });

    const adminUsers = await AdminUser.find(filter)
      .populate('userId', 'email fullName')
      .populate('createdBy', 'email fullName')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    console.log('🔍 Found admin users:', adminUsers.length);

    // Handle cases where fullName might be missing and properly extract user data
    const processedAdminUsers = adminUsers.map(admin => {
      const adminObj = admin.toObject();
      
      // Extract user data properly from populated field
      let userData = adminObj.userId;
      if (userData && userData._doc) {
        userData = userData._doc;
      }
      
      return {
        ...adminObj,
        userId: {
          _id: userData?._id || userData?.id,
          email: userData?.email || 'Unknown Email',
          fullName: userData?.fullName || 'Unknown User'
        }
      };
    });

    const total = await AdminUser.countDocuments(filter);
    console.log('🔍 Total admin users in database:', total);

    const response = {
      adminUsers: processedAdminUsers,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    };

    console.log('🔍 Sending response:', {
      adminUsersCount: processedAdminUsers.length,
      total,
      totalPages: response.totalPages
    });

    res.json(response);
  } catch (error) {
    console.error('Get admin users error:', error);
    res.status(500).json({
      error: 'Failed to get admin users',
      message: 'Internal server error'
    });
  }
});

// Get admin user by ID
router.get('/:id', authenticateToken, requirePermission('admins.view'), async (req, res) => {
  try {
    const adminUser = await AdminUser.findById(req.params.id)
      .populate('userId', 'email fullName')
      .populate('createdBy', 'email fullName');

    if (!adminUser) {
      return res.status(404).json({
        error: 'Admin user not found',
        message: 'Admin user does not exist'
      });
    }

    // Handle cases where fullName might be missing
    const processedAdminUser = {
      ...adminUser.toObject(),
      userId: {
        ...adminUser.userId,
        fullName: adminUser.userId?.fullName || 'Unknown User'
      }
    };

    res.json({ adminUser: processedAdminUser });
  } catch (error) {
    console.error('Get admin user error:', error);
    res.status(500).json({
      error: 'Failed to get admin user',
      message: 'Internal server error'
    });
  }
});

// Create new admin user
router.post('/', authenticateToken, requirePermission('admins.create'), logAdminActivity('admin_created', 'admin', 'AdminUser'), async (req, res) => {
  try {
    const { email, password, fullName, role, notes } = req.body;

    if (!email || !password || !fullName || !role) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'Email, password, full name, and role are required'
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        error: 'User already exists',
        message: 'A user with this email already exists'
      });
    }

    // Create new user
    const hashedPassword = await bcrypt.hash(password, 12);
    const user = new User({
      email,
      password: hashedPassword,
      fullName,
      role: 'admin',
      isActive: true
    });

    await user.save();

    // Create admin user record
    const adminUser = new AdminUser({
      userId: user._id,
      role,
      notes,
      createdBy: req.user._id
    });

    await adminUser.save();

    // Populate the response
    const populatedAdminUser = await AdminUser.findById(adminUser._id)
      .populate('userId', 'email fullName')
      .populate('createdBy', 'email fullName');

    res.status(201).json({
      message: 'Admin user created successfully',
      adminUser: populatedAdminUser
    });
  } catch (error) {
    console.error('Create admin user error:', error);
    res.status(500).json({
      error: 'Failed to create admin user',
      message: 'Internal server error'
    });
  }
});

// Update admin user
router.put('/:id', authenticateToken, requirePermission('admins.update'), logAdminActivity('admin_updated', 'admin', 'AdminUser'), async (req, res) => {
  try {
    const { role, isActive, notes } = req.body;

    const adminUser = await AdminUser.findById(req.params.id);
    if (!adminUser) {
      return res.status(404).json({
        error: 'Admin user not found',
        message: 'Admin user does not exist'
      });
    }

    // Update fields
    if (role !== undefined) adminUser.role = role;
    if (isActive !== undefined) adminUser.isActive = isActive;
    if (notes !== undefined) adminUser.notes = notes;

    await adminUser.save();

    // Populate the response
    const updatedAdminUser = await AdminUser.findById(adminUser._id)
      .populate('userId', 'email fullName')
      .populate('createdBy', 'email fullName');

    res.json({
      message: 'Admin user updated successfully',
      adminUser: updatedAdminUser
    });
  } catch (error) {
    console.error('Update admin user error:', error);
    res.status(500).json({
      error: 'Failed to update admin user',
      message: 'Internal server error'
    });
  }
});

// Delete admin user
router.delete('/:id', authenticateToken, requirePermission('admins.delete'), logAdminActivity('admin_deleted', 'admin', 'AdminUser'), async (req, res) => {
  try {
    const adminUser = await AdminUser.findById(req.params.id);
    if (!adminUser) {
      return res.status(404).json({
        error: 'Admin user not found',
        message: 'Admin user does not exist'
      });
    }

    // Don't allow deletion of the current admin
    if (adminUser.userId.toString() === req.user._id.toString()) {
      return res.status(400).json({
        error: 'Cannot delete yourself',
        message: 'You cannot delete your own admin account'
      });
    }

    // Deactivate the user account
    await User.findByIdAndUpdate(adminUser.userId, { isActive: false });
    
    // Delete the admin user record
    await AdminUser.findByIdAndDelete(req.params.id);

    res.json({
      message: 'Admin user deleted successfully'
    });
  } catch (error) {
    console.error('Delete admin user error:', error);
    res.status(500).json({
      error: 'Failed to delete admin user',
      message: 'Internal server error'
    });
  }
});

// Update admin user password
router.put('/:id/password', authenticateToken, requirePermission('admins.update'), logAdminActivity('admin_updated', 'admin', 'AdminUser'), async (req, res) => {
  try {
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({
        error: 'Missing password',
        message: 'New password is required'
      });
    }

    const adminUser = await AdminUser.findById(req.params.id);
    if (!adminUser) {
      return res.status(404).json({
        error: 'Admin user not found',
        message: 'Admin user does not exist'
      });
    }

    // Update user password
    const hashedPassword = await bcrypt.hash(password, 12);
    await User.findByIdAndUpdate(adminUser.userId, { password: hashedPassword });

    res.json({
      message: 'Admin user password updated successfully'
    });
  } catch (error) {
    console.error('Update admin password error:', error);
    res.status(500).json({
      error: 'Failed to update admin password',
      message: 'Internal server error'
    });
  }
});

// Get admin user statistics
router.get('/stats/overview', authenticateToken, requirePermission('admins.view'), async (req, res) => {
  try {
    const stats = await AdminUser.aggregate([
      {
        $group: {
          _id: '$role',
          count: { $sum: 1 },
          activeCount: {
            $sum: { $cond: ['$isActive', 1, 0] }
          }
        }
      }
    ]);

    const totalAdmins = await AdminUser.countDocuments();
    const activeAdmins = await AdminUser.countDocuments({ isActive: true });
    const recentLogins = await AdminUser.countDocuments({
      lastLogin: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
    });

    res.json({
      roleStats: stats,
      totalAdmins,
      activeAdmins,
      recentLogins
    });
  } catch (error) {
    console.error('Get admin stats error:', error);
    res.status(500).json({
      error: 'Failed to get admin statistics',
      message: 'Internal server error'
    });
  }
});

module.exports = router;
