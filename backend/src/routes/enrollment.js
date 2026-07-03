import { Router } from 'express';
import authenticate from '../middleware/auth.js';
import { authorize } from '../middleware/rbac.js';
import * as EnrollmentController from '../controllers/EnrollmentController.js';

const router = Router();

// POST / — payer_ops only
router.post(
  '/',
  authenticate,
  authorize('payer_ops'),
  EnrollmentController.create,
);

// GET / — any authenticated user
router.get('/', authenticate, EnrollmentController.list);

// GET /:id — any authenticated user
router.get('/:id', authenticate, EnrollmentController.getById);

// PUT /:id — payer_ops only
router.put(
  '/:id',
  authenticate,
  authorize('payer_ops'),
  EnrollmentController.update,
);

// POST /:id/submit — payer_ops only
router.post(
  '/:id/submit',
  authenticate,
  authorize('payer_ops'),
  EnrollmentController.submit,
);

export default router;
