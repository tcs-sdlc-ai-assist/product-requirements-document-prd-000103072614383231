import dotenv from 'dotenv';

dotenv.config();

/**
 * Validates that all required environment variables are present.
 * Throws immediately at import time if any are missing, so a
 * misconfigured environment fails fast instead of mid-request.
 */
const requiredVars = ['MONGODB_URI', 'MONGODB_DB', 'JWT_SECRET'];

for (const varName of requiredVars) {
  if (!process.env[varName] || process.env[varName].trim() === '') {
    throw new Error(`Missing required environment variable: ${varName}`);
  }
}

const config = {
  // MongoDB
  mongodbUri: process.env.MONGODB_URI,
  mongodbDb: process.env.MONGODB_DB,

  // JWT
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',

  // Server
  port: parseInt(process.env.PORT, 10) || 8000,
  nodeEnv: process.env.NODE_ENV || 'development',

  // CORS — comma-separated origins
  allowedOrigins: (process.env.ALLOWED_ORIGINS || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim()),

  // Seed
  seedOnStartup: process.env.SEED_ON_STARTUP === 'true',
};

export default config;
