const express = require('express');
const ContactForm = require('../models/ContactForm');
const { authenticateToken, requirePermission, logAdminActivity } = require('../middleware/auth');

const router = express.Router();

// Submit contact form (public endpoint)
router.post('/submit', async (req, res) => {
  try {
    const { name, email, phone, subject, message } = req.body;

    // Validation
    if (!name || !email || !subject || !message) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'Name, email, subject, and message are required'
      });
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        error: 'Invalid email format',
        message: 'Please provide a valid email address'
      });
    }

    // Get client information
    const ipAddress = req.ip || req.connection.remoteAddress || req.headers['x-forwarded-for'];
    const userAgent = req.headers['user-agent'];

    // Create contact form submission
    const contactForm = new ContactForm({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone ? phone.trim() : '',
      subject: subject.trim(),
      message: message.trim(),
      ipAddress,
      userAgent,
      source: 'website'
    });

    await contactForm.save();

    // Log admin activity (skip for public submissions to avoid errors)
    // try {
    //   await logAdminActivity('contact_form_submitted', 'contact', 'ContactForm')(req, res, () => {});
    // } catch (error) {
    //   console.log('Admin activity logging failed for public submission');
    // }

    res.status(201).json({
      message: 'Contact form submitted successfully',
      submissionId: contactForm._id
    });

  } catch (error) {
    console.error('Contact form submission error:', error);
    res.status(500).json({
      error: 'Failed to submit contact form',
      message: 'Internal server error'
    });
  }
});

// Get all contact form submissions (admin only)
router.get('/', authenticateToken, requirePermission('profiles.view'), async (req, res) => {
  try {
    const { page = 1, limit = 20, status, priority, isRead, search } = req.query;
    
    const filter = {};
    
    // Status filter
    if (status && status !== 'all') {
      filter.status = status;
    }
    
    // Priority filter
    if (priority && priority !== 'all') {
      filter.priority = priority;
    }
    
    // Read status filter
    if (isRead !== undefined) {
      filter.isRead = isRead === 'true';
    }
    
    // Search filter
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { subject: { $regex: search, $options: 'i' } },
        { message: { $regex: search, $options: 'i' } }
      ];
    }

    const submissions = await ContactForm.find(filter)
      .populate('assignedTo', 'userId')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await ContactForm.countDocuments(filter);

    res.json({
      submissions,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });

  } catch (error) {
    console.error('Get contact form submissions error:', error);
    res.status(500).json({
      error: 'Failed to get contact form submissions',
      message: 'Internal server error'
    });
  }
});

// Get contact form submission by ID (admin only)
router.get('/:id', authenticateToken, requirePermission('profiles.view'), async (req, res) => {
  try {
    const submission = await ContactForm.findById(req.params.id)
      .populate('assignedTo', 'userId');

    if (!submission) {
      return res.status(404).json({
        error: 'Contact form submission not found',
        message: 'Submission does not exist'
      });
    }

    // Mark as read if not already read
    if (!submission.isRead) {
      await submission.markAsRead();
    }

    res.json({ submission });

  } catch (error) {
    console.error('Get contact form submission error:', error);
    res.status(500).json({
      error: 'Failed to get contact form submission',
      message: 'Internal server error'
    });
  }
});

// Update contact form submission (admin only)
router.put('/:id', authenticateToken, requirePermission('profiles.approve'), logAdminActivity('contact_form_updated', 'contact', 'ContactForm'), async (req, res) => {
  try {
    const { status, priority, adminNotes, assignedTo, tags, responseMessage } = req.body;

    const submission = await ContactForm.findById(req.params.id);
    if (!submission) {
      return res.status(404).json({
        error: 'Contact form submission not found',
        message: 'Submission does not exist'
      });
    }

    // Update fields
    if (status) submission.status = status;
    if (priority) submission.priority = priority;
    if (adminNotes !== undefined) submission.adminNotes = adminNotes;
    if (assignedTo) submission.assignedTo = assignedTo;
    if (tags) submission.tags = tags;
    if (responseMessage) submission.responseMessage = responseMessage;

    // Set respondedAt if status is completed
    if (status === 'completed' && !submission.respondedAt) {
      submission.respondedAt = new Date();
    }

    await submission.save();

    res.json({
      message: 'Contact form submission updated successfully',
      submission
    });

  } catch (error) {
    console.error('Update contact form submission error:', error);
    res.status(500).json({
      error: 'Failed to update contact form submission',
      message: 'Internal server error'
    });
  }
});

// Delete contact form submission (admin only)
router.delete('/:id', authenticateToken, requirePermission('profiles.delete'), logAdminActivity('contact_form_deleted', 'contact', 'ContactForm'), async (req, res) => {
  try {
    const submission = await ContactForm.findById(req.params.id);
    if (!submission) {
      return res.status(404).json({
        error: 'Contact form submission not found',
        message: 'Submission does not exist'
      });
    }

    await ContactForm.findByIdAndDelete(req.params.id);

    res.json({
      message: 'Contact form submission deleted successfully'
    });

  } catch (error) {
    console.error('Delete contact form submission error:', error);
    res.status(500).json({
      error: 'Failed to delete contact form submission',
      message: 'Internal server error'
    });
  }
});

// Get contact form statistics (admin only)
router.get('/stats/overview', authenticateToken, requirePermission('profiles.view'), async (req, res) => {
  try {
    const stats = await ContactForm.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const totalSubmissions = await ContactForm.countDocuments();
    const unreadSubmissions = await ContactForm.countDocuments({ isRead: false });
    const todaySubmissions = await ContactForm.countDocuments({
      createdAt: { $gte: new Date().setHours(0, 0, 0, 0) }
    });
    const thisWeekSubmissions = await ContactForm.countDocuments({
      createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
    });

    // Convert stats array to object
    const statusStats = {};
    stats.forEach(stat => {
      statusStats[stat._id] = stat.count;
    });

    res.json({
      statusStats,
      totalSubmissions,
      unreadSubmissions,
      todaySubmissions,
      thisWeekSubmissions
    });

  } catch (error) {
    console.error('Get contact form stats error:', error);
    res.status(500).json({
      error: 'Failed to get contact form statistics',
      message: 'Internal server error'
    });
  }
});

module.exports = router;
