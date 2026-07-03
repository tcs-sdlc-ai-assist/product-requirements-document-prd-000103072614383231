import mongoose from 'mongoose';
import Enrollment from '../models/Enrollment.js';
import * as AuditLogService from './AuditLogService.js';
import * as VccAdapter from '../adapters/VccAdapter.js';
import * as IcoeAdapter from '../adapters/IcoeAdapter.js';
import * as IkaAdapter from '../adapters/IkaAdapter.js';
import {
  ValidationError,
  NotFoundError,
  BusinessRuleError,
} from '../errors/index.js';

/**
 * Create a new enrollment in 'draft' status.
 *
 * @param {object} data  Enrollment payload (memberId, channel, effectiveDate, etc.).
 * @returns {Promise<object>} The created Enrollment record (JSON).
 */
export async function create(data) {
  if (!data.memberId) {
    throw new ValidationError('memberId is required');
  }
  if (!data.channel) {
    throw new ValidationError('channel is required');
  }

  const enrollmentId = 'ENR-' + Date.now();

  const enrollment = await Enrollment.create({
    enrollmentId,
    memberId: data.memberId,
    channel: data.channel,
    status: 'draft',
    effectiveDate: data.effectiveDate ? new Date(data.effectiveDate) : undefined,
    retroDate: data.retroDate ? new Date(data.retroDate) : undefined,
    documents: data.documents || [],
    vccStatus: 'pending',
    trrStatus: 'pending',
    history: [
      {
        status: 'draft',
        changedAt: new Date(),
        changedBy: data.userId || null,
      },
    ],
  });

  await AuditLogService.log({
    userId: data.userId || 'system',
    role: data.role || 'system',
    action: 'create',
    entity: 'Enrollment',
    entityId: enrollment._id.toString(),
    newValue: { enrollmentId, status: 'draft', memberId: data.memberId },
  });

  return enrollment.toJSON();
}

/**
 * List enrollments with optional filters and pagination.
 *
 * @param {object} filters  Optional filters: { status, search, channel }.
 * @param {number} [page=1]  1-based page number.
 * @param {number} [pageSize=20]  Items per page (capped at 100).
 * @returns {Promise<{items: object[], total: number, page: number, pageSize: number}>}
 */
export async function list(filters = {}, page = 1, pageSize = 20) {
  const safePage = Math.max(1, Math.floor(Number(page) || 1));
  const safePageSize = Math.min(100, Math.max(1, Math.floor(Number(pageSize) || 20)));

  const query = {};

  if (filters.status) {
    query.status = filters.status;
  }

  if (filters.channel) {
    query.channel = filters.channel;
  }

  if (filters.search) {
    const escaped = filters.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    query.$or = [
      { memberId: { $regex: escaped, $options: 'i' } },
      { enrollmentId: { $regex: escaped, $options: 'i' } },
    ];
  }

  const skip = (safePage - 1) * safePageSize;

  const [items, total] = await Promise.all([
    Enrollment.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safePageSize)
      .lean()
      .then((docs) =>
        docs.map((doc) => {
          const obj = { ...doc };
          obj.id = obj._id.toString();
          delete obj._id;
          delete obj.__v;
          return obj;
        }),
      ),
    Enrollment.countDocuments(query),
  ]);

  return {
    items,
    total,
    page: safePage,
    pageSize: safePageSize,
  };
}

/**
 * Retrieve a single enrollment by MongoDB _id or enrollmentId.
 *
 * @param {string} id  MongoDB ObjectId hex string or enrollmentId.
 * @returns {Promise<object>} The Enrollment record (JSON).
 */
export async function getById(id) {
  let enrollment;

  if (mongoose.Types.ObjectId.isValid(id)) {
    enrollment = await Enrollment.findById(id);
  }

  if (!enrollment) {
    enrollment = await Enrollment.findOne({ enrollmentId: id });
  }

  if (!enrollment) {
    throw new NotFoundError(`Enrollment not found: ${id}`);
  }

  return enrollment.toJSON();
}

/**
 * Update an enrollment's fields and push a history entry.
 *
 * @param {string} id  MongoDB ObjectId hex string or enrollmentId.
 * @param {object} data  Fields to update (channel, effectiveDate, retroDate, documents, etc.).
 * @returns {Promise<object>} The updated Enrollment record (JSON).
 */
export async function update(id, data) {
  let enrollment;

  if (mongoose.Types.ObjectId.isValid(id)) {
    enrollment = await Enrollment.findById(id);
  }

  if (!enrollment) {
    enrollment = await Enrollment.findOne({ enrollmentId: id });
  }

  if (!enrollment) {
    throw new NotFoundError(`Enrollment not found: ${id}`);
  }

  const previousValue = {
    status: enrollment.status,
    channel: enrollment.channel,
  };

  // Apply allowed field updates
  if (data.channel !== undefined) {
    enrollment.channel = data.channel;
  }
  if (data.effectiveDate !== undefined) {
    enrollment.effectiveDate = new Date(data.effectiveDate);
  }
  if (data.retroDate !== undefined) {
    enrollment.retroDate = new Date(data.retroDate);
  }
  if (data.documents !== undefined) {
    enrollment.documents = data.documents;
  }
  if (data.status !== undefined) {
    enrollment.status = data.status;
  }

  // Push history entry
  enrollment.history.push({
    status: enrollment.status,
    changedAt: new Date(),
    changedBy: data.userId || null,
  });

  await enrollment.save();

  await AuditLogService.log({
    userId: data.userId || 'system',
    role: data.role || 'system',
    action: 'update',
    entity: 'Enrollment',
    entityId: enrollment._id.toString(),
    previousValue,
    newValue: { status: enrollment.status, channel: enrollment.channel },
  });

  return enrollment.toJSON();
}

/**
 * Submit an enrollment through the full workflow pipeline:
 *   draft → vcc_validated → enriched → cms_submitted
 *
 * Calls VccAdapter.validateDocuments, IcoeAdapter.enrichData, and
 * IkaAdapter.submitEnrollment in sequence, pushing history entries
 * for each transition.
 *
 * @param {string} id  MongoDB ObjectId hex string or enrollmentId.
 * @returns {Promise<object>} The updated Enrollment record (JSON).
 */
export async function submit(id) {
  let enrollment;

  if (mongoose.Types.ObjectId.isValid(id)) {
    enrollment = await Enrollment.findById(id);
  }

  if (!enrollment) {
    enrollment = await Enrollment.findOne({ enrollmentId: id });
  }

  if (!enrollment) {
    throw new NotFoundError(`Enrollment not found: ${id}`);
  }

  // Validate current status is 'draft'
  if (enrollment.status !== 'draft') {
    throw new BusinessRuleError(
      `Enrollment must be in 'draft' status to submit. Current status: ${enrollment.status}`,
    );
  }

  const entityId = enrollment._id.toString();

  // Step 1: VCC document validation
  const vccResult = await VccAdapter.validateDocuments(enrollment.toObject());

  enrollment.status = 'vcc_validated';
  enrollment.vccStatus = vccResult.valid ? 'validated' : 'failed';
  enrollment.history.push({
    status: 'vcc_validated',
    changedAt: new Date(),
    changedBy: null,
  });
  await enrollment.save();

  // Step 2: ICOE data enrichment
  const icoeResult = await IcoeAdapter.enrichData(enrollment.memberId);

  enrollment.status = 'enriched';
  enrollment.icoeData = icoeResult;
  enrollment.history.push({
    status: 'enriched',
    changedAt: new Date(),
    changedBy: null,
  });
  await enrollment.save();

  // Step 3: IKA CMS submission
  const ikaResult = await IkaAdapter.submitEnrollment(enrollment.toObject());

  enrollment.status = 'cms_submitted';
  enrollment.cmsSubmissionDate = new Date();
  enrollment.history.push({
    status: 'cms_submitted',
    changedAt: new Date(),
    changedBy: null,
  });
  await enrollment.save();

  // Log audit for the full submission workflow
  await AuditLogService.log({
    userId: 'system',
    role: 'system',
    action: 'submit',
    entity: 'Enrollment',
    entityId,
    previousValue: { status: 'draft' },
    newValue: {
      status: 'cms_submitted',
      vccStatus: enrollment.vccStatus,
      ikaSubmissionId: ikaResult.submissionId,
    },
  });

  return enrollment.toJSON();
}
