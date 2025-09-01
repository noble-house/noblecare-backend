const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const { uploadSingle, uploadMultiple, deleteFile, getFileUrl } = require('../utils/cloudinaryService');
const Profile = require('../models/Profile');

const router = express.Router();

// Upload single file
router.post('/single', authenticateToken, (req, res) => {
  uploadSingle(req, res, async (err) => {
    if (err) {
      return res.status(400).json({
        error: 'Upload failed',
        message: err.message
      });
    }

    if (!req.file) {
      return res.status(400).json({
        error: 'No file uploaded',
        message: 'Please select a file to upload'
      });
    }

    try {
      // Update profile with file information
      const profile = await Profile.findOne({ userId: req.user._id });
      if (profile) {
        // Store file info in profile
        if (!profile.documents) {
          profile.documents = [];
        }
        
        profile.documents.push({
          filename: req.file.originalname,
          cloudinaryId: req.file.filename,
          url: req.file.path,
          uploadedAt: new Date(),
          status: 'uploaded'
        });

        await profile.save();
      }

      res.json({
        message: 'File uploaded successfully',
        file: {
          filename: req.file.originalname,
          cloudinaryId: req.file.filename,
          url: req.file.path,
          size: req.file.size,
          mimetype: req.file.mimetype
        }
      });
    } catch (error) {
      console.error('Error saving file info:', error);
      res.status(500).json({
        error: 'Failed to save file information',
        message: 'Internal server error'
      });
    }
  });
});

// Upload multiple files
router.post('/multiple', authenticateToken, (req, res) => {
  uploadMultiple(req, res, async (err) => {
    if (err) {
      return res.status(400).json({
        error: 'Upload failed',
        message: err.message
      });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        error: 'No files uploaded',
        message: 'Please select files to upload'
      });
    }

    try {
      // Update profile with file information
      const profile = await Profile.findOne({ userId: req.user._id });
      if (profile) {
        if (!profile.documents) {
          profile.documents = [];
        }

        const uploadedFiles = req.files.map(file => ({
          filename: file.originalname,
          cloudinaryId: file.filename,
          url: file.path,
          uploadedAt: new Date(),
          status: 'uploaded'
        }));

        profile.documents.push(...uploadedFiles);
        await profile.save();
      }

      const files = req.files.map(file => ({
        filename: file.originalname,
        cloudinaryId: file.filename,
        url: file.path,
        size: file.size,
        mimetype: file.mimetype
      }));

      res.json({
        message: `${files.length} files uploaded successfully`,
        files
      });
    } catch (error) {
      console.error('Error saving files info:', error);
      res.status(500).json({
        error: 'Failed to save files information',
        message: 'Internal server error'
      });
    }
  });
});

// Delete file
router.delete('/:cloudinaryId', authenticateToken, async (req, res) => {
  try {
    const { cloudinaryId } = req.params;

    // Delete from Cloudinary
    const deleteResult = await deleteFile(cloudinaryId);

    // Remove from profile
    const profile = await Profile.findOne({ userId: req.user._id });
    if (profile && profile.documents) {
      profile.documents = profile.documents.filter(
        doc => doc.cloudinaryId !== cloudinaryId
      );
      await profile.save();
    }

    res.json({
      message: 'File deleted successfully',
      deleteResult
    });
  } catch (error) {
    console.error('Error deleting file:', error);
    res.status(500).json({
      error: 'Failed to delete file',
      message: 'Internal server error'
    });
  }
});

// Get user's uploaded files
router.get('/files', authenticateToken, async (req, res) => {
  try {
    const profile = await Profile.findOne({ userId: req.user._id });
    
    if (!profile || !profile.documents) {
      return res.json({ files: [] });
    }

    res.json({
      files: profile.documents
    });
  } catch (error) {
    console.error('Error getting files:', error);
    res.status(500).json({
      error: 'Failed to get files',
      message: 'Internal server error'
    });
  }
});

// Get file URL
router.get('/url/:cloudinaryId', (req, res) => {
  try {
    const { cloudinaryId } = req.params;
    const url = getFileUrl(cloudinaryId);
    
    res.json({
      url
    });
  } catch (error) {
    console.error('Error getting file URL:', error);
    res.status(500).json({
      error: 'Failed to get file URL',
      message: 'Internal server error'
    });
  }
});

module.exports = router;
