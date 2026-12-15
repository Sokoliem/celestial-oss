import { afterEach, describe, expect, it, vi } from 'vitest';

interface RuntimeState {
  size: { cols: number; rows: number };
  writes: string[];
  inputHandler: ((data: Buffer) => void) | null;
  resizeHandler: (() => void) | null;
  rawMode: boolean;
}

function createMockTerminalState(): RuntimeState {
  return {
    size: { cols: 80, rows: 24 },
    writes: [],
    inputHandler: null,
    resizeHandler: null,
    rawMode: false,
  };
}

function createMockTerminal(state: RuntimeState) {
  return {
    enterRawMode() {
      state.rawMode = true;
    },
    exitRawMode() {
      state.rawMode = false;
    },
    write(data: string) {
      state.writes.push(data);
    },
    onInput(handler: (data: Buffer) => void) {
      state.inputHandler = handler;
    },
    offInput(handler: (data: Buffer) => void) {
      if (state.inputHandler === handler) state.inputHandler = null;
    },
    onResize(handler: () => void) {
      state.resizeHandler = handler;
    },
    offResize(handler: () => void) {
      if (state.resizeHandler === handler) state.resizeHandler = null;
    },
    getSize() {
      return state.size;
    },
  };
}

async function loadRuntime() {
  vi.resetModules();

  const state = createMockTerminalState();

  vi.doMock('../terminal.js', async () => {
    const actual = await vi.importActual<typeof import('../terminal.js')>('../terminal.js');
    return {
      ...actual,
      createTerminal: () => createMockTerminal(state),
    };
  });

  const [{ app }, { Cmd, Sub }] = await Promise.all([import('../app.js'), import('../types.js')]);

  return { state, app, Cmd, Sub };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.resetModules();
});

const ALT_SCREEN_EXIT = '\x1b[?1049l';

type Msg = { type: 'print'; text: string } | { type: 'noop' };

function printingApp(Cmd: Awaited<ReturnType<typeof loadRuntime>>['Cmd'], Sub: Awaited<ReturnType<typeof loadRuntime>>['Sub'], view?: () => unknown) {
  return {
    init: () => [0, Cmd.none<Msg>()] as [number, ReturnType<typeof Cmd.none<Msg>>],
    update: (msg: Msg, model: number) =>
      [model + 1, msg.type === 'print' ? Cmd.print<Msg>(msg.text) : Cmd.none<Msg>()] as [number, ReturnType<typeof Cmd.none<Msg>>],
    view: (view ?? (() => ({ kind: 'text' as const, content: 'live region' }))) as () => { kind: 'text'; content: string },
    subscriptions: () => Sub.none<Msg>(),
  };
}

async function settle(): Promise<void> {
  for (let i = 0; i < 5; i++) await Promise.resolve();
  await new Promise((resolve) => setTimeout(resolve, 0));
}

describe('Cmd.print / handle.print', () => {
  it('inline: writes lines above the region, reserves a fresh region and repaints it', async () => {
    const { state, app, Cmd, Sub } = await loadRuntime();
    const handle = app(printingApp(Cmd, Sub), { inline: { height: 3 } });
    state.writes.length = 0;

    handle.dispatch({ type: 'print', text: 'built 3 packages\nall green' });
    await settle();

    const out = state.writes.join('');
    const clear = out.indexOf('\x1b8\x1b[J');
    const first = out.indexOf('built 3 packages');
    const second = out.indexOf('all green');
    const reserve = out.indexOf('\n\n\n\x1b[3A\x1b7');
    expect(clear).toBeGreaterThanOrEqual(0);
    expect(first).toBeGreaterThan(clear);
    expect(second).toBeGreaterThan(first);
    expect(out.slice(first, second)).toContain('\r\n');
    expect(reserve).toBeGreaterThan(second);
    // The region is repainted in full after the print (no stale diff).
    const afterReserve = out.slice(reserve).replace(/\x1b\[[0-9;?]*[A-Za-z]|\x1b[78]/g, '');
    expect(afterReserve).toContain('liveregion');
    handle.stop();
  });

  it('inline: wraps print and repaint in one synchronized frame', async () => {
    const { state, app, Cmd, Sub } = await loadRuntime();
    const handle = app(printingApp(Cmd, Sub), { inline: { height: 2 } });
    state.writes.length = 0;
    handle.print('hello');
    const out = state.writes.join('');
    expect(out.indexOf('\x1b[?2026h')).toBeLessThan(out.indexOf('hello'));
    expect(out.lastIndexOf('\x1b[?2026l')).toBeGreaterThan(out.indexOf('\x1b7'));
    handle.stop();
  });

  it('escapes cursor movement but keeps SGR colour', async () => {
    const { state, app, Cmd, Sub } = await loadRuntime();
    const handle = app(printingApp(Cmd, Sub), { inline: { height: 2 } });
    state.writes.length = 0;
    handle.print('\x1b[31mred\x1b[0m \x1b[2J\x1b[10;10Hmoved');
    const out = state.writes.join('');
    expect(out).toContain('\x1b[31mred\x1b[0m');
    expect(out).not.toContain('\x1b[2J');
    expect(out).not.toContain('\x1b[10;10H');
    expect(out).toContain('moved');
    handle.stop();
  });

  it('fullscreen: keeps printed lines and writes them after leaving the alternate screen', async () => {
    const { state, app, Cmd, Sub } = await loadRuntime();
    const handle = app(printingApp(Cmd, Sub));
    handle.dispatch({ type: 'print', text: 'saved for later' });
    await settle();
    expect(state.writes.join('')).not.toContain('saved for later');

    handle.stop();
    const out = state.writes.join('');
    expect(out.indexOf('saved for later')).toBeGreaterThan(out.lastIndexOf(ALT_SCREEN_EXIT));
  });

  it('fullscreen: writes kept lines when the app suspends', async () => {
    const { state, app, Cmd, Sub } = await loadRuntime();
    const handle = app(printingApp(Cmd, Sub));
    handle.print('before suspend');
    handle.suspend();
    const out = state.writes.join('');
    expect(out.indexOf('before suspend')).toBeGreaterThan(out.lastIndexOf(ALT_SCREEN_EXIT));
    handle.resume();
    handle.stop();
    expect(state.writes.join('').split('before suspend')).toHaveLength(2);
  });

  it('inline: suspend erases the region; lines printed while suspended land above the region on resume', async () => {
    const { state, app, Cmd, Sub } = await loadRuntime();
    const handle = app(printingApp(Cmd, Sub), { inline: { height: 4 } });
    state.writes.length = 0;
    handle.suspend();
    expect(state.writes.join('')).toContain('\x1b8\x1b[J');

    handle.print('while away');
    expect(state.writes.join('')).not.toContain('while away');

    state.writes.length = 0;
    handle.resume();
    const out = state.writes.join('');
    expect(out.indexOf('while away')).toBeGreaterThanOrEqual(0);
    expect(out.indexOf('\n\n\n\n\x1b[4A')).toBeGreaterThan(out.indexOf('while away'));
    handle.stop();
  });

  it('defers a print made from inside view until the frame is done', async () => {
    const { state, app, Cmd, Sub } = await loadRuntime();
    let printFromView = false;
    let handleRef: { print(text: string): void } | null = null;
    const handle = app(
      printingApp(Cmd, Sub, () => {
        if (printFromView) {
          printFromView = false;
          handleRef?.print('from view');
        }
        return { kind: 'text' as const, content: 'frame' };
      }),
      { inline: { height: 2 } },
    );
    handleRef = handle;
    printFromView = true;
    handle.requestRedraw();
    expect(state.writes.join('')).not.toContain('from view');
    await settle();
    expect(state.writes.join('')).toContain('from view');
    handle.stop();
  });

  it('drops the oldest kept lines past the cap and says how many', async () => {
    const { state, app, Cmd, Sub } = await loadRuntime();
    const { MAX_QUEUED_PRINT_LINES } = await import('../app/print.js');
    const handle = app(printingApp(Cmd, Sub));
    const lines = Array.from({ length: MAX_QUEUED_PRINT_LINES + 5 }, (_, i) => `line-${i}`);
    handle.print(lines.join('\n'));
    handle.stop();
    const out = state.writes.join('');
    expect(out).toContain('[5 earlier printed lines dropped]');
    expect(out).not.toContain('line-4\r\n');
    expect(out).toContain(`line-${MAX_QUEUED_PRINT_LINES + 4}`);
  });

  it('writes straight through once the app has stopped', async () => {
    const { state, app, Cmd, Sub } = await loadRuntime();
    const handle = app(printingApp(Cmd, Sub));
    handle.stop();
    state.writes.length = 0;
    handle.print('after stop');
    expect(state.writes.join('')).toBe('after stop\x1b[0m\x1b]8;;\x1b\\\r\n');
  });
});

describe('patchConsole', () => {
  it('routes console output through print and restores console on stop', async () => {
    const { state, app, Cmd, Sub } = await loadRuntime();
    const originalLog = console.log;
    const originalError = console.error;
    const handle = app(printingApp(Cmd, Sub), { inline: { height: 2 }, patchConsole: true });
    expect(console.log).not.toBe(originalLog);

    state.writes.length = 0;
    console.log('count=%d', 42);
    console.error(new Error('boom').message);
    const out = state.writes.join('');
    expect(out).toContain('count=42');
    expect(out).toContain('boom');

    handle.stop();
    expect(console.log).toBe(originalLog);
    expect(console.error).toBe(originalError);
  });

  it('fullscreen: replays captured console output after exit', async () => {
    const { state, app, Cmd, Sub } = await loadRuntime();
    const handle = app(printingApp(Cmd, Sub), { patchConsole: true });
    console.warn('careful');
    expect(state.writes.join('')).not.toContain('careful');
    handle.stop();
    const out = state.writes.join('');
    expect(out.indexOf('careful')).toBeGreaterThan(out.lastIndexOf(ALT_SCREEN_EXIT));
  });

  it('leaves console alone by default', async () => {
    const { app, Cmd, Sub } = await loadRuntime();
    const originalLog = console.log;
    const handle = app(printingApp(Cmd, Sub));
    expect(console.log).toBe(originalLog);
    handle.stop();
  });
});
