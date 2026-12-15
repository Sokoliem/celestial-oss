---
'@celestial-tui/atlas': patch
'@celestial-tui/aurora': patch
'@celestial-tui/compass': patch
'@celestial-tui/core': patch
'@celestial-tui/corona': patch
'@celestial-tui/gravity': patch
'@celestial-tui/horizon': patch
'@celestial-tui/mirage': patch
'@celestial-tui/nebula': patch
'@celestial-tui/nexus': patch
'@celestial-tui/nova': patch
'@celestial-tui/orbit': patch
'@celestial-tui/pulsar': patch
'@celestial-tui/rosetta': patch
'@celestial-tui/spectrum': patch
'@celestial-tui/stellar': patch
'@celestial-tui/test': patch
'@celestial-tui/ui': patch
'create-celestial': patch
---

Move every preview package to the `@celestial-tui` npm scope. The `@celestial` scope on npm belongs to another account, so the preview line publishes as `@celestial-tui/core`, `@celestial-tui/ui` and so on. Replace `@celestial/*` imports and dependencies with `@celestial-tui/*`; nothing else changes. `create-celestial` keeps its name and its templates now depend on the new scope.
