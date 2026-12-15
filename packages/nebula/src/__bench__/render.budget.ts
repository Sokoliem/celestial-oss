/**
 * Render budget check: fails when a frame gets slower than its budget.
 * Run with `pnpm --filter @celestial-tui/nebula bench:check` (repo root:
 * `pnpm bench:check`). Not part of `pnpm test`, because timing on a busy
 * machine is noisy; the budgets are set well above today's numbers so only a
 * real regression trips them.
 */
import { describe, expect, it } from 'vitest';
import { app } from '../app.js';
import { Cmd } from '../types/cmd.js';
import { Sub } from '../types.js';
import { diff, planLayout, rasterize, renderUpdates } from '../vdom.js';
import { BENCH_SIZES, createNullTerminal, dashboardView, initialDashboard, nextDashboard } from './scenarios.js';

/** Milliseconds per frame, median of the timed runs. 16.7 ms is one frame at 60 fps. */
const BUDGETS: Record<string, { fullRedraw: number; tick: number }> = {
  '120x40': { fullRedraw: 16, tick: 8 },
  '200x60': { fullRedraw: 33, tick: 16 },
};

const WARMUP = 20;
const RUNS = 60;

function median(fn: () => void): number {
  for (let i = 0; i < WARMUP; i++) fn();
  const times: number[] = [];
  for (let i = 0; i < RUNS; i++) {
    const start = performance.now();
    fn();
    times.push(performance.now() - start);
  }
  times.sort((a, b) => a - b);
  return times[Math.floor(times.length / 2)]!;
}

const results: Array<{ size: string; measure: string; ms: number; budget: number }> = [];

describe('render budget', () => {
  for (const size of BENCH_SIZES) {
    const budget = BUDGETS[size.name]!;

    it(`full redraw at ${size.name} stays under ${budget.fullRedraw} ms`, () => {
      const terminal = createNullTerminal(size.cols, size.rows);
      const handle = app(
        {
          init: () => [initialDashboard(), Cmd.none<'tick'>()],
          update: (_msg: 'tick', m: ReturnType<typeof initialDashboard>) => [nextDashboard(m), Cmd.none<'tick'>()],
          view: dashboardView,
          subscriptions: () => Sub.none<'tick'>(),
        },
        { terminal, disableCrashRecovery: true },
      );
      try {
        const before = terminal.bytes;
        const ms = median(() => handle.requestRedraw());
        // Guard against a no-op: every redraw must actually write the frame.
        expect(terminal.bytes - before).toBeGreaterThan((WARMUP + RUNS) * size.cols * size.rows * 0.5);
        results.push({ size: size.name, measure: 'full redraw', ms, budget: budget.fullRedraw });
        expect(ms).toBeLessThan(budget.fullRedraw);
      } finally {
        handle.stop();
      }
    });

    it(`one tick at ${size.name} stays under ${budget.tick} ms`, () => {
      let model = initialDashboard();
      let grid = rasterize(planLayout(dashboardView(model), size.cols, size.rows));
      const ms = median(() => {
        model = nextDashboard(model);
        const next = rasterize(planLayout(dashboardView(model), size.cols, size.rows));
        renderUpdates(diff(grid, next));
        grid = next;
      });
      results.push({ size: size.name, measure: 'one tick', ms, budget: budget.tick });
      expect(ms).toBeLessThan(budget.tick);
    });
  }

  it('prints the results table', () => {
    const lines = results.map((r) => `${r.size.padEnd(8)} ${r.measure.padEnd(12)} ${r.ms.toFixed(2).padStart(7)} ms  (budget ${r.budget} ms)`);
    process.stdout.write(`\nRender budget (median of ${RUNS} runs)\n${lines.join('\n')}\n`);
    expect(results.length).toBe(BENCH_SIZES.length * 2);
  });
});
