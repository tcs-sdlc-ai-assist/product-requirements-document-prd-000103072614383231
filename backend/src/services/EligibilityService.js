import Eligibility from '../models/Eligibility.js';
import CsnpRules from '../models/CsnpRules.js';
import * as AuditLogService from './AuditLogService.js';
import { ValidationError, NotFoundError } from '../errors/index.js';

/**
 * ICD-10 code format regex — must match the API contract.
 * @see API_CONTRACT.md §1 Global Conventions
 */
const ICD10_REGEX = /^[A-Z][0-9]{2}(\.[0-9A-Z]{1,4})?$/;

/**
 * Validate ICD-10 codes for a member, determine C-SNP category, and
 * create or update the eligibility record.
 *
 * @param {string} memberId  Member identifier.
 * @param {string[]} icd10Codes  Array of ICD-10 codes to validate.
 * @returns {Promise<object>} The upserted Eligibility record (JSON).
 */
export async function validate(memberId, icd10Codes) {
  if (!memberId) {
    throw new ValidationError('memberId is required');
  }
  if (!Array.isArray(icd10Codes) || icd10Codes.length === 0) {
    throw new ValidationError('icd10Codes must be a non-empty array');
  }

  // Validate each ICD-10 code format
  for (const code of icd10Codes) {
    if (!ICD10_REGEX.test(code)) {
      throw new ValidationError(`Invalid ICD-10 code format: ${code}`);
    }
  }

  // Fetch all C-SNP rules and find matches by icd10Pattern
  const rules = await CsnpRules.find().lean();
  const matchingRules = [];

  for (const rule of rules) {
    const pattern = new RegExp(rule.icd10Pattern);
    for (const code of icd10Codes) {
      if (pattern.test(code)) {
        matchingRules.push(rule);
        break; // one match per rule is enough
      }
    }
  }

  // Determine csnpCategory from the highest-priority matching rule
  let csnpCategory = 'other';
  if (matchingRules.length > 0) {
    matchingRules.sort((a, b) => (b.priority || 0) - (a.priority || 0));
    csnpCategory = matchingRules[0].csnpCategory;
  }

  const now = new Date();
  const reverificationDueDate = new Date(now);
  reverificationDueDate.setDate(reverificationDueDate.getDate() + 90);

  // Upsert eligibility record by memberId
  const previousRecord = await Eligibility.findOne({ memberId }).lean();

  const eligibility = await Eligibility.findOneAndUpdate(
    { memberId },
    {
      $set: {
        icd10Codes,
        csnpCategory,
        status: 'valid',
        effectiveDate: now,
        reverificationDueDate,
      },
    },
    { new: true, upsert: true, runValidators: true },
  );

  // Log audit
  await AuditLogService.log({
    userId: 'system',
    role: 'system',
    action: previousRecord ? 'update' : 'create',
    entity: 'Eligibility',
    entityId: eligibility._id.toString(),
    previousValue: previousRecord
      ? { status: previousRecord.status, csnpCategory: previousRecord.csnpCategory }
      : null,
    newValue: { status: 'valid', csnpCategory },
  });

  return eligibility.toJSON();
}

/**
 * Retrieve an eligibility record by memberId.
 *
 * @param {string} memberId  Member identifier.
 * @returns {Promise<object>} The Eligibility record (JSON).
 */
export async function getByMemberId(memberId) {
  const eligibility = await Eligibility.findOne({ memberId });

  if (!eligibility) {
    throw new NotFoundError(`Eligibility record not found for member: ${memberId}`);
  }

  return eligibility.toJSON();
}

/**
 * Batch re-verify eligibility for a list of members.
 * If a member's reverificationDueDate has passed, update status to
 * 'pending_reverification'.
 *
 * @param {string[]} memberIds  Array of member identifiers.
 * @returns {Promise<Array<{memberId: string, status: string}>>}
 */
export async function batchReverify(memberIds) {
  if (!Array.isArray(memberIds) || memberIds.length === 0) {
    throw new ValidationError('memberIds must be a non-empty array');
  }

  const now = new Date();
  const results = [];

  for (const memberId of memberIds) {
    const eligibility = await Eligibility.findOne({ memberId });

    if (!eligibility) {
      results.push({ memberId, status: 'not_found' });
      continue;
    }

    // Check if reverification is due
    if (
      eligibility.reverificationDueDate &&
      eligibility.reverificationDueDate <= now
    ) {
      const previousStatus = eligibility.status;
      eligibility.status = 'pending_reverification';
      await eligibility.save();

      await AuditLogService.log({
        userId: 'system',
        role: 'system',
        action: 'reverify',
        entity: 'Eligibility',
        entityId: eligibility._id.toString(),
        previousValue: { status: previousStatus },
        newValue: { status: 'pending_reverification' },
      });

      results.push({ memberId, status: 'pending_reverification' });
    } else {
      results.push({ memberId, status: eligibility.status });
    }
  }

  return results;
}
