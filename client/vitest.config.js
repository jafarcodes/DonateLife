import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.js';

// UI smoke tests run against a REAL backend (default http://localhost:5000/api) that has been seeded with `npm run seed`.
export default mergeConfig(viteConfig, defineConfig({
  test: {
    environment: 'jsdom',
    environmentOptions: { jsdom: { url: 'http://localhost:5173' } }, // matches the default CLIENT_URL so CORS passes
    globals: true,
    setupFiles: ['./src/__tests__/setup.js'],
    testTimeout: 30000,
    hookTimeout: 30000,
    fileParallelism: false,
  },
}));
