import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    setupFiles: ['./tests/setup.ts'],
    env: { NODE_ENV: 'test', JWT_SECRET: 'test-secret' },
    // Each test file boots its own in-memory MongoDB; run files one at a time to keep it light.
    fileParallelism: false,
    testTimeout: 30000,
    hookTimeout: 120000,
  },
});
