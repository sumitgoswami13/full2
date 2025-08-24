// controllers/DocumentController.js
const { validationResult } = require('express-validator');
const documentService = require('../services/documentService'); // note the case

class DocumentController {
  // Upload / create document record (URL already exists)
  async uploadDocument(req, res) {
    try {
      // express-validator errors (if you attached any in the route)
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      // Extract expected fields from body
      const {
        fileName,
        originalName,
        fileType,
        fileSize,
        fileUrl,
        documenttype,
        paymentId,
        userId  
      } = req.body || {};

      // Minimal inline validation in case no express-validator is used
      if (!fileName || !originalName || !fileType || !fileSize || !fileUrl || !documenttype) {
        return res.status(400).json({
          success: false,
          message: 'Missing required fields: fileName, originalName, fileType, fileSize, fileUrl, documenttype'
        });
      }

      const allowedTypes = ['jpg', 'jpeg', 'pdf', 'doc', 'docx', 'xls', 'xlsx'];
      if (!allowedTypes.includes(String(fileType).toLowerCase())) {
        return res.status(400).json({
          success: false,
          message: `fileType must be one of: ${allowedTypes.join(', ')}`
        });
      }

      // Build metadata
      const metadata = {
        ip: req.ip,
        userAgent: req.get('User-Agent')
      };

      // Create via service
      const documentData = await documentService.uploadDocument(
        userId,
        {
          fileName,
          originalName,
          fileType: String(fileType).toLowerCase(),
          fileSize: Number(fileSize),
          fileUrl,
          documenttype,
          paymentId
        },
        metadata
      );

      return res.status(201).json({
        success: true,
        message: 'Document saved successfully',
        data: documentData
      });
    } catch (error) {
      console.error('Document create error:', error);
      return res.status(500).json({
        success: false,
        message: error.message || 'Document create failed'
      });
    }
  }

  // Get user documents
  async getUserDocuments(req, res) {
    try {
      const documentsData = await documentService.getUserDocuments(req.user.id, req.query);
      return res.status(200).json({ success: true, data: documentsData });
    } catch (error) {
      console.error('Get documents error:', error);
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch documents'
      });
    }
  }

  // Get document by UDIN
  async getDocumentByUDIN(req, res) {
    try {
      const documentData = await documentService.getDocumentByUDIN(req.user.id, req.params.udin);
      return res.status(200).json({ success: true, data: documentData });
    } catch (error) {
      console.error('Get document error:', error);
      return res.status(404).json({
        success: false,
        message: error.message || 'Document not found'
      });
    }
  }

  // Delete (soft) document
  async deleteDocument(req, res) {
    try {
      const result = await documentService.deleteDocument(req.user.id, req.params.udin);
      return res.status(200).json({ success: true, ...result });
    } catch (error) {
      console.error('Delete document error:', error);
      return res.status(400).json({
        success: false,
        message: error.message || 'Failed to delete document'
      });
    }
  }
}

module.exports = new DocumentController();
