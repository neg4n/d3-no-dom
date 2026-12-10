---
'd3-no-dom': patch
---

Encode the SVG as UTF-8 for `asBase64`. Text outside Latin-1, such as `zł`, `€` or emoji, made `render` throw, and Latin-1 letters such as `é` were written as single Latin-1 bytes, which are invalid in the UTF-8 that SVG parsers expect. Output for ASCII-only SVGs is unchanged.
