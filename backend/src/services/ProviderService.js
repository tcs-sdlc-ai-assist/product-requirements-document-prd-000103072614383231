import mongoose from 'mongoose';
import Provider from '../models/Provider.js';
import Referral from '../models/Referral.js';
import * as AuditLogService from './AuditLogService.js';
import { NotFoundError } from '../errors/index.js';

/**
 * List providers with optional filters and pagination.
 *
 * @param {object}  filters
 * @param {string} [filters.specialty]    Filter by specialty.
 * @param {string} [filters.networkTier]  Filter by network tier.
 * @param {string} [filters.search]       Regex search on name or NPI.
 * @param {number} [page=1]               1-based page number.
 * @param {number} [pageSize=20]          Items per page (capped at 100).
 * @returns {Promise<{items: object[], total: number, page: number, pageSize: number}>}
 */
export async function list(filters = {}, page = 1, pageSize = 20) {
  const safePage = Math.max(1, Math.floor(Number(page) || 1));
  const safePageSize = Math.min(100, Math.max(1, Math.floor(Number(pageSize) || 20)));

  const query = {};

  if (filters.specialty) {
    query.specialty = filters.specialty;
  }

  if (filters.networkTier) {
    query.networkTier = filters.networkTier;
  }

  if (filters.search) {
    const escaped = filters.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = { $regex: escaped, $options: 'i' };
    query.$or = [{ name: regex }, { npi: regex }];
  }

  const skip = (safePage - 1) * safePageSize;

  const [items, total] = await Promise.all([
    Provider.find(query)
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
    Provider.countDocuments(query),
  ]);

  return {
    items,
    total,
    page: safePage,
    pageSize: safePageSize,
  };
}

/**
 * Find a single provider by MongoDB _id or providerId.
 *
 * @param {string} id  MongoDB _id or providerId.
 * @returns {Promise<object>}  The provider document (JSON-transformed).
 * @throws {NotFoundError} If no matching provider is found.
 */
export async function getById(id) {
  let provider = null;

  if (mongoose.Types.ObjectId.isValid(id)) {
    provider = await Provider.findById(id);
  }

  if (!provider) {
    provider = await Provider.findOne({ providerId: id });
  }

  if (!provider) {
    throw new NotFoundError('Provider not found');
  }

  return provider.toJSON();
}

/**
 * Create a new provider.
 *
 * @param {object} data  Provider fields (npi, name, specialty, contractDetails, networkTier, csnpAffiliations).
 * @param {object} [auditContext]  Optional audit context { userId, role, ipAddress }.
 * @returns {Promise<object>}  The created provider document (JSON-transformed).
 */
export async function create(data, auditContext = {}) {
  const providerId = `PRV-${Date.now()}`;

  const provider = await Provider.create({
    ...data,
    providerId,
  });

  await AuditLogService.log({
    userId: auditContext.userId || 'system',
    role: auditContext.role || 'system',
    action: 'create',
    entity: 'Provider',
    entityId: provider._id.toString(),
    previousValue: null,
    newValue: provider.toJSON(),
    ipAddress: auditContext.ipAddress || '',
  });

  return provider.toJSON();
}

/**
 * Update an existing provider.
 *
 * @param {string} id    MongoDB _id or providerId.
 * @param {object} data  Partial provider fields to update.
 * @param {object} [auditContext]  Optional audit context { userId, role, ipAddress }.
 * @returns {Promise<object>}  The updated provider document (JSON-transformed).
 * @throws {NotFoundError} If no matching provider is found.
 */
export async function update(id, data, auditContext = {}) {
  let provider = null;

  if (mongoose.Types.ObjectId.isValid(id)) {
    provider = await Provider.findById(id);
  }

  if (!provider) {
    provider = await Provider.findOne({ providerId: id });
  }

  if (!provider) {
    throw new NotFoundError('Provider not found');
  }

  const previousValue = provider.toJSON();

  Object.assign(provider, data);
  await provider.save();

  await AuditLogService.log({
    userId: auditContext.userId || 'system',
    role: auditContext.role || 'system',
    action: 'update',
    entity: 'Provider',
    entityId: provider._id.toString(),
    previousValue,
    newValue: provider.toJSON(),
    ipAddress: auditContext.ipAddress || '',
  });

  return provider.toJSON();
}

/**
 * Create a new referral.
 *
 * @param {object} data  Referral fields (memberId, fromProviderId, toProviderId, reason).
 * @param {object} [auditContext]  Optional audit context { userId, role, ipAddress }.
 * @returns {Promise<object>}  The created referral document (JSON-transformed).
 */
export async function createReferral(data, auditContext = {}) {
  const referralId = `REF-${Date.now()}`;

  const referral = await Referral.create({
    ...data,
    referralId,
    status: 'pending',
  });

  await AuditLogService.log({
    userId: auditContext.userId || 'system',
    role: auditContext.role || 'system',
    action: 'create',
    entity: 'Referral',
    entityId: referral._id.toString(),
    previousValue: null,
    newValue: referral.toJSON(),
    ipAddress: auditContext.ipAddress || '',
  });

  return referral.toJSON();
}

/**
 * Find a single referral by MongoDB _id or referralId.
 *
 * @param {string} id  MongoDB _id or referralId.
 * @returns {Promise<object>}  The referral document (JSON-transformed).
 * @throws {NotFoundError} If no matching referral is found.
 */
export async function getReferralById(id) {
  let referral = null;

  if (mongoose.Types.ObjectId.isValid(id)) {
    referral = await Referral.findById(id);
  }

  if (!referral) {
    referral = await Referral.findOne({ referralId: id });
  }

  if (!referral) {
    throw new NotFoundError('Referral not found');
  }

  return referral.toJSON();
}
