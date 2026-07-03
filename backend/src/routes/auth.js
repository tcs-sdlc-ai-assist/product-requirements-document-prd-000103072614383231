import { Router } from 'express';
import authenticate from '../middleware/auth.js';
import * as AuthController from '../controllers/AuthController.js';

const router = Router();

// POST /login — public (no auth required)
router.post('/login', AuthController.login);

// POST /refresh — requires valid token
router.post('/refresh', authenticate, AuthController.refresh);

export default router;
