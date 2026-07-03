import { AppError } from '../errors/index.js';
import { logger } from './logger.js';
import config from '../config/index.js';

/**
 * Centralized Express error-handling middleware.
 *
 * Maps known error types to the correct HTTP status code and returns
 * the contract-compliant response shape: { error: string, details?: any }.
 *
 * Must be registered LAST with app.use() so Express recognises the
 * four-argument signature as an error handler.
 */
const errorHandler = (err, _req, res, _next) => {
  // ── AppError hierarchy (our custom errors) ──────────────────────
  if (err instanceof AppError) {
    logger.warn(`${err.name}: ${err.message}`, {
      statusCode: err.statusCode,
      ...(config.nodeEnv === 'development' && { stack: err.stack }),
    });

    res.status(err.statusCode).json({
      error: err.message,
    });
    return;
  }

  // ── Mongoose ValidationError ────────────────────────────────────
  if (err.name === 'ValidationError' && err.errors) {
    const details = Object.keys(err.errors).reduce((acc, key) => {
      acc[key] = err.errors[key].message;
      return acc;
    }, {});

    logger.warn(`Mongoose ValidationError: ${err.message}`);

    res.status(400).json({
      error: 'Validation failed',
      details,
    });
    return;
  }

  // ── Mongoose CastError (e.g. invalid ObjectId) ──────────────────
  if (err.name === 'CastError') {
    logger.warn(`Mongoose CastError: ${err.message}`);

    res.status(400).json({
      error: `Invalid value for ${err.path}: ${err.value}`,
    });
    return;
  }

  // ── Joi ValidationError ─────────────────────────────────────────
  if (err.isJoi) {
    const details = err.details.map((d) => ({
      field: d.path.join('.'),
      message: d.message,
    }));

    logger.warn(`Joi ValidationError: ${err.message}`);

    res.status(400).json({
      error: 'Validation failed',
      details,
    });
    return;
  }

  // ── MongoDB duplicate key (code 11000) ──────────────────────────
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';

    logger.warn(`MongoDB duplicate key: ${field}`);

    res.status(409).json({
      error: `Duplicate value for '${field}'`,
    });
    return;
  }

  // ── Unknown / unexpected errors ─────────────────────────────────
  logger.error('Unhandled error', {
    message: err.message,
    ...(config.nodeEnv === 'development' && { stack: err.stack }),
  });

  res.status(500).json({
    error:
      config.nodeEnv === 'development'
        ? err.message
        : 'Internal server error',
  });
};

export default errorHandler;
