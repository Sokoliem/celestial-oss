# Render performance

Celestial ships a render benchmark and a render budget check for the runtime
(`@celestial-tui/nebula`). Both use one scene: a dashboard with a bordered
header, a 40 row sidebar list, an 80 line styled log and a status footer. A
"tick" moves the selection, scrolls the log by one line and updates the footer,
which is the size of change most frames carry.

## Running them

```sh
pnpm bench          # phase-by-phase benchmarks (vitest bench)
pnpm bench:check    # render budget check; fails on a regression
```

Neither runs as part of `pnpm test`, because timing on a busy machine is noisy.
Run `pnpm bench:check` before merging a change to layout, rasterizing, diffing
or the render loop, and `pnpm bench` when you want to see which phase moved.

## What is measured

| Benchmark | What it covers |
| --- | --- |
| view | Building the VNode tree for one frame |
| planLayout | Measuring and placing every node |
| rasterize | Turning the layout into a cell grid |
| diff (full frame / one tick) | Comparing two grids |
| renderUpdates (full frame / one tick) | Encoding changed cells as ANSI output, absolute cursor moves |
| renderUpdates relative | The same, with the relative cursor moves inline mode uses |
| full redraw (requestRedraw) | The real app render loop end to end, output to a null terminal |
| pipeline for one tick | view, layout, raster, diff and encode for one ordinary frame |

The scene lives in `packages/nebula/src/__bench__/scenarios.ts`, so new
benchmarks can reuse it.

## Budgets

`pnpm bench:check` takes the median of 60 timed runs after 20 warmup runs and
compares it with these budgets. They sit well above today's numbers, so only a
real regression trips them.

| Size | Full redraw | One tick |
| --- | --- | --- |
| 120x40 | 16 ms | 8 ms |
| 200x60 | 33 ms | 16 ms |

The full redraw check also asserts that every redraw writes the frame, so a
change that silently skips rendering cannot pass.

## Baseline

Measured on a 4 vCPU Linux cloud machine, Node 22, December 2026 (medians from
`pnpm bench:check`; `pnpm bench` means agree within noise):

| Size | Full redraw | One tick |
| --- | --- | --- |
| 120x40 | 3.5 to 4.0 ms | 2.1 ms |
| 200x60 | 5.6 to 6.2 ms | 3.9 to 4.2 ms |

Per phase at 200x60 (mean): view 0.03 ms, planLayout 0.15 ms, rasterize 3.3 ms,
diff of one tick 0.47 ms, encoding one tick 1.0 ms. Rasterizing is the largest
share of a frame today, so it is the first place to look for speedups.

These numbers are a reference point, not a guarantee: a laptop on battery or a
CI runner can be two to three times slower. Compare runs on the same machine.
