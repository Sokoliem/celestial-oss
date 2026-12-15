import { format } from 'node:util';
import { sanitizeTerminalText } from '@celestial-tui/corona';
import { ansi } from '../terminal.js';
import type { RuntimeContext } from './runtime-context.js';

/** Most lines kept while output cannot reach the screen (fullscreen or suspended). */
export const MAX_QUEUED_PRINT_LINES = 10_000;

const RESET_LINE = '\x1b[0m\x1b]8;;\x1b\\';
const CONSOLE_METHODS = ['log', 'info', 'warn', 'error', 'debug'] as const;

/**
 * Split printed text into terminal-safe lines. SGR colour and safe OSC 8 links
 * survive; cursor movement and other controls are escaped so printed output can
 * never move the cursor into the live region.
 */
export function toPrintLines(text: string): string[] {
  return text
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => sanitizeTerminalText(line.replace(/\t/g, '    ')));
}

export function installPrint<Model, M>(ctx: RuntimeContext<Model, M>): void {
  let deferred: string[] = [];
  let deferredScheduled = false;
  let droppedLines = 0;

  function enqueue(lines: readonly string[]): void {
    for (const line of lines) ctx.printQueue.push(line);
    const overflow = ctx.printQueue.length - MAX_QUEUED_PRINT_LINES;
    if (overflow > 0) {
      ctx.printQueue.splice(0, overflow);
      droppedLines += overflow;
    }
  }

  function linesToOutput(lines: readonly string[]): string {
    let output = '';
    for (const line of lines) output += `${line}${RESET_LINE}\r\n`;
    return output;
  }

  ctx.takeQueuedPrintOutput = (): string => {
    if (ctx.printQueue.length === 0 && droppedLines === 0) return '';
    const lines = droppedLines > 0 ? [`[${droppedLines} earlier printed lines dropped]`, ...ctx.printQueue] : ctx.printQueue;
    const output = linesToOutput(lines);
    ctx.printQueue = [];
    droppedLines = 0;
    return output;
  };

  /**
   * Inline mode: clear the live region, write the lines where it started, reserve
   * a fresh region below them and repaint it, all inside one synchronized frame.
   */
  function printAboveInline(lines: readonly string[]): void {
    const height = ctx.inlineHeight;
    let output = ctx.useSyncOutput ? ansi.syncOutput.begin : '';
    output += '\x1b8\x1b[J';
    output += linesToOutput(lines);
    output += `${'\n'.repeat(height)}\x1b[${height}A\x1b7`;
    ctx.terminal.write(output);
    ctx.cancelScheduledRender();
    ctx.prevGrid = null;
    ctx.resetCompositorState();
    try {
      ctx.render();
    } finally {
      if (ctx.useSyncOutput) ctx.terminal.write(ansi.syncOutput.end);
    }
  }

  function flushDeferred(): void {
    deferredScheduled = false;
    const lines = deferred;
    deferred = [];
    if (lines.length > 0) ctx.print(lines.join('\n'));
  }

  ctx.print = (text: string): void => {
    const lines = toPrintLines(text);
    if (!ctx.running && !ctx.terminalSessionActive) {
      // The app has stopped and the terminal is back to normal: write straight through.
      ctx.terminal.write(linesToOutput(lines));
      return;
    }
    if (!ctx.inlineMode || ctx.suspended || !ctx.terminalSessionActive) {
      enqueue(lines);
      return;
    }
    if (ctx.isRendering) {
      // Printing from inside view() or a render hook: finish the frame first.
      deferred.push(...lines);
      if (!deferredScheduled) {
        deferredScheduled = true;
        queueMicrotask(flushDeferred);
      }
      return;
    }
    printAboveInline(lines);
  };

  ctx.patchConsole = (): void => {
    if (ctx.restoreConsole || typeof console === 'undefined') return;
    const target = console as unknown as Record<string, (...args: unknown[]) => void>;
    const originals = new Map<string, (...args: unknown[]) => void>();
    let depth = 0;
    for (const method of CONSOLE_METHODS) {
      const original = target[method];
      if (typeof original !== 'function') continue;
      originals.set(method, original);
      target[method] = (...args: unknown[]): void => {
        // A console call made while printing (e.g. from view() during the repaint)
        // is deferred by print itself; the depth guard only stops runaway recursion.
        if (depth > 2) {
          original.apply(console, args);
          return;
        }
        depth++;
        try {
          ctx.print(format(...args));
        } catch {
          original.apply(console, args);
        } finally {
          depth--;
        }
      };
    }
    ctx.restoreConsole = (): void => {
      for (const [method, original] of originals) target[method] = original;
      ctx.restoreConsole = null;
    };
  };
}
