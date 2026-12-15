import path from 'node:path';
import { defineConfig } from 'vitest/config';

const repoPackagesRoot = path.resolve(__dirname, '..', '..', 'packages');

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
  },
  resolve: {
    alias: {
      '@celestial-tui/aurora': path.join(repoPackagesRoot, 'aurora/src/index.ts'),
      '@celestial-tui/atlas': path.join(repoPackagesRoot, 'atlas/src/index.ts'),
      '@celestial-tui/corona': path.join(repoPackagesRoot, 'corona/src/index.ts'),
      '@celestial-tui/nebula': path.join(repoPackagesRoot, 'nebula/src/index.ts'),
      '@celestial-tui/gravity': path.join(repoPackagesRoot, 'gravity/src/index.ts'),
    },
  },
});
