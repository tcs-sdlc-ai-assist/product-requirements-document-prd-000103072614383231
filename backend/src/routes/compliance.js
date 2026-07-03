import { Router } from 'express';
import authenticate from '../middleware/auth.js';
import { authorize } from '../middleware/rbac.js';
import * as ComplianceController from '../controllers/ComplianceController.js';

const router = Router();

/**
 * GET /audit-logs
 * Query audit logs with optional filters and pagination.
 * Auth required. Roles: payer_ops, qa_readonly.
 */
router.get(
  '/audit-logs',
  authenticate,
  authorize('payer_ops', 'qa_readonly'),
  ComplianceController.queryAuditLogs,
);

/**
 * GET /reports
 * List compliance reports with optional filters and pagination.
 * Auth required. Roles: payer_ops, qa_readonly.
 */
router.get(
  '/reports',
  authenticate,
  authorize('payer_ops', 'qa_readonly'),
  ComplianceController.listReports,
);

/**
 * POST /reports/generate
 * Generate a new compliance report.
 * Auth required. Roles: payer_ops.
 */
router.post(
  '/reports/generate',
  authenticate,
  authorize('payer_ops'),
  ComplianceController.generateReport,
);

/**
 * GET /reports/:id
 * Retrieve a single report by MongoDB _id or reportId.
 * Auth required. Roles: payer_ops, qa_readonly.
 */
router.get(
  '/reports/:id',
  authenticate,
  authorize('payer_ops', 'qa_readonly'),
  ComplianceController.getReportById,
);

export default router;
