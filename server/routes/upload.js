const express = require('express');
const { body } = require('express-validator');
const { protect, userOnly } = require('../middleware/auth');
const uploadController = require('../controllers/uploadController');

const router = express.Router();

// @desc    Get presigned URL for S3 upload
// @route   POST /api/upload/presigned-url
// @access  Private (User only)
router.post('/presigned-url', [
  body('fileName')
    .trim()
    .isLength({ min: 1, max: 255 })
    .withMessage('File name is required and must be less than 255 characters'),
  body('fileType')
    .isIn([
      'image/jpeg', 
      'image/jpg', 
      'image/png', 
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ])
    .withMessage('Invalid file type. Allowed: JPG, JPEG, PNG, PDF, DOC, DOCX, XLS, XLSX')
], uploadController.getPresignedUrl);

module.exports = router;