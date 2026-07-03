import Joi from 'joi';
import * as BenefitService from '../services/BenefitService.js';
import { ValidationError } from '../errors/index.js';

/**
 * Joi schema for creating a benefit package.
 */
const createSchema = Joi.object({
  conditionCode: Joi.string().required(),
  partA: Joi.boolean().required(),
  partB: Joi.boolean().required(),
  partD: Joi.boolean().required(),
  copays: Joi.object({
    officeVisit: Joi.number().min(0).required(),
    specialist: Joi.number().min(0).required(),
  }).required(),
  deductibles: Joi.object({
    medical: Joi.number().min(0).required(),
    drug: Joi.number().min(0).required(),
  }).required(),
  additionalBenefits: Joi.array().items(Joi.string()).optional(),
});

/**
 * Joi schema for updating a benefit package (all fields optional).
 */
const updateSchema = Joi.object({
  conditionCode: Joi.string().optional(),
  partA: Joi.boolean().optional(),
  partB: Joi.boolean().optional(),
  partD: Joi.boolean().optional(),
  copays: Joi.object({
    officeVisit: Joi.number().min(0).required(),
    specialist: Joi.number().min(0).required(),
  }).optional(),
  deductibles: Joi.object({
    medical: Joi.number().min(0).required(),
    drug: Joi.number().min(0).required(),
  }).optional(),
  additionalBenefits: Joi.array().items(Joi.string()).optional(),
});

/**
 * GET /api/v1/benefits
 *
 * List benefit packages with optional filters and pagination.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function list(req, res, next) {
  try {
    const { page, pageSize, conditionCode, search } = req.query;

    const filters = {};
    if (conditionCode) {
      filters.conditionCode = conditionCode;
    }
    if (search) {
      filters.search = search;
    }

    const result = await BenefitService.list(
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
 * GET /api/v1/benefits/:id
 *
 * Retrieve a single benefit by MongoDB _id or packageId.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function getById(req, res, next) {
  try {
    const { id } = req.params;

    const result = await BenefitService.getById(id);

    return res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/benefits
 *
 * Create a new benefit package.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function create(req, res, next) {
  try {
    const { error, value } = createSchema.validate(req.body, {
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

    const result = await BenefitService.create(value, auditCtx);

    return res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/v1/benefits/:id
 *
 * Update an existing benefit package.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function update(req, res, next) {
  try {
    const { id } = req.params;

    const { error, value } = updateSchema.validate(req.body, {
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

    const result = await BenefitService.update(id, value, auditCtx);

    return res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/benefits/lookup
 *
 * Look up coverage details for a given condition code and service type.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function lookupCoverage(req, res, next) {
  try {
    const { conditionCode, serviceType } = req.query;

    if (!conditionCode || !serviceType) {
      throw new ValidationError(
        'Both conditionCode and serviceType query parameters are required',
      );
    }

    const result = await BenefitService.lookupCoverage(
      conditionCode,
      serviceType,
    );

    return res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}
