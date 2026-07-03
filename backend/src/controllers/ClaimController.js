import Joi from 'joi';
import * as ClaimService from '../services/ClaimService.js';
import { ValidationError } from '../errors/index.js';

/**
 * Joi schema for submitting a new claim.
 */
const submitSchema = Joi.object({
  memberId: Joi.string().required(),
  enrollmentId: Joi.string().required(),
  serviceDate: Joi.string().required(),
  amount: Joi.number().positive().required(),
  serviceType: Joi.string().required(),
  diagnosisCodes: Joi.array().items(Joi.string()).min(1).required(),
  procedureCodes: Joi.array().items(Joi.string()).min(1).required(),
  priorAuthId: Joi.string().allow(null, '').optional(),
});

/**
 * POST /api/v1/claims
 *
 * Submit a new claim.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function submit(req, res, next) {
  try {
    const { error, value } = submitSchema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      throw new ValidationError(
        error.details.map((d) => d.message).join('; '),
      );
    }

    const auditCtx = {
      userId: req.user.userId,
      role: req.user.role,
      ipAddress: req.ip,
    };

    const result = await ClaimService.submit(value, auditCtx);

    return res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/claims
 *
 * List claims with optional filters and pagination.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function list(req, res, next) {
  try {
    const { page, pageSize, status, search, memberId } = req.query;

    const filters = {};
    if (status) {
      filters.status = status;
    }
    if (memberId) {
      filters.memberId = memberId;
    }
    if (search) {
      filters.search = search;
    }

    const result = await ClaimService.list(
      filters,
      page ? Number(page) : undefined,
      pageSize ? Number(pageSize) : undefined,
    );

    return res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/claims/:id
 *
 * Retrieve a single claim by MongoDB _id or claimId.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function getById(req, res, next) {
  try {
    const { id } = req.params;

    const result = await ClaimService.getById(id);

    return res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/claims/:id/adjudicate
 *
 * Adjudicate a claim — run server-side rules to approve or deny.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function adjudicate(req, res, next) {
  try {
    const { id } = req.params;

    const auditCtx = {
      userId: req.user.userId,
      role: req.user.role,
      ipAddress: req.ip,
    };

    const result = await ClaimService.adjudicate(id, auditCtx);

    return res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/claims/prior-auth
 *
 * Check prior authorization for a member and service type.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function getPriorAuth(req, res, next) {
  try {
    const { memberId, serviceType } = req.query;

    if (!memberId || !serviceType) {
      throw new ValidationError(
        'Both memberId and serviceType query parameters are required',
      );
    }

    const result = await ClaimService.getPriorAuth(memberId, serviceType);

    return res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}
