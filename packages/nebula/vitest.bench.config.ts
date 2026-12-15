import { defineConfig } from 'vitest/config';
import base from './vitest.config';

// Benchmarks (`vitest bench`) and the render budget check (`vitest run`) live in
// src/__bench__ and stay out of the normal test run. Same aliases as the tests.
export default defineConfig({
  resolve: base.resolve,
  test: {
    include: ['src/__bench__/**/*.budget.ts'],
    fileParallelism: false,
    benchmark: { include: ['src/__bench__/**/*.bench.ts'] },
  },
});
