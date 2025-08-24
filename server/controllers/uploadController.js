const { validationResult } = require('express-validator');
const { generatePresignedUrl } = require('../utils/s3');

class UploadController {
  // Generate presigned URL for S3 upload
  async getPresignedUrl(req, res) {
    try {
      // Check for validation errors
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      // Require email verification
      if (!req.user?.isEmailVerified) {
        return res.status(400).json({
          success: false,
          message: 'Please verify your email before uploading documents'
        });
      }

      const { fileName, fileType,userId } = req.body;

      // Generate presigned URL
      const result = await generatePresignedUrl(fileName, fileType,userId);

      if (!result.success) {
        return res.status(400).json({
          success: false,
          message: result.error
        });
      }

      res.status(200).json({
        success: true,
        message: 'Presigned URL generated successfully',
        data: result.data
      });

    } catch (error) {
      console.error('Presigned URL generation error:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Failed to generate presigned URL'
      });
    }
  }
}

module.exports = new UploadController();