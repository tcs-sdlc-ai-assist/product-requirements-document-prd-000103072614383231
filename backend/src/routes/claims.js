import { Router } from 'express';
import authenticate from '../middleware/auth.js';
import { authorize } from '../middleware/rbac.js';
import * as ClaimController from '../controllers/ClaimController.js';

const router = Router();

/**
 * GET /prior-auth
 * Check prior authorization for a member and service type.
 * Auth required. Roles: all authenticated users.
 *
 * IMPORTANT: This route MUST be defined before /:id to avoid
 * "prior-auth" being captured as an id parameter.
 */
router.get('/prior-auth', authenticate, ClaimController.getPriorAuth);

/**
 * POST /
 * Submit a new claim.
 * Auth required. Roles: payer_ops, claims.
 */
router.post(
  '/',
  authenticate,
  authorize('payer_ops', 'claims'),
  ClaimController.submit,
);

/**
 * GET /
 * List claims with optional filters and pagination.
 * Auth required. Roles: payer_ops, claims, qa_readonly.
 */
router.get(
  '/',
  authenticate,
  authorize('payer_ops', 'claims', 'qa_readonly'),
  ClaimController.list,
);

/**
 * GET /:id
 * Retrieve a single claim by MongoDB _id or claimId.
 * Auth required. Roles: payer_ops, claims, qa_readonly.
 */
router.get(
  '/:id',
  authenticate,
  authorize('payer_ops', 'claims', 'qa_readonly'),
  ClaimController.getById,
);

/**
 * POST /:id/adjudicate
 * Adjudicate a claim — run server-side rules to approve or deny.
 * Auth required. Roles: payer_ops, claims.
 */
router.post(
  '/:id/adjudicate',
  authenticate,
  authorize('payer_ops', 'claims'),
  ClaimController.adjudicate,
);

export default router;
