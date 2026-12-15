import path from 'node:path';
import { defineConfig } from 'vitest/config';

const packages = path.resolve(__dirname, '..');

export default defineConfig({
  test: { include: ['src/**/*.test.ts'] },
  resolve: {
    alias: {
      '@celestial-tui/aurora': path.join(packages, 'aurora/src/index.ts'),
      '@celestial-tui/corona': path.join(packages, 'corona/src/index.ts'),
      '@celestial-tui/nebula': path.join(packages, 'nebula/src/index.ts'),
      '@celestial-tui/nexus': path.join(packages, 'nexus/src/index.ts'),
      '@celestial-tui/rosetta': path.join(packages, 'rosetta/src/index.ts'),
      '@celestial-tui/spectrum': path.join(packages, 'spectrum/src/index.ts'),
      '@celestial-tui/stellar': path.join(packages, 'stellar/src/index.ts'),
    },
  },
});
