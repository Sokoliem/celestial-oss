---
'@celestial-tui/nebula': minor
'@celestial-tui/ui': patch
---

Add `Cmd.print(text)`, `handle.print(text)` and the `patchConsole` app option, and fix inline mode drawing at the top of the screen.

- **Print above the app.** In inline mode, printed lines appear above the live region and stay in scrollback while the region keeps redrawing below them. In fullscreen mode they are kept (up to 10,000 lines) and written to the normal screen when the app suspends or exits. Colour and safe OSC 8 links are kept; cursor movement is escaped.
- **`patchConsole: true`** routes `console.log`, `info`, `warn`, `error` and `debug` through the same path while the app runs, and restores them on shutdown.
- **Inline rendering fix.** Inline frames used absolute cursor positions, so a region opened below existing output was drawn over the top rows of the screen instead. Frames now position relative to the region's saved top-left cell. Suspend erases the region and resume reserves it again below whatever was written in between; exit leaves the last frame in scrollback with the cursor on the next line. `inlinePrompt` in `@celestial-tui/ui` gets the fix with no code change.
