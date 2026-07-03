import Joi from 'joi';
import * as EligibilityService from '../services/EligibilityService.js';
import { ValidationError } from '../errors/index.js';

/**
 * Joi schema for the eligibility validation request body.
 */
const validateSchema = Joi.object({
  memberId: Joi.string().required(),
  icd10Codes: Joi.array().items(Joi.string()).min(1).required(),
});

/**
 * Joi schema for the batch reverify request body.
 */
const reverifySchema = Joi.object({
  memberIds: Joi.array().items(Joi.string()).min(1).required(),
});

/**
 * POST /api/v1/eligibility/validate
 *
 * Validate ICD-10 codes for a member and determine C-SNP eligibility.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function validate(req, res, next) {
  try {
    const { error, value } = validateSchema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      throw new ValidationError(
        error.details.map((d) => d.message).join('; '),
      );
    }

    const result = await EligibilityService.validate(
      value.memberId,
      value.icd10Codes,
    );

    return res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/eligibility/:memberId
 *
 * Retrieve the eligibility record for a specific member.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function getByMemberId(req, res, next) {
  try {
    const { memberId } = req.params;

    const result = await EligibilityService.getByMemberId(memberId);

    return res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/eligibility/reverify
 *
 * Batch re-verify eligibility for a list of members.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function reverify(req, res, next) {
  try {
    const { error, value } = reverifySchema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      throw new ValidationError(
        error.details.map((d) => d.message).join('; '),
      );
    }

    const results = await EligibilityService.batchReverify(value.memberIds);

    return res.status(200).json({ results });
  } catch (err) {
    next(err);
  }
}
