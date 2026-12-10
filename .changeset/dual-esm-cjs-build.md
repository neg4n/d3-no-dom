---
'd3-no-dom': minor
---

Ship CommonJS next to ESM, with an `exports` map: `import` and `require('d3-no-dom')` both work, and the types come from one bundled `dist/index.d.ts`. The package is marked `sideEffects: false`, so bundlers can drop it when it is unused. Imports of files inside `dist/`, such as `d3-no-dom/dist/index.js`, are no longer available. Import from `d3-no-dom` instead.
