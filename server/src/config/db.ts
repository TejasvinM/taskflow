import path from 'node:path';
import fs from 'node:fs';
import dns from 'node:dns';
import mongoose from 'mongoose';
import { env } from './env';

type Stoppable = { stop: () => Promise<unknown> };
let embedded: Stoppable | undefined;

const EMBEDDED_PORT = 27018;
const EMBEDDED_URI = `mongodb://127.0.0.1:${EMBEDDED_PORT}/taskflow`;

/**
 * Hides credentials in any MongoDB connection string found in `text`, e.g.
 * `mongodb+srv://alice:s3cret@cluster0.x.mongodb.net/db` -> `mongodb+srv://***:***@cluster0.x.mongodb.net/db`.
 */
export function maskMongoUri(text: string): string {
  return text.replace(/(mongodb(?:\+srv)?:\/\/)[^@/\s]+@/gi, '$1***:***@');
}

const isSrvUri = (uri: string) => uri.trim().toLowerCase().startsWith('mongodb+srv://');

/**
 * `mongodb+srv://` URIs need an SRV DNS lookup, which Node often fails on Windows
 * ("querySrv ECONNREFUSED") when the system resolver is unusable. For SRV URIs only,
 * point Node's resolver at explicit servers (DNS_SERVERS, default 8.8.8.8,1.1.1.1).
 * Returns the servers applied, or null when the URI isn't SRV / no servers were given.
 */
export function applySrvDnsServers(uri: string, dnsServers: string): string[] | null {
  if (!isSrvUri(uri)) return null;
  const servers = dnsServers
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (servers.length === 0) return null;
  try {
    dns.setServers(servers);
  } catch (err) {
    throw new Error(`Invalid DNS_SERVERS "${dnsServers}": ${(err as Error).message}`);
  }
  return servers;
}

export async function connectDB(uri: string): Promise<void> {
  mongoose.set('strictQuery', true);
  const servers = applySrvDnsServers(uri, env.DNS_SERVERS);
  if (servers) console.log(`Resolving MongoDB SRV records via DNS ${servers.join(', ')}`);
  // Remote clusters (SRV) get more time for DNS + TLS than a local server.
  await mongoose.connect(uri, { serverSelectionTimeoutMS: servers ? 10_000 : 3000 });
  console.log(`MongoDB connected (${mongoose.connection.host}/${mongoose.connection.name})`);
}

/**
 * Development-only fallback: starts an embedded mongod (via mongodb-memory-server, a dev
 * dependency) that persists its data in server/.mongo-data, so `npm run dev` works without
 * installing MongoDB.
 */
async function startEmbeddedDB(): Promise<void> {
  const { MongoMemoryServer } = await import('mongodb-memory-server');
  const dbPath = path.resolve(__dirname, '../../.mongo-data');
  fs.mkdirSync(dbPath, { recursive: true });
  const server = await MongoMemoryServer.create({
    instance: { dbPath, storageEngine: 'wiredTiger', port: EMBEDDED_PORT },
  });
  embedded = server;
  await connectDB(server.getUri('taskflow'));
}

/**
 * Connects to `MONGO_URI`. In development only, if that is unreachable it reuses an embedded
 * instance that is already running (e.g. started by `npm run dev`) or starts a new one.
 */
export async function connectWithFallback(): Promise<void> {
  try {
    await connectDB(env.MONGO_URI);
    return;
  } catch (err) {
    console.error(
      `Could not connect to MongoDB at ${maskMongoUri(env.MONGO_URI)}: ${maskMongoUri((err as Error).message)}`,
    );
    if (env.NODE_ENV !== 'development') throw err;
  }

  try {
    await connectDB(EMBEDDED_URI);
    console.warn('Using the embedded development MongoDB that is already running.');
    return;
  } catch {
    // none running: start one below
  }

  console.warn('Starting an embedded MongoDB for development (data in server/.mongo-data)...');
  await startEmbeddedDB();
}

export async function disconnectDB(): Promise<void> {
  await mongoose.disconnect();
  if (embedded) await embedded.stop();
}
