---
'd3-no-dom': patch
---

Fix reads and method calls on the `svgNode` that render functions get in safe mode, the default. With jsdom 30 and later, every `render` call threw `'get outerHTML' called on an object that is not a valid instance of Element`. With linkedom, method calls such as `svgNode.setAttribute()` had no effect. Reads and method calls now go to the node itself.
