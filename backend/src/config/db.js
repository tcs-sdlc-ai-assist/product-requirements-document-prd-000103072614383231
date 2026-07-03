import mongoose from 'mongoose';
import config from './index.js';

/**
 * Connects to MongoDB using the Mongoose singleton.
 * Reads MONGODB_URI (host + credentials) and MONGODB_DB (database name)
 * from the validated config — the database name is never embedded in the URI.
 * Mongoose lazy-creates the database on first write, so no explicit
 * provisioning is needed.
 */
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(config.mongodbUri, {
      dbName: config.mongodbDb,
    });

    console.log(`MongoDB connected: ${conn.connection.host}/${config.mongodbDb}`);
    return conn;
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    process.exit(1);
  }
};

export default connectDB;
