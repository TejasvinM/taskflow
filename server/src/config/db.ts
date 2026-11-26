import path from 'node:path';
import fs from 'node:fs';
import mongoose from 'mongoose';

type Stoppable = { stop: () => Promise<unknown> };
let embedded: Stoppable | undefined;

export async function connectDB(uri: string): Promise<void> {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 3000 });
  console.log(`MongoDB connected (${mongoose.connection.host}/${mongoose.connection.name})`);
}

/**
 * Development-only fallback: when no MongoDB is reachable, start an embedded
 * mongod (via mongodb-memory-server, a dev dependency) that persists its data
 * in server/.mongo-data so `npm run dev` works without installing MongoDB.
 */
export async function connectEmbeddedDB(): Promise<void> {
  const { MongoMemoryServer } = await import('mongodb-memory-server');
  const dbPath = path.resolve(__dirname, '../../.mongo-data');
  fs.mkdirSync(dbPath, { recursive: true });
  const server = await MongoMemoryServer.create({
    instance: { dbPath, storageEngine: 'wiredTiger', port: 27018 },
  });
  embedded = server;
  await connectDB(server.getUri('taskflow'));
}

export async function disconnectDB(): Promise<void> {
  await mongoose.disconnect();
  if (embedded) await embedded.stop();
}
