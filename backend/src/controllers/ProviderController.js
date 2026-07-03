import Joi from 'joi';
import * as ProviderService from '../services/ProviderService.js';
import { ValidationError } from '../errors/index.js';

/**
 * Valid provider network tiers per the API contract.
 */
const NETWORK_TIERS = ['in-network', 'out-of-network'];

/**
 * Joi schema for creating a provider.
 */
const createSchema = Joi.object({
  npi: Joi.string().required(),
  name: Joi.string().required(),
  specialty: Joi.string().required(),
  contractDetails: Joi.string().allow(null, '').optional(),
  networkTier: Joi.string()
    .valid(...NETWORK_TIERS)
    .required(),
  csnpAffiliations: Joi.array().items(Joi.string()).optional(),
});

/**
 * Joi schema for updating a provider (all fields optional).
 */
const updateSchema = Joi.object({
  npi: Joi.string().optional(),
  name: Joi.string().optional(),
  specialty: Joi.string().optional(),
  contractDetails: Joi.string().allow(null, '').optional(),
  networkTier: Joi.string()
    .valid(...NETWORK_TIERS)
    .optional(),
  csnpAffiliations: Joi.array().items(Joi.string()).optional(),
});

/**
 * Joi schema for creating a referral.
 */
const referralSchema = Joi.object({
  memberId: Joi.string().required(),
  fromProviderId: Joi.string().required(),
  toProviderId: Joi.string().required(),
  reason: Joi.string().required(),
});

/**
 * GET /api/v1/providers
 *
 * List providers with optional filters and pagination.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function list(req, res, next) {
  try {
    const { page, pageSize, specialty, networkTier, search } = req.query;

    const filters = {};
    if (specialty) {
      filters.specialty = specialty;
    }
    if (networkTier) {
      filters.networkTier = networkTier;
    }
    if (search) {
      filters.search = search;
    }

    const result = await ProviderService.list(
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
 * GET /api/v1/providers/:id
 *
 * Retrieve a single provider by MongoDB _id or providerId.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function getById(req, res, next) {
  try {
    const { id } = req.params;

    const result = await ProviderService.getById(id);

    return res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/providers
 *
 * Create a new provider.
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

    const result = await ProviderService.create(value, auditCtx);

    return res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/v1/providers/:id
 *
 * Update an existing provider.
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

    const result = await ProviderService.update(id, value, auditCtx);

    return res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/providers/referrals
 *
 * Create a new referral between providers.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function createReferral(req, res, next) {
  try {
    const { error, value } = referralSchema.validate(req.body, {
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

    const result = await ProviderService.createReferral(value, auditCtx);

    return res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/providers/referrals/:id
 *
 * Retrieve a single referral by MongoDB _id or referralId.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function getReferralById(req, res, next) {
  try {
    const { id } = req.params;

    const result = await ProviderService.getReferralById(id);

    return res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}
