import mongoose from 'mongoose';
import { env } from './env.js';

const PLACEHOLDER_MARKERS = ['XXXXX', 'YOUR_USER', 'YOUR_PASSWORD', 'cluster.mongodb.net'];

export const connectDB = async () => {
  const uri = env.mongoUri || '';
  if (PLACEHOLDER_MARKERS.some((m) => uri.includes(m))) {
    console.error(
      'MongoDB: backend/.env still has placeholder values in MONGODB_URI.\n' +
        'Paste your full Atlas URI from MongoDB Atlas → Connect → Drivers into backend/.env'
    );
    process.exit(1);
  }

  try {
    const conn = await mongoose.connect(uri);
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB error: ${error.message}`);
    process.exit(1);
  }
};
