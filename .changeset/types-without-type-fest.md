---
'd3-no-dom': patch
---

Type the render options without type-fest. The type declarations of 2.1.0 imported type-fest, which was not installed with the package, so TypeScript typed the options as `any` and did not report wrong ones. The declarations now import only d3.
