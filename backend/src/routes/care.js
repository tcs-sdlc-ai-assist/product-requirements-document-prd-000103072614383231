import { Router } from 'express';
import authenticate from '../middleware/auth.js';
import { authorize } from '../middleware/rbac.js';
import * as CareController from '../controllers/CareController.js';

const router = Router();

// --- Static paths BEFORE /:memberId to avoid param capture ---

// GET / — list care plans
router.get(
  '/',
  authenticate,
  authorize('payer_ops', 'care_management', 'qa_readonly'),
  CareController.listCarePlans,
);

// GET /tasks — list care tasks
router.get(
  '/tasks',
  authenticate,
  authorize('payer_ops', 'care_management', 'qa_readonly'),
  CareController.listTasks,
);

// PUT /tasks/:id — update a care task
router.put(
  '/tasks/:id',
  authenticate,
  authorize('payer_ops', 'care_management'),
  CareController.updateTask,
);

// POST /trigger — trigger a care workflow
router.post(
  '/trigger',
  authenticate,
  authorize('payer_ops', 'care_management'),
  CareController.triggerCare,
);

// POST /hra — submit an HRA
router.post(
  '/hra',
  authenticate,
  authorize('payer_ops', 'care_management'),
  CareController.submitHRA,
);

// --- Dynamic param route AFTER static paths ---

// GET /:memberId — care plans for a specific member
router.get(
  '/:memberId',
  authenticate,
  authorize('payer_ops', 'care_management', 'qa_readonly'),
  CareController.getByMemberId,
);

export default router;
