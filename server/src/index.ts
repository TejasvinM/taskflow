import { app } from './app';
import { env } from './config/env';
import { connectDB, connectEmbeddedDB, disconnectDB } from './config/db';

async function main() {
  try {
    await connectDB(env.MONGO_URI);
  } catch (err) {
    console.error(`Could not connect to MongoDB at ${env.MONGO_URI}: ${(err as Error).message}`);
    if (env.NODE_ENV !== 'development') process.exit(1);
    console.warn('Starting an embedded MongoDB for development (data in server/.mongo-data)...');
    try {
      await connectEmbeddedDB();
    } catch (embeddedErr) {
      console.error('Embedded MongoDB failed to start:', (embeddedErr as Error).message);
      console.error(
        'Start MongoDB locally or set MONGO_URI in server/.env (e.g. a MongoDB Atlas URI).',
      );
      process.exit(1);
    }
  }

  const server = app.listen(env.PORT, () => {
    console.log(`API listening on http://localhost:${env.PORT}/api`);
  });

  const shutdown = async () => {
    server.close();
    await disconnectDB();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

void main();
