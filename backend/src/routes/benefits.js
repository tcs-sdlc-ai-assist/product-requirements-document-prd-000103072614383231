import { Router } from 'express';
import authenticate from '../middleware/auth.js';
import { authorize } from '../middleware/rbac.js';
import * as BenefitController from '../controllers/BenefitController.js';

const router = Router();

// --- /lookup BEFORE /:id to avoid param capture ---

// GET /lookup — any authenticated user
router.get('/lookup', authenticate, BenefitController.lookupCoverage);

// GET / — payer_ops and qa_readonly
router.get(
  '/',
  authenticate,
  authorize('payer_ops', 'qa_readonly'),
  BenefitController.list,
);

// POST / — payer_ops only
router.post(
  '/',
  authenticate,
  authorize('payer_ops'),
  BenefitController.create,
);

// GET /:id — payer_ops and qa_readonly
router.get(
  '/:id',
  authenticate,
  authorize('payer_ops', 'qa_readonly'),
  BenefitController.getById,
);

// PUT /:id — payer_ops only
router.put(
  '/:id',
  authenticate,
  authorize('payer_ops'),
  BenefitController.update,
);

export default router;
