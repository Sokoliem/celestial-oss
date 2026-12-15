/**
 * Shared scenes for the render benchmarks and the render budget check.
 *
 * The dashboard is shaped like a real app frame: a bordered header, a focusable
 * sidebar list, a scrolling log of styled lines and a status footer. One "tick"
 * changes the selection, appends a log line and updates the footer clock, which
 * is the kind of small change most frames carry.
 */
import type { TerminalBackend } from '../terminal.js';
import type { VNode } from '../vdom.js';

const ROUNDED = {
  topLeft: '╭',
  top: '─',
  topRight: '╮',
  left: '│',
  right: '│',
  bottomLeft: '╰',
  bottom: '─',
  bottomRight: '╯',
};

const FG = ['\x1b[36m', '\x1b[32m', '\x1b[33m', '\x1b[35m', '\x1b[90m'];
const LEVELS = ['info ', 'ok   ', 'warn ', 'debug', 'trace'];

function text(content: string, style?: Record<string, unknown>): VNode {
  return { kind: 'text', content, style } as VNode;
}

function column(children: VNode[]): VNode {
  return { kind: 'column', children } as VNode;
}

function row(children: VNode[]): VNode {
  return { kind: 'row', children } as VNode;
}

function box(child: VNode, options: { width?: number; height?: number; border?: boolean } = {}): VNode {
  return {
    kind: 'box',
    children: [child],
    border: options.border === false ? undefined : ROUNDED,
    style: { borderFg: '\x1b[90m' },
    width: options.width,
    height: options.height,
  } as VNode;
}

export interface DashboardModel {
  tick: number;
  selected: number;
  items: number;
  logLines: number;
}

export function initialDashboard(): DashboardModel {
  return { tick: 0, selected: 0, items: 40, logLines: 80 };
}

export function nextDashboard(model: DashboardModel): DashboardModel {
  return { ...model, tick: model.tick + 1, selected: (model.selected + 1) % model.items };
}

export function dashboardView(model: DashboardModel): VNode {
  const sidebar = column(
    Array.from({ length: model.items }, (_, i) =>
      text(`${i === model.selected ? '›' : ' '} service-${String(i).padStart(2, '0')}  ${i % 7 === 0 ? 'degraded' : 'healthy'}`, {
        fg: i === model.selected ? '\x1b[97m' : FG[i % FG.length],
        bold: i === model.selected,
        reverse: i === model.selected,
      }),
    ),
  );
  const firstLine = model.tick;
  const log = column(
    Array.from({ length: model.logLines }, (_, i) => {
      const n = firstLine + i;
      return text(`${String(n).padStart(6, '0')} ${LEVELS[n % LEVELS.length]} request ${n * 7919} served in ${(n * 37) % 900}ms from edge-${n % 12}`, {
        fg: FG[n % FG.length],
        dim: n % LEVELS.length === 4,
      });
    }),
  );
  return column([
    box(text(`Celestial benchmark dashboard   frame ${model.tick}`, { bold: true, fg: '\x1b[96m' })),
    row([box(sidebar, { width: 34 }), box(log)]),
    text(` ${model.items} services  |  selected service-${String(model.selected).padStart(2, '0')}  |  t+${model.tick}s`, {
      reverse: true,
    }),
  ]);
}

/** A terminal backend that swallows output, so benchmarks measure Celestial and not a TTY. */
export function createNullTerminal(cols: number, rows: number): TerminalBackend & { bytes: number } {
  const terminal = {
    bytes: 0,
    enterRawMode() {},
    exitRawMode() {},
    write(data: string) {
      terminal.bytes += data.length;
    },
    onInput() {},
    offInput() {},
    onResize() {},
    offResize() {},
    getSize() {
      return { cols, rows };
    },
  };
  return terminal;
}

export const BENCH_SIZES = [
  { name: '120x40', cols: 120, rows: 40 },
  { name: '200x60', cols: 200, rows: 60 },
] as const;
