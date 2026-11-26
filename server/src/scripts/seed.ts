import { connectWithFallback, disconnectDB } from '../config/db';
import { DEMO_USER, seedDemoData } from './seedData';

async function run() {
  await connectWithFallback();
  const { taskCount } = await seedDemoData();
  console.log(`Seeded ${taskCount} tasks for ${DEMO_USER.email} (password: ${DEMO_USER.password})`);
}

run()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(() => disconnectDB());
