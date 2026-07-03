import { Router } from 'express';
import authenticate from '../middleware/auth.js';
import { authorize } from '../middleware/rbac.js';
import * as EligibilityController from '../controllers/EligibilityController.js';

const router = Router();

// POST /validate — payer_ops and care_management only
router.post(
  '/validate',
  authenticate,
  authorize('payer_ops', 'care_management'),
  EligibilityController.validate,
);

// GET /:memberId — any authenticated user
router.get('/:memberId', authenticate, EligibilityController.getByMemberId);

// POST /reverify — payer_ops only
router.post(
  '/reverify',
  authenticate,
  authorize('payer_ops'),
  EligibilityController.reverify,
);

export default router;
