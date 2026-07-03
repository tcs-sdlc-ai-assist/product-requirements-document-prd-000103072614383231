import Joi from 'joi';
import * as EnrollmentService from '../services/EnrollmentService.js';
import { ValidationError } from '../errors/index.js';

/**
 * Valid enrollment channels per the API contract.
 */
const ENROLLMENT_CHANNELS = ['portal', 'paper', 'broker', 'provider'];

/**
 * Joi schema for creating an enrollment.
 */
const createSchema = Joi.object({
  memberId: Joi.string().required(),
  channel: Joi.string()
    .valid(...ENROLLMENT_CHANNELS)
    .required(),
  effectiveDate: Joi.string().isoDate().optional(),
  retroDate: Joi.string().isoDate().optional(),
  documents: Joi.array().items(Joi.object()).optional(),
});

/**
 * POST /api/v1/enrollments
 *
 * Create a new enrollment in draft status.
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

    const result = await EnrollmentService.create(value);

    return res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/enrollments
 *
 * List enrollments with optional filters and pagination.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function list(req, res, next) {
  try {
    const { page, pageSize, status, search } = req.query;

    const filters = {};
    if (status) {
      filters.status = status;
    }
    if (search) {
      filters.search = search;
    }

    const result = await EnrollmentService.list(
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
 * GET /api/v1/enrollments/:id
 *
 * Retrieve a single enrollment by MongoDB _id or enrollmentId.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function getById(req, res, next) {
  try {
    const { id } = req.params;

    const result = await EnrollmentService.getById(id);

    return res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/v1/enrollments/:id
 *
 * Update an enrollment's fields.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function update(req, res, next) {
  try {
    const { id } = req.params;
    const data = req.body;

    const result = await EnrollmentService.update(id, data);

    return res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/enrollments/:id/submit
 *
 * Submit an enrollment through the full workflow pipeline.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function submit(req, res, next) {
  try {
    const { id } = req.params;

    const result = await EnrollmentService.submit(id);

    return res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}
