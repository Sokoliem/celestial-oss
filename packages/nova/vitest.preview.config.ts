import path from 'node:path';
import { defineConfig } from 'vitest/config';

const packages = path.resolve(__dirname, '..');

export default defineConfig({
  test: { include: ['src/**/*.test.ts'] },
  resolve: {
    alias: {
      '@celestial-tui/aurora': path.join(packages, 'aurora/src/index.ts'),
      '@celestial-tui/corona': path.join(packages, 'corona/src/index.ts'),
      '@celestial-tui/mirage': path.join(packages, 'mirage/src/index.ts'),
      '@celestial-tui/rosetta': path.join(packages, 'rosetta/src/index.ts'),
    },
  },
});
