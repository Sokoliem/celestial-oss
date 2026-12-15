---
'@celestial-tui/nebula': patch
---

Crash recovery now restores the terminal on any direct `process.exit()` while an app is running. Hot-reload restarts from `devPlugin` exit this way, and could leave the parent terminal in SGR mouse-tracking mode.
