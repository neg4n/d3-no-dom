---
'd3-no-dom': patch
---

Treat a render option set to `undefined` as not passed. `{ safe: undefined }` turned safe mode off, `{ svg: undefined }` made `render` throw, and `{ svg: { width: undefined } }` wrote `width="undefined"`. Each now falls back to its default. d3-no-dom no longer depends on remeda.
