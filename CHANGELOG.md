# d3-no-dom

## 2.2.1

### Patch Changes

- ed2692c: Update the README on npm. The install commands now start with npm, and a new Contributors section shows everyone who has contributed to the repository. The library itself is unchanged.

## 2.2.0

### Minor Changes

- fea9fc7: Ship CommonJS next to ESM, with an `exports` map: `import` and `require('d3-no-dom')` both work, and the types come from one bundled `dist/index.d.ts`. The package is marked `sideEffects: false`, so bundlers can drop it when it is unused. Imports of files inside `dist/`, such as `d3-no-dom/dist/index.js`, are no longer available. Import from `d3-no-dom` instead.
- 9c44f0c: Export the types `DomProvider`, `DomWithBody`, `D3Selection`, `PrepareSvgServerSideRender`, `PrepareSvgServerSideRenderOptions`, `SvgViewbox` and `WindowLike`, so code around `render` can be typed, for example a helper that takes a render function.

### Patch Changes

- 7445304: Encode the SVG as UTF-8 for `asBase64`. Text outside Latin-1, such as `zł`, `€` or emoji, made `render` throw, and Latin-1 letters such as `é` were written as single Latin-1 bytes, which are invalid in the UTF-8 that SVG parsers expect. Output for ASCII-only SVGs is unchanged.
- 3616a6f: Keep concurrent renders on one renderer apart. `d3Selection` used to select the first `<svg>` in the document, so a render that started while another was still running drew into the other render's chart. This happens when a module-level renderer serves overlapping requests, as on Vercel with Fluid compute. The `<svg>` is now also removed when the render function throws, so a failed render no longer leaks into the next one.
- f4bfd11: In safe mode, write strings assigned to `svgNode.innerHTML` as the node's text, exactly as given. The escaping before this also trimmed the text and removed its line breaks and indentation. d3-no-dom no longer depends on common-tags, so it installs no dependencies besides your d3.
- ce47f0b: Fix reads and method calls on the `svgNode` that render functions get in safe mode, the default. With jsdom 30 and later, every `render` call threw `'get outerHTML' called on an object that is not a valid instance of Element`. With linkedom, method calls such as `svgNode.setAttribute()` had no effect. Reads and method calls now go to the node itself.
- 62f8332: Apply writes to the `svgNode` that render functions get in safe mode, the default. Property writes such as `svgNode.id = 'chart'` were dropped. Strings written to `svgNode.innerHTML` were dropped too. They are now escaped and appear as text, as the `safe` option describes. Writes to `svgNode.outerHTML` are still ignored.
- fef2752: Declare the SVG namespace on the rendered `<svg>` (`xmlns="http://www.w3.org/2000/svg"`). DOM libraries leave it out when they serialize an element of an HTML document, so the output was not a valid SVG file: resvg rejected it, and browsers showed nothing for an `<img>` with the `asBase64` data URL. Markup returned by the render function itself is not changed.
- a84a593: Type the render options without type-fest. The type declarations of 2.1.0 imported type-fest, which was not installed with the package, so TypeScript typed the options as `any` and did not report wrong ones. The declarations now import only d3.
- 42f6afd: Treat a render option set to `undefined` as not passed. `{ safe: undefined }` turned safe mode off, `{ svg: undefined }` made `render` throw, and `{ svg: { width: undefined } }` wrote `width="undefined"`. Each now falls back to its default. d3-no-dom no longer depends on remeda.

## 2.1.0 (2024-07-16)

### Bug Fixes

* remove separate package for setting obj path ([5027640](https://github.com/neg4n/d3-no-dom/commit/50276408f11c6945dc60ede1481b9e713bdc37a3))
* typings + move utils to separate file ([ce94fd8](https://github.com/neg4n/d3-no-dom/commit/ce94fd829f36e099711929c2ddbfb58aec6d9c25))

### Features

* make dom manipulation more direct ([f22d1ca](https://github.com/neg4n/d3-no-dom/commit/f22d1caab162ee7b4368bb5d0ca07e2219c6a9e7))

## 2.0.0 (2024-07-01)

* feat!: decouple jsdom from the internal mechanisms ([f0d1029](https://github.com/neg4n/d3-no-dom/commit/f0d1029c4c5a109350e45acde3f0ccc496435473))

### Bug Fixes

* remove encodeURIComponent in converting to b64 ([297275d](https://github.com/neg4n/d3-no-dom/commit/297275d0b17017f5f7333f2ad328470b86713585))

### Features

* add ability to modify svg's viewbox ([38b633a](https://github.com/neg4n/d3-no-dom/commit/38b633acf3bbaf64fddd1ed62ff78b446a2541e4))

### BREAKING CHANGES

* From now on, the d3-no-dom does
not depend on any DOM-filling library undernath
and it is up to end user to provide such
functionality via the prepareServerSideSvgRenderer
options (`domProvider`), just like it was done
before with d3 (`d3Instance`)

## 1.0.0 (2024-06-28)

### Bug Fixes

* adjust tests to the decoupling of modules ([1c33bed](https://github.com/neg4n/d3-no-dom/commit/1c33bed2e6ee366617112c86c1505e75b42661c4))

### Features

* allow sync functions in render callback ([7759788](https://github.com/neg4n/d3-no-dom/commit/775978822fde548645a74cbc007561223dcbbdc1))
* reduce dependencies amount ([724aae7](https://github.com/neg4n/d3-no-dom/commit/724aae7a05a1a6411aa6fa17928b55da9528bca9))
* upload base source ([76d31c1](https://github.com/neg4n/d3-no-dom/commit/76d31c14f1431f319d363685b523ab4974eddf83))
