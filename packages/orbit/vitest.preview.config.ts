import path from 'node:path';
import { defineConfig } from 'vitest/config';

const repoPackagesRoot = path.resolve(__dirname, '..');

export default defineConfig({
  test: {
    include: ['src/__tests__/*.test.ts'],
  },
  resolve: {
    alias: {
      '@celestial-tui/ui': path.join(repoPackagesRoot, 'constellation/src/index.ts'),
      '@celestial-tui/corona': path.join(repoPackagesRoot, 'corona/src/index.ts'),
      '@celestial-tui/nebula': path.join(repoPackagesRoot, 'nebula/src/index.ts'),
      '@celestial-tui/nexus': path.join(repoPackagesRoot, 'nexus/src/index.ts'),
      '@celestial-tui/rosetta': path.join(repoPackagesRoot, 'rosetta/src/index.ts'),
    },
  },
});
