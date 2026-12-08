import path from 'node:path';
import { defineConfig } from 'vitest/config';

// Unit tests cover the framework-free navigation core + service helpers (no React Native at runtime).
export default defineConfig({
  resolve: { alias: { '@': path.resolve(__dirname) } },
  test: { include: ['core/**/*.test.ts', 'services/**/*.test.ts', 'utils/**/*.test.ts'], environment: 'node' },
});
