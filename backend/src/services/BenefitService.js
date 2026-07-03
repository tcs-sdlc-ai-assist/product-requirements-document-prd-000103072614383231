import mongoose from 'mongoose';
import Benefit from '../models/Benefit.js';
import * as AuditLogService from './AuditLogService.js';
import { NotFoundError } from '../errors/index.js';

/**
 * List benefit packages with optional filters and pagination.
 *
 * @param {object}  filters
 * @param {string} [filters.conditionCode]  Filter by condition code.
 * @param {string} [filters.search]         Regex search on packageId.
 * @param {number} [page=1]                 1-based page number.
 * @param {number} [pageSize=20]            Items per page (capped at 100).
 * @returns {Promise<{items: object[], total: number, page: number, pageSize: number}>}
 */
export async function list(filters = {}, page = 1, pageSize = 20) {
  const safePage = Math.max(1, Math.floor(Number(page) || 1));
  const safePageSize = Math.min(100, Math.max(1, Math.floor(Number(pageSize) || 20)));

  const query = {};

  if (filters.conditionCode) {
    query.conditionCode = filters.conditionCode;
  }

  if (filters.search) {
    const escaped = filters.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    query.packageId = { $regex: escaped, $options: 'i' };
  }

  const skip = (safePage - 1) * safePageSize;

  const [items, total] = await Promise.all([
    Benefit.find(query)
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
    Benefit.countDocuments(query),
  ]);

  return {
    items,
    total,
    page: safePage,
    pageSize: safePageSize,
  };
}

/**
 * Find a single benefit by MongoDB _id or packageId.
 *
 * @param {string} id  MongoDB _id or packageId.
 * @returns {Promise<object>}  The benefit document (JSON-transformed).
 * @throws {NotFoundError} If no matching benefit is found.
 */
export async function getById(id) {
  let benefit = null;

  if (mongoose.Types.ObjectId.isValid(id)) {
    benefit = await Benefit.findById(id);
  }

  if (!benefit) {
    benefit = await Benefit.findOne({ packageId: id });
  }

  if (!benefit) {
    throw new NotFoundError('Benefit not found');
  }

  return benefit.toJSON();
}

/**
 * Create a new benefit package.
 *
 * @param {object} data  Benefit fields (conditionCode, partA, partB, partD, copays, deductibles, additionalBenefits, coverageRules).
 * @param {object} [auditContext]  Optional audit context { userId, role, ipAddress }.
 * @returns {Promise<object>}  The created benefit document (JSON-transformed).
 */
export async function create(data, auditContext = {}) {
  const packageId = `BEN-${Date.now()}`;

  const benefit = await Benefit.create({
    ...data,
    packageId,
  });

  await AuditLogService.log({
    userId: auditContext.userId || 'system',
    role: auditContext.role || 'system',
    action: 'create',
    entity: 'Benefit',
    entityId: benefit._id.toString(),
    previousValue: null,
    newValue: benefit.toJSON(),
    ipAddress: auditContext.ipAddress || '',
  });

  return benefit.toJSON();
}

/**
 * Update an existing benefit package.
 *
 * @param {string} id    MongoDB _id or packageId.
 * @param {object} data  Partial benefit fields to update.
 * @param {object} [auditContext]  Optional audit context { userId, role, ipAddress }.
 * @returns {Promise<object>}  The updated benefit document (JSON-transformed).
 * @throws {NotFoundError} If no matching benefit is found.
 */
export async function update(id, data, auditContext = {}) {
  let benefit = null;

  if (mongoose.Types.ObjectId.isValid(id)) {
    benefit = await Benefit.findById(id);
  }

  if (!benefit) {
    benefit = await Benefit.findOne({ packageId: id });
  }

  if (!benefit) {
    throw new NotFoundError('Benefit not found');
  }

  const previousValue = benefit.toJSON();

  Object.assign(benefit, data);
  await benefit.save();

  await AuditLogService.log({
    userId: auditContext.userId || 'system',
    role: auditContext.role || 'system',
    action: 'update',
    entity: 'Benefit',
    entityId: benefit._id.toString(),
    previousValue,
    newValue: benefit.toJSON(),
    ipAddress: auditContext.ipAddress || '',
  });

  return benefit.toJSON();
}

/**
 * Look up coverage details for a given condition code and service type.
 *
 * @param {string} conditionCode  The CSNP condition code.
 * @param {string} serviceType    The service type to check coverage for.
 * @returns {Promise<object>}  Coverage details including copays, deductibles, and whether the service type is covered.
 * @throws {NotFoundError} If no benefit matches the condition code.
 */
export async function lookupCoverage(conditionCode, serviceType) {
  const benefit = await Benefit.findOne({ conditionCode });

  if (!benefit) {
    throw new NotFoundError(
      `No benefit found for condition code "${conditionCode}"`,
    );
  }

  const benefitJson = benefit.toJSON();

  // Determine if the service type is covered based on part flags and coverage rules
  let covered = false;
  const lowerServiceType = (serviceType || '').toLowerCase();

  if (lowerServiceType === 'hospital' || lowerServiceType === 'inpatient') {
    covered = benefitJson.partA === true;
  } else if (
    lowerServiceType === 'office' ||
    lowerServiceType === 'outpatient' ||
    lowerServiceType === 'specialist'
  ) {
    covered = benefitJson.partB === true;
  } else if (
    lowerServiceType === 'pharmacy' ||
    lowerServiceType === 'drug' ||
    lowerServiceType === 'prescription'
  ) {
    covered = benefitJson.partD === true;
  } else {
    // For other service types, check if any part covers it
    covered = benefitJson.partA || benefitJson.partB || benefitJson.partD;
  }

  // If coverageRules exist and have specific service type overrides, use them
  if (
    benefitJson.coverageRules &&
    typeof benefitJson.coverageRules === 'object' &&
    benefitJson.coverageRules[lowerServiceType] !== undefined
  ) {
    covered = Boolean(benefitJson.coverageRules[lowerServiceType]);
  }

  return {
    benefit: benefitJson,
    covered,
    copays: benefitJson.copays || {},
    deductibles: benefitJson.deductibles || {},
    serviceType,
  };
}
