const AWS = require('aws-sdk');
const crypto = require('crypto');

// Configure AWS S3
const s3 = new AWS.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION || 'us-east-1',
  signatureVersion: 'v4'
});

/**
 * Generate presigned URL for S3 upload
 * @param {string} fileName - Original file name
 * @param {string} fileType - File MIME type
 * @param {string} userId - User ID for folder organization
 * @returns {Promise<{success: boolean, data?: object, error?: string}>}
 */
exports.generatePresignedUrl = async (fileName, fileType, userId) => {
  try {
    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf', 
                         'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                         'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'];
    
    if (!allowedTypes.includes(fileType)) {
      return {
        success: false,
        error: 'File type not allowed'
      };
    }

    // Generate unique file name
    const timestamp = Date.now();
    const randomString = crypto.randomBytes(8).toString('hex');
    const fileExtension = fileName.split('.').pop();
    const uniqueFileName = `${timestamp}-${randomString}.${fileExtension}`;
    
    // S3 key with user folder organization
    const s3Key = `documents/${userId}/${uniqueFileName}`;
    
    const params = {
      Bucket: process.env.AWS_S3_BUCKET,
      Key: s3Key,
      ContentType: fileType,
      Expires: 300, // URL expires in 5 minutes
      Conditions: [
        ['content-length-range', 0, 52428800], // Max 50MB
        ['eq', '$Content-Type', fileType]
      ]
    };

    // Generate presigned POST URL (more secure than PUT)
    const presignedPost = s3.createPresignedPost({
      Bucket: process.env.AWS_S3_BUCKET,
      Fields: {
        key: s3Key,
        'Content-Type': fileType
      },
      Expires: 300,
      Conditions: [
        ['content-length-range', 0, 52428800],
        ['eq', '$Content-Type', fileType]
      ]
    });

    // Also generate a simple presigned PUT URL as alternative
    const presignedUrl = s3.getSignedUrl('putObject', {
      Bucket: process.env.AWS_S3_BUCKET,
      Key: s3Key,
      ContentType: fileType,
      Expires: 300
    });

    // Generate the final S3 URL where file will be accessible
    const fileUrl = `https://${process.env.AWS_S3_BUCKET}.s3.${process.env.AWS_REGION || 'us-east-1'}.amazonaws.com/${s3Key}`;

    return {
      success: true,
      data: {
        presignedUrl,
        presignedPost,
        fileUrl,
        fileName: uniqueFileName,
        s3Key,
        expiresIn: 300
      }
    };

  } catch (error) {
    console.error('S3 presigned URL generation error:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

/**
 * Delete file from S3
 * @param {string} s3Key - S3 object key
 * @returns {Promise<{success: boolean, error?: string}>}
 */
exports.deleteFile = async (s3Key) => {
  try {
    await s3.deleteObject({
      Bucket: process.env.AWS_S3_BUCKET,
      Key: s3Key
    }).promise();

    return { success: true };
  } catch (error) {
    console.error('S3 delete error:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

/**
 * Check if file exists in S3
 * @param {string} s3Key - S3 object key
 * @returns {Promise<{success: boolean, exists: boolean, error?: string}>}
 */
exports.fileExists = async (s3Key) => {
  try {
    await s3.headObject({
      Bucket: process.env.AWS_S3_BUCKET,
      Key: s3Key
    }).promise();

    return { success: true, exists: true };
  } catch (error) {
    if (error.code === 'NotFound') {
      return { success: true, exists: false };
    }
    
    console.error('S3 file check error:', error);
    return {
      success: false,
      exists: false,
      error: error.message
    };
  }
};