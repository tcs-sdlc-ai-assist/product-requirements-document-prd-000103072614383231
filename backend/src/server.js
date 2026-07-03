import app from './app.js';
import config from './config/index.js';
import connectDB from './config/db.js';
import { logger } from './middleware/logger.js';
import seed from './seed.js';

/**
 * Starts the Express server after connecting to MongoDB
 * and optionally seeding the database.
 */
async function startServer() {
  await connectDB();

  if (config.seedOnStartup) {
    try {
      await seed();
    } catch (err) {
      logger.error('Seed failed; continuing startup', { error: err.message });
    }
  }

  app.listen(config.port, () => {
    logger.info(
      `C-SNP backend running on port ${config.port} [${config.nodeEnv}]`,
    );
  });
}

startServer().catch((err) => {
  logger.error('Failed to start server', { error: err.message });
  process.exit(1);
});
