import mongoose from 'mongoose';
import Report from '../models/Report.js';
import * as AuditLogService from './AuditLogService.js';
import { NotFoundError } from '../errors/index.js';

/**
 * Query audit logs with optional filters and pagination.
 * Delegates entirely to AuditLogService.query.
 *
 * @param {object}  filters
 * @param {string} [filters.entity]     Filter by entity type.
 * @param {string} [filters.action]     Filter by action.
 * @param {string} [filters.userId]     Filter by acting user ID.
 * @param {string} [filters.startDate]  ISO-8601 lower bound on timestamp (inclusive).
 * @param {string} [filters.endDate]    ISO-8601 upper bound on timestamp (inclusive).
 * @param {number} [page=1]             1-based page number.
 * @param {number} [pageSize=20]        Items per page (capped at 100).
 * @returns {Promise<{items: object[], total: number, page: number, pageSize: number}>}
 */
export async function queryAuditLogs(filters = {}, page = 1, pageSize = 20) {
  return AuditLogService.query(filters, page, pageSize);
}

/**
 * List compliance reports with optional filters and pagination.
 *
 * @param {object}  filters
 * @param {string} [filters.type]    Filter by report type.
 * @param {string} [filters.status]  Filter by report status.
 * @param {number} [page=1]          1-based page number.
 * @param {number} [pageSize=20]     Items per page (capped at 100).
 * @returns {Promise<{items: object[], total: number, page: number, pageSize: number}>}
 */
export async function listReports(filters = {}, page = 1, pageSize = 20) {
  const safePage = Math.max(1, Math.floor(Number(page) || 1));
  const safePageSize = Math.min(100, Math.max(1, Math.floor(Number(pageSize) || 20)));

  const query = {};

  if (filters.type) {
    query.type = filters.type;
  }

  if (filters.status) {
    query.status = filters.status;
  }

  const skip = (safePage - 1) * safePageSize;

  const [items, total] = await Promise.all([
    Report.find(query)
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
    Report.countDocuments(query),
  ]);

  return {
    items,
    total,
    page: safePage,
    pageSize: safePageSize,
  };
}

/**
 * Generate a new compliance report.
 *
 * Creates the report with status 'pending', then simulates async generation
 * by immediately updating the status to 'completed'. Logs an audit entry.
 *
 * @param {string} type         Report type (e.g. 'cms_enrollment_extract', 'weekly_csnp_audit').
 * @param {object} [auditCtx]   Audit context { userId, role, ipAddress }.
 * @returns {Promise<object>}   The created report (JSON-transformed).
 */
export async function generateReport(type, auditCtx = {}) {
  const reportId = `RPT-${Date.now()}`;

  const report = await Report.create({
    reportId,
    type,
    status: 'pending',
    generatedAt: new Date(),
  });

  // Simulate async report generation — mark as completed
  report.status = 'completed';
  report.filePath = `/reports/${reportId}.pdf`;
  await report.save();

  await AuditLogService.log({
    userId: auditCtx.userId || 'system',
    role: auditCtx.role || 'system',
    action: 'generate',
    entity: 'Report',
    entityId: report._id.toString(),
    previousValue: null,
    newValue: report.toJSON(),
    ipAddress: auditCtx.ipAddress || '',
  });

  return report.toJSON();
}

/**
 * Find a single report by MongoDB _id or reportId.
 *
 * @param {string} id  MongoDB _id or reportId.
 * @returns {Promise<object>}  The report document (JSON-transformed).
 * @throws {NotFoundError} If no matching report is found.
 */
export async function getReportById(id) {
  let report = null;

  if (mongoose.Types.ObjectId.isValid(id)) {
    report = await Report.findById(id);
  }

  if (!report) {
    report = await Report.findOne({ reportId: id });
  }

  if (!report) {
    throw new NotFoundError('Report not found');
  }

  return report.toJSON();
}
