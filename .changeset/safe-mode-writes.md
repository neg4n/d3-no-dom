---
'd3-no-dom': patch
---

Apply writes to the `svgNode` that render functions get in safe mode, the default. Property writes such as `svgNode.id = 'chart'` were dropped. Strings written to `svgNode.innerHTML` were dropped too. They are now escaped and appear as text, as the `safe` option describes. Writes to `svgNode.outerHTML` are still ignored.
