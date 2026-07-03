import winston from 'winston';
import morgan from 'morgan';
import config from '../config/index.js';

const { combine, timestamp, json, colorize, simple, errors } = winston.format;

/**
 * Winston logger instance.
 *
 * - Production: JSON format for structured log aggregation.
 * - Development: colorized simple format for readability.
 */
export const logger = winston.createLogger({
  level: config.nodeEnv === 'production' ? 'info' : 'debug',
  format: combine(
    errors({ stack: true }),
    timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    config.nodeEnv === 'production' ? json() : combine(colorize(), simple()),
  ),
  defaultMeta: { service: 'csnp-backend' },
  transports: [new winston.transports.Console()],
});

/**
 * Morgan HTTP request logger that pipes output through Winston.
 *
 * Uses the 'combined' format in production for full request details
 * and 'dev' format in development for concise colored output.
 */
const stream = {
  write: (message) => {
    logger.info(message.trim());
  },
};

export const httpLogger = morgan(
  config.nodeEnv === 'production' ? 'combined' : 'dev',
  { stream },
);
