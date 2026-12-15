/**
 * Render pipeline benchmarks. Run with `pnpm --filter @celestial-tui/nebula bench`
 * (or `pnpm bench` at the repo root). Not part of `pnpm test`.
 */
import { bench, describe } from 'vitest';
import { app } from '../app.js';
import { Cmd } from '../types/cmd.js';
import { Sub } from '../types.js';
import { diff, planLayout, rasterize, renderUpdates } from '../vdom.js';
import { BENCH_SIZES, createNullTerminal, dashboardView, initialDashboard, nextDashboard } from './scenarios.js';

const EMPTY = { cells: [], width: 0, height: 0 };

for (const size of BENCH_SIZES) {
  const model = initialDashboard();
  const next = nextDashboard(model);
  const view = dashboardView(model);
  const nextView = dashboardView(next);
  const plan = planLayout(view, size.cols, size.rows);
  const grid = rasterize(plan);
  const nextGrid = rasterize(planLayout(nextView, size.cols, size.rows));
  const fullUpdates = diff(EMPTY, grid);
  const tickUpdates = diff(grid, nextGrid);

  describe(`render phases, dashboard ${size.name}`, () => {
    bench('view', () => {
      dashboardView(next);
    });
    bench('planLayout', () => {
      planLayout(view, size.cols, size.rows);
    });
    bench('rasterize', () => {
      rasterize(plan);
    });
    bench('diff (full frame)', () => {
      diff(EMPTY, grid);
    });
    bench('diff (one tick)', () => {
      diff(grid, nextGrid);
    });
    bench('renderUpdates (full frame)', () => {
      renderUpdates(fullUpdates);
    });
    bench('renderUpdates (one tick)', () => {
      renderUpdates(tickUpdates);
    });
    bench('renderUpdates relative (one tick, inline)', () => {
      renderUpdates(tickUpdates, { origin: 'relative' });
    });
  });

  describe(`app frame end to end, dashboard ${size.name}`, () => {
    const state = initialDashboard();
    const handle = app(
      {
        init: () => [state, Cmd.none<'tick'>()],
        update: (_msg: 'tick', m: typeof state) => [nextDashboard(m), Cmd.none<'tick'>()],
        view: (m: typeof state) => dashboardView(m),
        subscriptions: () => Sub.none<'tick'>(),
      },
      { terminal: createNullTerminal(size.cols, size.rows), disableCrashRecovery: true },
    );
    bench('full redraw (requestRedraw)', () => {
      handle.requestRedraw();
    });
    let tickModel = initialDashboard();
    let tickGrid = rasterize(planLayout(dashboardView(tickModel), size.cols, size.rows));
    bench('pipeline for one tick (view, layout, raster, diff, encode)', () => {
      tickModel = nextDashboard(tickModel);
      const after = rasterize(planLayout(dashboardView(tickModel), size.cols, size.rows));
      renderUpdates(diff(tickGrid, after));
      tickGrid = after;
    });
  });
}
