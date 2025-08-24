// services/DocumentService.js
const Document = require('../models/Document');
const Payment = require('../models/Payment');

class DocumentService {
  /**
   * Save a document record (data already uploaded elsewhere, URL provided)
   * @param {string|ObjectId} userId
   * @param {{
   *   fileName: string,
   *   originalName: string,
   *   fileType: 'jpg'|'jpeg'|'pdf'|'doc'|'docx'|'xls'|'xlsx',
   *   fileSize: number,
   *   fileUrl: string,
   *   documenttype: string
   * }} documentData
   * @param {{ ip?: string, userAgent?: string }} metadata
   */
  async uploadDocument(userId, documentData, metadata = {}) {
    // Generate UDIN
    const udin = await Document.generateUDIN();

    const document = await Document.create({
      userId,
      udin,
      fileName: documentData.fileName,
      originalName: documentData.originalName,
      fileType: documentData.fileType,
      fileSize: documentData.fileSize,
      fileUrl: documentData.fileUrl,          // only storing URL
      paymentId: documentData.paymentId,
      uploadDate: new Date(),
      status: 'pending',
      documenttype: documentData.documenttype, // required in your model
      metadata: {
        uploadIP: metadata.ip,
        userAgent: metadata.userAgent,
        checksum: undefined // optional: remove if not used
      }
    });

    return {
      udin: document.udin,
      fileName: document.originalName,
      fileSize: document.fileSize,
      fileType: document.fileType,
      documenttype: document.documenttype,
      uploadDate: document.uploadDate,
      status: document.status,
      fileUrl: document.fileUrl
    };
  }

  // Get user documents
  async getUserDocuments(userId, query) {
    const { page = 1, limit = 10, status } = query;
    const searchQuery = { userId, isActive: true };
    if (status) searchQuery.status = status;

    const documents = await Document.find(searchQuery)
      .populate('paymentId', 'status amount paymentDate')
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit));

    const total = await Document.countDocuments(searchQuery);

    return {
      documents: documents.map(doc => ({
        id: doc._id,
        udin: doc.udin,
        fileName: doc.originalName,
        fileType: doc.fileType,
        fileSize: doc.fileSize,
        documenttype: doc.documenttype,
        status: doc.status,
        uploadDate: doc.uploadDate,
        verificationDate: doc.verificationDate,
        fileUrl: doc.fileUrl,
        payment: doc.paymentId
      })),
      pagination: {
        current: Number(page),
        pages: Math.ceil(total / Number(limit)),
        total
      }
    };
  }

  // Get a single document by UDIN
  async getDocumentByUDIN(userId, udin) {
    const document = await Document.findOne({
      udin,
      userId,
      isActive: true
    }).populate('paymentId');

    if (!document) throw new Error('Document not found');

    return {
      id: document._id,
      udin: document.udin,
      fileName: document.originalName,
      fileType: document.fileType,
      fileSize: document.fileSize,
      documenttype: document.documenttype,
      status: document.status,
      uploadDate: document.uploadDate,
      verificationDate: document.verificationDate,
      rejectionReason: document.rejectionReason,
      fileUrl: document.fileUrl,
      payment: document.paymentId
    };
  }

  // Soft delete (only if not verified)
  async deleteDocument(userId, udin) {
    const document = await Document.findOne({ udin, userId, isActive: true });
    if (!document) throw new Error('Document not found');
    if (document.status === 'verified') {
      throw new Error('Verified documents cannot be deleted');
    }

    document.isActive = false;
    await document.save();
    return { message: 'Document deleted successfully' };
  }

  // Backoffice: list all documents with filtering & search
  async getAllDocuments(query) {
    const { page = 1, limit = 10, status, search } = query;

    const searchQuery = { isActive: true };
    if (status) searchQuery.status = status;
    if (search) {
      searchQuery.$or = [
        { udin: { $regex: search, $options: 'i' } },
        { originalName: { $regex: search, $options: 'i' } },
        { documenttype: { $regex: search, $options: 'i' } }
      ];
    }

    const documents = await Document.find(searchQuery)
      .populate('userId', 'name email userId')
      .populate('paymentId', 'status amount paymentDate')
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit));

    const total = await Document.countDocuments(searchQuery);

    return {
      documents: documents.map(doc => ({
        id: doc._id,
        udin: doc.udin,
        fileName: doc.originalName,
        fileType: doc.fileType,
        fileSize: doc.fileSize,
        documenttype: doc.documenttype,
        status: doc.status,
        uploadDate: doc.uploadDate,
        verificationDate: doc.verificationDate,
        rejectionReason: doc.rejectionReason,
        fileUrl: doc.fileUrl,
        user: doc.userId,
        payment: doc.paymentId
      })),
      pagination: {
        current: Number(page),
        pages: Math.ceil(total / Number(limit)),
        total
      }
    };
  }

  // Backoffice: update status
  async updateDocumentStatus(documentId, status, rejectionReason = null) {
    const updateData = { status };
    if (status === 'verified') {
      updateData.verificationDate = new Date();
      updateData.rejectionReason = undefined;
    } else if (status === 'rejected') {
      updateData.rejectionReason = rejectionReason || 'Rejected';
      updateData.verificationDate = undefined;
    } else {
      updateData.rejectionReason = undefined;
      updateData.verificationDate = undefined;
    }

    const document = await Document.findByIdAndUpdate(
      documentId,
      updateData,
      { new: true }
    ).populate('userId', 'name email');

    if (!document) throw new Error('Document not found');
    return document;
  }
}

module.exports = new DocumentService();
