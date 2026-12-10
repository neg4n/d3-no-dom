---
'd3-no-dom': patch
---

Declare the SVG namespace on the rendered `<svg>` (`xmlns="http://www.w3.org/2000/svg"`). DOM libraries leave it out when they serialize an element of an HTML document, so the output was not a valid SVG file: resvg rejected it, and browsers showed nothing for an `<img>` with the `asBase64` data URL. Markup returned by the render function itself is not changed.
