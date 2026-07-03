import { Router } from 'express';
import authenticate from '../middleware/auth.js';
import * as DashboardController from '../controllers/DashboardController.js';

const router = Router();

/**
 * GET /
 * Retrieve aggregated dashboard KPI metrics.
 * Auth required. Roles: all authenticated users.
 */
router.get('/', authenticate, DashboardController.getMetrics);

export default router;
