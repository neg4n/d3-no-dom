# d3-no-dom

<!-- promat:spec:badges top
config|style=flat-square
npm-downloads|package=d3-no-dom|period=year
github-license|repository=neg4n/d3-no-dom
static|label=d3|message=v7|href=https://d3js.org
-->
<!-- promat:begin:badges top -->

<a href="https://www.npmjs.com/package/d3-no-dom"><picture><source media="(prefers-color-scheme: light)" srcset="https://img.shields.io/npm/dy/d3-no-dom?style=flat-square&color=f5f5f5&labelColor=e5e5e5" /><source media="(prefers-color-scheme: dark)" srcset="https://img.shields.io/npm/dy/d3-no-dom?style=flat-square&color=111111&labelColor=050505" /><img alt="Yearly npm downloads for the d3-no-dom library" src="https://img.shields.io/npm/dy/d3-no-dom?style=flat-square&color=111111&labelColor=050505" /></picture></a> <a href="https://github.com/neg4n/d3-no-dom/blob/HEAD/LICENSE"><picture><source media="(prefers-color-scheme: light)" srcset="https://img.shields.io/github/license/neg4n/d3-no-dom?style=flat-square&color=f5f5f5&labelColor=e5e5e5&label=license&logo=github&logoColor=111111" /><source media="(prefers-color-scheme: dark)" srcset="https://img.shields.io/github/license/neg4n/d3-no-dom?style=flat-square&color=111111&labelColor=050505&label=license&logo=github&logoColor=f5f5f5" /><img alt="License information for neg4n/d3-no-dom" src="https://img.shields.io/github/license/neg4n/d3-no-dom?style=flat-square&color=111111&labelColor=050505&label=license&logo=github&logoColor=f5f5f5" /></picture></a> <a href="https://d3js.org"><picture><source media="(prefers-color-scheme: light)" srcset="https://img.shields.io/badge/d3-v7-111111?style=flat-square&color=f5f5f5&labelColor=e5e5e5&label=d3&message=v7" /><source media="(prefers-color-scheme: dark)" srcset="https://img.shields.io/badge/d3-v7-111111?style=flat-square&color=111111&labelColor=050505&label=d3&message=v7" /><img alt="d3: v7" src="https://img.shields.io/badge/d3-v7-111111?style=flat-square&color=111111&labelColor=050505&label=d3&message=v7" /></picture></a>

<!-- promat:end:badges top -->

Render [d3][d3] charts to SVG on the server, where there is no browser DOM: in [Vercel Functions][vercel-functions], API routes, and scripts. You bring d3 and a DOM library ([linkedom][linkedom], [happy-dom][happy-dom] or [jsdom][jsdom]). d3-no-dom gives your d3 code an `<svg>` to draw into and returns the markup.

- Use all of d3, including selections, joins, scales and axes, unchanged.
- Render functions can be async, so you can fetch data while you draw.
- Return the SVG as markup or as a base64 data URL, for example for an `<img>` tag.
- Turn charts into PNGs with [resvg][resvg], or place them in [satori][satori] and [`next/og`][next-og] layouts. See [Render a chart as an image](#render-a-chart-as-an-image).
- Reuse one renderer across concurrent requests. Every render gets its own `<svg>`.
- Escape markup written through `svgNode.innerHTML` by default.
- Ships ESM, CommonJS and TypeScript types, with no dependencies of its own.

## Installation

<!-- promat:spec:install install
config|from=package.json|packages="d3 linkedom"
-->
<!-- promat:begin:install install -->

```sh
npm install d3-no-dom d3 linkedom
```

<details>
<summary>pnpm, yarn, bun</summary>

```sh
pnpm add d3-no-dom d3 linkedom
```

```sh
yarn add d3-no-dom d3 linkedom
```

```sh
bun add d3-no-dom d3 linkedom
```

</details>

<!-- promat:end:install install -->

Pick one DOM library. All three are tested with every release, and the [Vercel example](examples/vercel-functions) has a function for each:

| DOM library | Use it when | Size of the Vercel Function |
| --- | --- | --- |
| [`linkedom`][linkedom] | You render charts and want the smallest function. Recommended. | 2.7 MB |
| [`happy-dom`][happy-dom] | You want a fuller DOM than linkedom without jsdom's size. | 4.2 MB |
| [`jsdom`][jsdom] | You need the most complete, standards-following DOM. | 11.5 MB |

The sizes are the unzipped functions that `vercel build` produced for the example. Each includes d3 and d3-no-dom.

## Render a chart in a Vercel Function

1. Create the renderer once, at module level. With [Fluid compute][fluid-compute], one function instance serves several requests at the same time, and the renderer keeps their SVGs apart.

   ```ts
   // api/chart.ts
   import * as d3 from 'd3'
   import { prepareSvgServerSideRenderer } from 'd3-no-dom'
   import { parseHTML } from 'linkedom'

   class Linkedom {
     window: { document: Document }

     constructor(html: string) {
       const { document, window } = parseHTML(html)
       this.window = { document }
       Object.assign(this.window, window)
     }
   }

   const { render } = prepareSvgServerSideRenderer({ d3Instance: d3, domProvider: Linkedom })
   ```

2. Draw with `d3Selection` and return the markup from the handler:

   ```ts
   export async function GET(request: Request): Promise<Response> {
     const values = [12, 19, 7, 15, 22]

     const svg = await render(
       ({ d3Selection }) => {
         d3Selection
           .selectAll('rect')
           .data(values)
           .join('rect')
           .attr('x', (_, i) => i * 40)
           .attr('y', value => 100 - value * 4)
           .attr('width', 30)
           .attr('height', value => value * 4)
       },
       { svg: { width: 200, height: 100, viewBox: '0 0 200 100' } }
     )

     return new Response(svg, { headers: { 'content-type': 'image/svg+xml; charset=utf-8' } })
   }
   ```

The [Vercel example](examples/vercel-functions) is a complete project: a bar chart with axes, query-string input, and one function each for linkedom, happy-dom and jsdom.

## Render a chart as an image

d3-no-dom returns SVG. Where you need pixels, or a chart inside a larger layout, add one of these:

| You want | Add | Output |
| --- | --- | --- |
| The chart as a PNG | [resvg-js][resvg] | PNG |
| The chart inside a layout with text, such as a title | [satori][satori] | SVG |
| That layout as a PNG, for example for `og:image` | [`next/og`][next-og] in Next.js | PNG |

The three tools do different jobs. satori lays out HTML and CSS and writes SVG. It draws no pixels. resvg turns SVG into pixels and does no layout. `next/og` and [`@vercel/og`][vercel-og] combine the two: satori for layout and the WebAssembly build of resvg for the PNG. If you use one of them, you don't need resvg-js too.

A Vercel Function has almost no system fonts. Text that renders on your machine can be missing after you deploy, so give these tools the font files to draw with. They read TTF and OTF, not WOFF2. The [Vercel example](examples/vercel-functions) uses [Geist][geist] from `fonts/`.

### Turn a chart into a PNG with resvg-js

Render the SVG, then pass it to `Resvg` with your font. `sansSerifFamily` makes the font answer for `sans-serif`, the family d3 axes use.

```ts
import { fileURLToPath } from 'node:url'
import { Resvg } from '@resvg/resvg-js'

// A path built from import.meta.url tells Vercel to include the font in the function.
const fontFile = fileURLToPath(new URL('../fonts/Geist-Regular.ttf', import.meta.url))

const svg = await render(drawChart, { svg: { width: 640, height: 320, viewBox: '0 0 640 320' } })
const png = new Resvg(svg, {
  fitTo: { mode: 'zoom', value: 2 },
  font: {
    loadSystemFonts: false,
    fontFiles: [fontFile],
    defaultFontFamily: 'Geist',
    sansSerifFamily: 'Geist',
  },
})
  .render()
  .asPng()

return new Response(new Uint8Array(png), { headers: { 'content-type': 'image/png' } })
```

resvg-js installs a native binary for the platform that runs `npm install`. When Vercel builds your project, that is Linux. If you run `vercel build` on macOS or Windows and upload the result with `vercel deploy --prebuilt`, the function gets the binary for your machine instead and fails. In that case, use [`@resvg/resvg-wasm`][resvg-wasm], which runs everywhere. [`api/png.ts`](examples/vercel-functions/api/png.ts) is the complete function.

### Place a chart in a satori layout

Render the chart with `asBase64: true` and use the data URL as the `src` of an `<img>`:

```tsx
import satori from 'satori'

const chart = await render(drawChart, {
  svg: { width: 640, height: 320, viewBox: '0 0 640 320' },
  asBase64: true,
})

const svg = await satori(
  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
    <div style={{ fontSize: 48 }}>Weekly signups</div>
    <img src={chart} width={920} height={460} />
  </div>,
  { width: 1200, height: 630, fonts: [{ name: 'Geist', data: geist, weight: 400, style: 'normal' }] }
)
```

satori draws its own text, such as the title, with the fonts you pass. The chart is an image, so its `<text>` is drawn later, by whatever displays the result. A browser uses its own fonts. `next/og` uses resvg, which on a Vercel Function finds no fonts for the chart and draws it without labels. To make labels independent of fonts, convert the chart's `<text>` into `<path>` outlines before you return:

```ts
const chart = await render(
  ({ d3Selection, svgNode }) => {
    drawChart({ d3Selection })
    textToPaths(svgNode, font)
  },
  { svg: { width: 640, height: 320, viewBox: '0 0 640 320' }, asBase64: true }
)
```

`textToPaths` is in [`src/text-to-paths.ts`](examples/vercel-functions/src/text-to-paths.ts) of the Vercel example. It draws the glyphs with [opentype.js][opentype] and supports what d3 axes and labels use: one line of text per `<text>`, and lengths in `px` or `em`. It throws on `<tspan>`, `letter-spacing` and other units instead of drawing them wrong. Copy it into your project. [`api/card.ts`](examples/vercel-functions/api/card.ts) is the complete function. It uses no React, because satori also takes plain objects in the shape of React elements.

### Make an Open Graph image with next/og

In Next.js, return an `ImageResponse` from a route handler. It lays out the JSX with satori and responds with a PNG. Convert the chart's text into paths, as in the previous section.

```tsx
// app/og/route.tsx
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'

export async function GET() {
  const geist = await readFile(join(process.cwd(), 'fonts/Geist-Regular.ttf'))
  const font = parseFont(geist)
  const chart = await render(
    ({ d3Selection, svgNode }) => {
      drawChart({ d3Selection })
      textToPaths(svgNode, font)
    },
    { svg: { width: 640, height: 320, viewBox: '0 0 640 320' }, asBase64: true }
  )

  return new ImageResponse(
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 24,
        width: '100%',
        height: '100%',
        background: 'white',
      }}
    >
      <div style={{ fontSize: 48 }}>Weekly signups</div>
      <img src={chart} width={920} height={460} />
    </div>,
    { width: 1200, height: 630, fonts: [{ name: 'Geist', data: geist, weight: 400, style: 'normal' }] }
  )
}
```

Outside Next.js, the same `ImageResponse` comes from `@vercel/og`. Version 1.0.3 fails to load in Node.js ES modules ([vercel/satori#971][og-971]). Until a fixed version is out, use `next/og` in Next.js, or satori and resvg-js on their own.

## Connect a DOM library

`prepareSvgServerSideRenderer` creates its DOM with `new domProvider(html)` and reads `window.document` from the result. jsdom's `JSDOM` class has that shape already. linkedom and happy-dom need a small class.

- **linkedom**: use the `Linkedom` class from [Render a chart in a Vercel Function](#render-a-chart-in-a-vercel-function).
- **happy-dom**: happy-dom ships its own DOM types instead of TypeScript's `lib.dom` types, so the class types the document once.

  ```ts
  import { Window } from 'happy-dom'

  class HappyDom {
    window: { document: Document }

    constructor(html: string) {
      const window = new Window()
      window.document.write(html)
      this.window = { document: window.document as unknown as Document }
    }
  }
  ```

- **jsdom**: pass the class itself.

  ```ts
  import { JSDOM } from 'jsdom'

  const { render } = prepareSvgServerSideRenderer({ d3Instance: d3, domProvider: JSDOM })
  ```

## API

### `prepareSvgServerSideRenderer({ d3Instance, domProvider })`

Creates one DOM and returns `{ render }`.

| Parameter | Type | Description |
| --- | --- | --- |
| `d3Instance` | `typeof import('d3')` | Your d3 import, for example `import * as d3 from 'd3'`. |
| `domProvider` | `new (html: string) => { window: { document: Document } }` | A class that builds a DOM from an HTML string. |

### `render(fn, options?)`

Creates an `<svg>`, calls `fn`, removes the `<svg>` again, and resolves to its markup. `fn` can be async. If `fn` returns a string, `render` resolves to that string instead. If `fn` throws, `render` rejects with the same error.

`fn` receives:

| Field | Type | Description |
| --- | --- | --- |
| `d3Selection` | `d3.Selection<SVGSVGElement, unknown, null, undefined>` | The `<svg>`, selected with d3. |
| `svgNode` | `SVGSVGElement` | The `<svg>` node. In safe mode, writes to it are filtered (see `safe`). |
| `currentDom` | your `domProvider` instance | The whole DOM. |

`options`, all optional. An option that is missing or set to `undefined` gets its default:

| Option | Default | Description |
| --- | --- | --- |
| `svg.width` | `100` | The `width` attribute. |
| `svg.height` | `100` | The `height` attribute. |
| `svg.viewBox` | `'0 0 100 100'` | The `viewBox` attribute: four numbers, separated by spaces or commas. |
| `safe` | `true` | Writes strings assigned to `svgNode.innerHTML` as text, so markup in them is not parsed, and ignores writes to `svgNode.outerHTML`. Other reads, writes and method calls on `svgNode` work as usual. `d3Selection` is not filtered. |
| `asBase64` | `false` | Resolves to a `data:image/svg+xml;base64,` URL of the UTF-8 encoded SVG instead of markup. |

The package also exports the types `DomProvider`, `DomWithBody`, `D3Selection`, `PrepareSvgServerSideRender`, `PrepareSvgServerSideRenderOptions`, `SvgViewbox` and `WindowLike`.

## Other runtimes

d3-no-dom only needs the JavaScript built-ins plus `btoa` and `TextEncoder` for `asBase64`, so it runs wherever your DOM library runs. On [Cloudflare Workers][cfworkers], use linkedom: jsdom and happy-dom depend on Node.js modules and need the `nodejs_compat` flag at least.

## Contributing

All contributions are welcome! See [CONTRIBUTING.md](CONTRIBUTING.md) for the workflow and how releases are made.

## Contributors

<!-- promat:spec:contributors people
config|repository=neg4n/d3-no-dom
-->
<!-- promat:begin:contributors people -->

[![Contributors to neg4n/d3-no-dom](https://contrib.rocks/image?repo=neg4n%2Fd3-no-dom)](https://github.com/neg4n/d3-no-dom/graphs/contributors)

<!-- promat:end:contributors people -->

## License

<!-- promat:spec:license legal
config|license=MIT|holder="Igor Klepacki, trading as Enfour Digital"|since=2024
-->
<!-- promat:begin:license legal -->

Released under the [MIT](LICENSE) license. Copyright © 2024–2026 Igor Klepacki, trading as Enfour Digital.

<!-- promat:end:license legal -->

[d3]: https://d3js.org/
[linkedom]: https://github.com/WebReflection/linkedom
[happy-dom]: https://github.com/capricorn86/happy-dom
[jsdom]: https://github.com/jsdom/jsdom
[vercel-functions]: https://vercel.com/docs/functions
[fluid-compute]: https://vercel.com/docs/fluid-compute
[cfworkers]: https://workers.cloudflare.com/
[satori]: https://github.com/vercel/satori
[resvg]: https://github.com/thx/resvg-js
[resvg-wasm]: https://www.npmjs.com/package/@resvg/resvg-wasm
[next-og]: https://nextjs.org/docs/app/api-reference/functions/image-response
[vercel-og]: https://vercel.com/docs/og-image-generation
[og-971]: https://github.com/vercel/satori/issues/971
[geist]: https://vercel.com/font
[opentype]: https://github.com/opentypejs/opentype.js
