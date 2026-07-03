import Joi from 'joi';
import * as CareManagementService from '../services/CareManagementService.js';
import { ValidationError } from '../errors/index.js';

/**
 * Joi schema for the trigger-care request body.
 */
const triggerCareSchema = Joi.object({
  memberId: Joi.string().required(),
  program: Joi.string().required(),
});

/**
 * Joi schema for the submit-HRA request body.
 */
const submitHRASchema = Joi.object({
  memberId: Joi.string().required(),
  hraData: Joi.object().required(),
});

/**
 * GET /api/v1/care
 *
 * List care plans with optional filters and pagination.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function listCarePlans(req, res, next) {
  try {
    const { page, pageSize, status, memberId } = req.query;

    const filters = {};
    if (status) {
      filters.status = status;
    }
    if (memberId) {
      filters.memberId = memberId;
    }

    const result = await CareManagementService.listCarePlans(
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
 * GET /api/v1/care/:memberId
 *
 * Retrieve care plans for a specific member.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function getByMemberId(req, res, next) {
  try {
    const { memberId } = req.params;

    const result = await CareManagementService.getByMemberId(memberId);

    return res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/care/trigger
 *
 * Trigger a new care workflow for a member.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function triggerCare(req, res, next) {
  try {
    const { error, value } = triggerCareSchema.validate(req.body, {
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

    const result = await CareManagementService.triggerCare(
      value.memberId,
      value.program,
      auditCtx,
    );

    return res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/care/hra
 *
 * Submit an HRA (Health Risk Assessment) for a member's active care plan.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function submitHRA(req, res, next) {
  try {
    const { error, value } = submitHRASchema.validate(req.body, {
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

    const result = await CareManagementService.submitHRA(
      value.memberId,
      value.hraData,
      auditCtx,
    );

    return res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/care/tasks
 *
 * List care tasks with optional filters and pagination.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function listTasks(req, res, next) {
  try {
    const { page, pageSize, status, memberId, assignedTo } = req.query;

    const filters = {};
    if (status) {
      filters.status = status;
    }
    if (memberId) {
      filters.memberId = memberId;
    }
    if (assignedTo) {
      filters.assignedTo = assignedTo;
    }

    const result = await CareManagementService.listTasks(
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
 * PUT /api/v1/care/tasks/:id
 *
 * Update a care task by its ID.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function updateTask(req, res, next) {
  try {
    const { id } = req.params;
    const data = req.body;

    const auditCtx = {
      userId: req.user.userId,
      role: req.user.role,
      ipAddress: req.ip,
    };

    const result = await CareManagementService.updateTask(id, data, auditCtx);

    return res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}
