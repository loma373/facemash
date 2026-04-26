import mongoose from 'mongoose';
import { getEnv } from './env.js';

let connected = false;
export async function connectMongo(): Promise<void> {
  if (connected) return;
  const env = getEnv();
  await mongoose.connect(env.MONGODB_URI, { dbName: env.MONGODB_DB });
  connected = true;
}
