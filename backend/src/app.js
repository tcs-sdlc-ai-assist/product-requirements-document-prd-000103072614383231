import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import config from './config/index.js';
import { httpLogger } from './middleware/logger.js';
import rateLimiter from './middleware/rateLimiter.js';
import errorHandler from './middleware/errorHandler.js';

// Route modules
import healthRoutes from './routes/health.js';
import authRoutes from './routes/auth.js';
import eligibilityRoutes from './routes/eligibility.js';
import enrollmentRoutes from './routes/enrollment.js';
import careRoutes from './routes/care.js';
import benefitsRoutes from './routes/benefits.js';
import providerRoutes from './routes/providers.js';
import claimsRoutes from './routes/claims.js';
import complianceRoutes from './routes/compliance.js';
import dashboardRoutes from './routes/dashboard.js';

const app = express();

// ── Global middleware ────────────────────────────────────────────────
app.use(helmet());
app.use(
  cors({
    origin: config.allowedOrigins,
    credentials: true,
  }),
);
app.use(express.json({ limit: '10mb' }));
app.use(httpLogger);
app.use(rateLimiter);

// ── Routes ───────────────────────────────────────────────────────────
// Health check — exempt from /api/v1 prefix
app.use('/api/health', healthRoutes);

// Business routes under /api/v1
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/eligibility', eligibilityRoutes);
app.use('/api/v1/enrollments', enrollmentRoutes);
app.use('/api/v1/care', careRoutes);
app.use('/api/v1/benefits', benefitsRoutes);
app.use('/api/v1/providers', providerRoutes);
app.use('/api/v1/claims', claimsRoutes);
app.use('/api/v1/compliance', complianceRoutes);

// ── Error handler (must be last) ─────────────────────────────────────
app.use(errorHandler);

export default app;
