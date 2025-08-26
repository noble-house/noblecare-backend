const AdminActivity = require('../models/AdminActivity');
const AdminUser = require('../models/AdminUser');

class AdminActivityService {
  // Log admin activity
  static async logActivity(adminId, action, targetType, targetId, targetModel, details = {}, req = null) {
    try {
      const activityData = {
        adminId,
        action,
        targetType,
        targetId,
        targetModel,
        details,
        ipAddress: req?.ip || req?.connection?.remoteAddress,
        userAgent: req?.headers?.['user-agent']
      };

      const activity = new AdminActivity(activityData);
      await activity.save();

      console.log(`Admin activity logged: ${action} by admin ${adminId}`);
      return activity;
    } catch (error) {
      console.error('Error logging admin activity:', error);
      throw error;
    }
  }

  // Get admin activities with filtering and pagination
  static async getActivities(filters = {}, page = 1, limit = 20) {
    try {
      const query = {};
      
      if (filters.adminId) query.adminId = filters.adminId;
      if (filters.action) query.action = filters.action;
      if (filters.targetType) query.targetType = filters.targetType;
      if (filters.targetId) query.targetId = filters.targetId;
      if (filters.dateFrom) {
        query.timestamp = { $gte: new Date(filters.dateFrom) };
      }
      if (filters.dateTo) {
        query.timestamp = { ...query.timestamp, $lte: new Date(filters.dateTo) };
      }

      const activities = await AdminActivity.find(query)
        .populate('adminId', 'email fullName')
        .populate('targetId')
        .sort({ timestamp: -1 })
        .limit(limit * 1)
        .skip((page - 1) * limit);

      const total = await AdminActivity.countDocuments(query);

      return {
        activities,
        totalPages: Math.ceil(total / limit),
        currentPage: page,
        total
      };
    } catch (error) {
      console.error('Error getting admin activities:', error);
      throw error;
    }
  }

  // Get activity statistics
  static async getActivityStats(adminId = null, dateRange = null) {
    try {
      const matchStage = {};
      if (adminId) matchStage.adminId = adminId;
      if (dateRange) {
        matchStage.timestamp = {
          $gte: new Date(dateRange.from),
          $lte: new Date(dateRange.to)
        };
      }

      const stats = await AdminActivity.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: '$action',
            count: { $sum: 1 }
          }
        },
        { $sort: { count: -1 } }
      ]);

      const totalActivities = await AdminActivity.countDocuments(matchStage);
      const uniqueAdmins = await AdminActivity.distinct('adminId', matchStage);

      return {
        actionStats: stats,
        totalActivities,
        uniqueAdmins: uniqueAdmins.length
      };
    } catch (error) {
      console.error('Error getting activity stats:', error);
      throw error;
    }
  }

  // Get recent activities for dashboard
  static async getRecentActivities(limit = 10) {
    try {
      const activities = await AdminActivity.find()
        .populate('adminId', 'email fullName')
        .populate('targetId')
        .sort({ timestamp: -1 })
        .limit(limit);

      return activities;
    } catch (error) {
      console.error('Error getting recent activities:', error);
      throw error;
    }
  }

  // Get admin user statistics
  static async getAdminUserStats() {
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

      return {
        roleStats: stats,
        totalAdmins,
        activeAdmins
      };
    } catch (error) {
      console.error('Error getting admin user stats:', error);
      throw error;
    }
  }

  // Check if admin has permission
  static async checkPermission(adminId, permission) {
    try {
      const adminUser = await AdminUser.findOne({ userId: adminId, isActive: true });
      if (!adminUser) return false;

      const [category, action] = permission.split('.');
      return adminUser.permissions[category]?.[action] || false;
    } catch (error) {
      console.error('Error checking admin permission:', error);
      return false;
    }
  }

  // Get admin permissions
  static async getAdminPermissions(adminId) {
    try {
      const adminUser = await AdminUser.findOne({ userId: adminId, isActive: true });
      return adminUser?.permissions || null;
    } catch (error) {
      console.error('Error getting admin permissions:', error);
      return null;
    }
  }
}

module.exports = AdminActivityService;
