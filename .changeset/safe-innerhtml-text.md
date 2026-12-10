---
'd3-no-dom': patch
---

In safe mode, write strings assigned to `svgNode.innerHTML` as the node's text, exactly as given. The escaping before this also trimmed the text and removed its line breaks and indentation. d3-no-dom no longer depends on common-tags, so it installs no dependencies besides your d3.
