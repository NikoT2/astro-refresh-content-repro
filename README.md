# refreshContent() during a content config reload

Minimal example for an Astro bug report.

1. `bun install`
2. `node repro.mjs during`: the call arrives while the content config is loading. The page keeps the old text.
3. `node repro.mjs after`: the same call after loading. The page is updated.
