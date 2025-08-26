const express = require('express');
const AdminActivity = require('../models/AdminActivity');
const AdminUser = require('../models/AdminUser');
const { authenticateToken, requirePermission, logAdminActivity } = require('../middleware/auth');
const AdminActivityService = require('../utils/adminActivityService');

const router = express.Router();

// Get admin activities with filtering and pagination
router.get('/', authenticateToken, requirePermission('system.logs'), async (req, res) => {
  try {
    const { page = 1, limit = 20, adminId, action, targetType, targetId, dateFrom, dateTo } = req.query;
    
    const filters = {};
    if (adminId) filters.adminId = adminId;
    if (action) filters.action = action;
    if (targetType) filters.targetType = targetType;
    if (targetId) filters.targetId = targetId;
    if (dateFrom) filters.dateFrom = dateFrom;
    if (dateTo) filters.dateTo = dateTo;

    const result = await AdminActivityService.getActivities(filters, parseInt(page), parseInt(limit));

    res.json(result);
  } catch (error) {
    console.error('Get admin activities error:', error);
    res.status(500).json({
      error: 'Failed to get admin activities',
      message: 'Internal server error'
    });
  }
});

// Get activity statistics
router.get('/stats', authenticateToken, requirePermission('system.logs'), async (req, res) => {
  try {
    const { adminId, dateFrom, dateTo } = req.query;
    
    const dateRange = dateFrom && dateTo ? { from: dateFrom, to: dateTo } : null;
    const stats = await AdminActivityService.getActivityStats(adminId, dateRange);

    res.json(stats);
  } catch (error) {
    console.error('Get activity stats error:', error);
    res.status(500).json({
      error: 'Failed to get activity statistics',
      message: 'Internal server error'
    });
  }
});

// Get recent activities for dashboard
router.get('/recent', authenticateToken, requirePermission('system.logs'), async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    const activities = await AdminActivityService.getRecentActivities(parseInt(limit));

    res.json({ activities });
  } catch (error) {
    console.error('Get recent activities error:', error);
    res.status(500).json({
      error: 'Failed to get recent activities',
      message: 'Internal server error'
    });
  }
});

// Get admin user statistics
router.get('/admin-stats', authenticateToken, requirePermission('admins.view'), async (req, res) => {
  try {
    const stats = await AdminActivityService.getAdminUserStats();
    res.json(stats);
  } catch (error) {
    console.error('Get admin user stats error:', error);
    res.status(500).json({
      error: 'Failed to get admin user statistics',
      message: 'Internal server error'
    });
  }
});

// Get current admin permissions
router.get('/permissions', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        error: 'Admin access required',
        message: 'Only admin users can access permissions'
      });
    }

    const permissions = await AdminActivityService.getAdminPermissions(req.user._id);
    
    if (!permissions) {
      return res.status(404).json({
        error: 'Admin user not found',
        message: 'Admin user configuration not found'
      });
    }

    res.json({ permissions });
  } catch (error) {
    console.error('Get admin permissions error:', error);
    res.status(500).json({
      error: 'Failed to get admin permissions',
      message: 'Internal server error'
    });
  }
});

// Export activities to CSV
router.get('/export', authenticateToken, requirePermission('system.logs'), async (req, res) => {
  try {
    const { adminId, action, targetType, dateFrom, dateTo } = req.query;
    
    const filters = {};
    if (adminId) filters.adminId = adminId;
    if (action) filters.action = action;
    if (targetType) filters.targetType = targetType;
    if (dateFrom) filters.dateFrom = dateFrom;
    if (dateTo) filters.dateTo = dateTo;

    // Get all activities without pagination for export
    const result = await AdminActivityService.getActivities(filters, 1, 10000);
    
    // Convert to CSV format
    const csvHeaders = 'Admin,Action,Target Type,Target ID,IP Address,User Agent,Timestamp\n';
    const csvRows = result.activities.map(activity => {
      const adminEmail = activity.adminId?.email || 'Unknown';
      const targetId = activity.targetId?._id || activity.targetId || 'N/A';
      const ipAddress = activity.ipAddress || 'N/A';
      const userAgent = activity.userAgent || 'N/A';
      const timestamp = activity.timestamp.toISOString();
      
      return `"${adminEmail}","${activity.action}","${activity.targetType}","${targetId}","${ipAddress}","${userAgent}","${timestamp}"`;
    }).join('\n');

    const csvContent = csvHeaders + csvRows;

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=admin-activities.csv');
    res.send(csvContent);

  } catch (error) {
    console.error('Export activities error:', error);
    res.status(500).json({
      error: 'Failed to export activities',
      message: 'Internal server error'
    });
  }
});

module.exports = router;
