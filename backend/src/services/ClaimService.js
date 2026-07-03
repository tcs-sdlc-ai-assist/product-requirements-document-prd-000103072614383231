import mongoose from 'mongoose';
import Claim from '../models/Claim.js';
import * as EligibilityService from './EligibilityService.js';
import * as BenefitService from './BenefitService.js';
import * as AuditLogService from './AuditLogService.js';
import * as NascoAdapter from '../adapters/NascoAdapter.js';
import * as FhirAdapter from '../adapters/FhirAdapter.js';
import { NotFoundError, BusinessRuleError } from '../errors/index.js';

/**
 * Submit a new claim.
 *
 * Validates that the member has an active eligibility record before creating
 * the claim. Logs an audit entry on success.
 *
 * @param {object} data  Claim fields (memberId, enrollmentId, serviceDate, amount, serviceType, diagnosisCodes, procedureCodes, priorAuthId).
 * @param {object} [auditCtx]  Audit context { userId, role, ipAddress }.
 * @returns {Promise<object>}  The created claim (JSON-transformed).
 */
export async function submit(data, auditCtx = {}) {
  // Validate that the member has an eligibility record
  try {
    await EligibilityService.getByMemberId(data.memberId);
  } catch (err) {
    if (err.name === 'NotFoundError') {
      throw new BusinessRuleError(
        `Member ${data.memberId} does not have a valid eligibility record`,
      );
    }
    throw err;
  }

  const claimId = `CLM-${Date.now()}`;

  const claim = await Claim.create({
    ...data,
    claimId,
    status: 'submitted',
    adjudicationResult: null,
  });

  await AuditLogService.log({
    userId: auditCtx.userId || 'system',
    role: auditCtx.role || 'system',
    action: 'create',
    entity: 'Claim',
    entityId: claim._id.toString(),
    previousValue: null,
    newValue: claim.toJSON(),
    ipAddress: auditCtx.ipAddress || '',
  });

  return claim.toJSON();
}

/**
 * List claims with optional filters and pagination.
 *
 * @param {object}  filters
 * @param {string} [filters.status]    Filter by claim status.
 * @param {string} [filters.memberId]  Filter by memberId.
 * @param {string} [filters.search]    Regex search on claimId or memberId.
 * @param {number} [page=1]            1-based page number.
 * @param {number} [pageSize=20]       Items per page (capped at 100).
 * @returns {Promise<{items: object[], total: number, page: number, pageSize: number}>}
 */
export async function list(filters = {}, page = 1, pageSize = 20) {
  const safePage = Math.max(1, Math.floor(Number(page) || 1));
  const safePageSize = Math.min(100, Math.max(1, Math.floor(Number(pageSize) || 20)));

  const query = {};

  if (filters.status) {
    query.status = filters.status;
  }

  if (filters.memberId) {
    query.memberId = filters.memberId;
  }

  if (filters.search) {
    const escaped = filters.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    query.$or = [
      { claimId: { $regex: escaped, $options: 'i' } },
      { memberId: { $regex: escaped, $options: 'i' } },
    ];
  }

  const skip = (safePage - 1) * safePageSize;

  const [items, total] = await Promise.all([
    Claim.find(query)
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
    Claim.countDocuments(query),
  ]);

  return {
    items,
    total,
    page: safePage,
    pageSize: safePageSize,
  };
}

/**
 * Find a single claim by MongoDB _id or claimId.
 *
 * @param {string} id  MongoDB _id or claimId.
 * @returns {Promise<object>}  The claim document (JSON-transformed).
 * @throws {NotFoundError} If no matching claim is found.
 */
export async function getById(id) {
  let claim = null;

  if (mongoose.Types.ObjectId.isValid(id)) {
    claim = await Claim.findById(id);
  }

  if (!claim) {
    claim = await Claim.findOne({ claimId: id });
  }

  if (!claim) {
    throw new NotFoundError('Claim not found');
  }

  return claim.toJSON();
}

/**
 * Adjudicate a claim — look up benefit coverage, determine approval or denial,
 * submit to NASCO, and persist the result.
 *
 * @param {string} id          MongoDB _id or claimId.
 * @param {object} [auditCtx]  Audit context { userId, role, ipAddress }.
 * @returns {Promise<object>}  The updated claim (JSON-transformed).
 * @throws {NotFoundError}      If the claim does not exist.
 * @throws {BusinessRuleError}  If the claim is not in 'submitted' status.
 */
export async function adjudicate(id, auditCtx = {}) {
  // Find the claim document (not lean — we need to save it)
  let claim = null;

  if (mongoose.Types.ObjectId.isValid(id)) {
    claim = await Claim.findById(id);
  }

  if (!claim) {
    claim = await Claim.findOne({ claimId: id });
  }

  if (!claim) {
    throw new NotFoundError('Claim not found');
  }

  if (claim.status !== 'submitted') {
    throw new BusinessRuleError(
      `Claim cannot be adjudicated — current status is "${claim.status}"`,
    );
  }

  const previousValue = claim.toJSON();

  // Look up benefit coverage using the first diagnosis code and the service type
  const diagnosisCode =
    claim.diagnosisCodes && claim.diagnosisCodes.length > 0
      ? claim.diagnosisCodes[0]
      : null;

  let adjudicationResult;

  try {
    const coverage = await BenefitService.lookupCoverage(
      diagnosisCode,
      claim.serviceType,
    );

    if (coverage.covered) {
      claim.status = 'adjudicated';
      adjudicationResult = {
        covered: true,
        copay: coverage.copays.specialist || coverage.copays.officeVisit || 0,
        deductible: coverage.deductibles.medical || 0,
        approvedAmount: claim.amount,
        denialReason: null,
      };
    } else {
      claim.status = 'denied';
      adjudicationResult = {
        covered: false,
        copay: 0,
        deductible: 0,
        approvedAmount: 0,
        denialReason: 'No matching benefit coverage for service type',
      };
    }
  } catch (err) {
    if (err.name === 'NotFoundError') {
      // No benefit found for the diagnosis code — deny
      claim.status = 'denied';
      adjudicationResult = {
        covered: false,
        copay: 0,
        deductible: 0,
        approvedAmount: 0,
        denialReason: 'No matching benefit',
      };
    } else {
      throw err;
    }
  }

  claim.adjudicationResult = adjudicationResult;
  await claim.save();

  // Submit to NASCO (best-effort — adapter errors are not fatal to adjudication)
  try {
    await NascoAdapter.submitClaim(claim.toJSON());
  } catch (err) {
    console.error('[ClaimService] NASCO submission failed:', err.message);
  }

  await AuditLogService.log({
    userId: auditCtx.userId || 'system',
    role: auditCtx.role || 'system',
    action: 'adjudicate',
    entity: 'Claim',
    entityId: claim._id.toString(),
    previousValue,
    newValue: claim.toJSON(),
    ipAddress: auditCtx.ipAddress || '',
  });

  return claim.toJSON();
}

/**
 * Check prior authorization for a member and service type via the FHIR adapter.
 *
 * @param {string} memberId     Member identifier.
 * @param {string} serviceType  Service type requiring authorization.
 * @returns {Promise<{authorized: boolean, details: object|null}>}
 */
export async function getPriorAuth(memberId, serviceType) {
  const result = await FhirAdapter.checkPriorAuth(memberId, serviceType);

  return {
    authorized: result.authorized,
    details: result.authorized
      ? {
          priorAuthId: result.authorizationId,
          serviceType: result.serviceType,
          validUntil: result.validUntil,
        }
      : null,
  };
}
