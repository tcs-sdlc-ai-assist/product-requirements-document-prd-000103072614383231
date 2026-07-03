import { Router } from 'express';

const router = Router();

/**
 * GET /api/health
 * Dependency-free liveness probe — no auth, no DB access.
 * Exempt from the /api/v1 prefix per the API contract.
 */
router.get('/', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

export default router;
