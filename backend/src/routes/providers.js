import { Router } from 'express';
import authenticate from '../middleware/auth.js';
import { authorize } from '../middleware/rbac.js';
import * as ProviderController from '../controllers/ProviderController.js';

const router = Router();

// --- /referrals routes BEFORE /:id to avoid param capture ---

// GET /referrals/:id — any authenticated user
router.get(
  '/referrals/:id',
  authenticate,
  ProviderController.getReferralById,
);

// POST /referrals — payer_ops only
router.post(
  '/referrals',
  authenticate,
  authorize('payer_ops'),
  ProviderController.createReferral,
);

// --- Provider CRUD ---

// GET / — payer_ops and qa_readonly
router.get(
  '/',
  authenticate,
  authorize('payer_ops', 'qa_readonly'),
  ProviderController.list,
);

// POST / — payer_ops only
router.post(
  '/',
  authenticate,
  authorize('payer_ops'),
  ProviderController.create,
);

// GET /:id — payer_ops and qa_readonly
router.get(
  '/:id',
  authenticate,
  authorize('payer_ops', 'qa_readonly'),
  ProviderController.getById,
);

// PUT /:id — payer_ops only
router.put(
  '/:id',
  authenticate,
  authorize('payer_ops'),
  ProviderController.update,
);

export default router;
