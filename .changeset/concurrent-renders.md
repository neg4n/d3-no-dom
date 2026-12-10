---
'd3-no-dom': patch
---

Keep concurrent renders on one renderer apart. `d3Selection` used to select the first `<svg>` in the document, so a render that started while another was still running drew into the other render's chart. This happens when a module-level renderer serves overlapping requests, as on Vercel with Fluid compute. The `<svg>` is now also removed when the render function throws, so a failed render no longer leaks into the next one.
