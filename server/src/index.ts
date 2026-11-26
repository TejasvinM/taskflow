import { app } from './app';
import { env } from './config/env';
import { connectWithFallback, disconnectDB, maskMongoUri } from './config/db';

async function main() {
  try {
    await connectWithFallback();
  } catch (err) {
    console.error('Database connection failed:', maskMongoUri((err as Error).message));
    console.error(
      'Start MongoDB locally or set MONGO_URI in server/.env (e.g. a MongoDB Atlas URI).',
    );
    process.exit(1);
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
