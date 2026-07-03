import Joi from 'joi';
import * as ComplianceService from '../services/ComplianceService.js';
import { ValidationError } from '../errors/index.js';

/**
 * Joi schema for the generate-report request body.
 */
const generateReportSchema = Joi.object({
  type: Joi.string().required(),
});

/**
 * GET /api/v1/compliance/audit-logs
 *
 * Query audit logs with optional filters and pagination.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function queryAuditLogs(req, res, next) {
  try {
    const { page, pageSize, entity, action, startDate, endDate, userId } =
      req.query;

    const filters = {};
    if (entity) {
      filters.entity = entity;
    }
    if (action) {
      filters.action = action;
    }
    if (userId) {
      filters.userId = userId;
    }
    if (startDate) {
      filters.startDate = startDate;
    }
    if (endDate) {
      filters.endDate = endDate;
    }

    const result = await ComplianceService.queryAuditLogs(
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
 * GET /api/v1/compliance/reports
 *
 * List compliance reports with optional filters and pagination.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function listReports(req, res, next) {
  try {
    const { page, pageSize, type, status } = req.query;

    const filters = {};
    if (type) {
      filters.type = type;
    }
    if (status) {
      filters.status = status;
    }

    const result = await ComplianceService.listReports(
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
 * POST /api/v1/compliance/reports/generate
 *
 * Generate a new compliance report.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function generateReport(req, res, next) {
  try {
    const { error, value } = generateReportSchema.validate(req.body, {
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

    const result = await ComplianceService.generateReport(
      value.type,
      auditCtx,
    );

    return res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/compliance/reports/:id
 *
 * Retrieve a single report by MongoDB _id or reportId.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function getReportById(req, res, next) {
  try {
    const { id } = req.params;

    const result = await ComplianceService.getReportById(id);

    return res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}
