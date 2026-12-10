# d3-no-dom

<!-- promat:spec:badges top
config|style=flat-square
npm-downloads|package=d3-no-dom|period=year
github-license|owner=neg4n|repo=d3-no-dom
static|label=d3|message=v7|href=https://d3js.org
-->
<!-- promat:begin:badges top -->
<!-- promat:end:badges top -->

Render [d3][d3] charts to SVG on the server, where there is no browser DOM: in [Vercel Functions][vercel-functions], API routes, and scripts. You bring d3 and a DOM library ([linkedom][linkedom], [happy-dom][happy-dom] or [jsdom][jsdom]). d3-no-dom gives your d3 code an `<svg>` to draw into and returns the markup.

- Use all of d3, including selections, joins, scales and axes, unchanged.
- Render functions can be async, so you can fetch data while you draw.
- Return the SVG as markup or as a base64 data URL, for example for [satori][satori] or an `<img>` tag.
- Reuse one renderer across concurrent requests. Every render gets its own `<svg>`.
- Escape markup written through `svgNode.innerHTML` by default.
- Ships ESM, CommonJS and TypeScript types.

## Install

```sh
pnpm add d3-no-dom d3 linkedom
# or
npm i d3-no-dom d3 linkedom
```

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

`options`, all optional:

| Option | Default | Description |
| --- | --- | --- |
| `svg.width` | `100` | The `width` attribute. |
| `svg.height` | `100` | The `height` attribute. |
| `svg.viewBox` | `'0 0 100 100'` | The `viewBox` attribute: four numbers, separated by spaces or commas. |
| `safe` | `true` | Escapes strings written to `svgNode.innerHTML`, so markup appears as text, and ignores writes to `svgNode.outerHTML`. Other reads, writes and method calls on `svgNode` work as usual. `d3Selection` is not filtered. |
| `asBase64` | `false` | Resolves to a `data:image/svg+xml;base64,` URL of the UTF-8 encoded SVG instead of markup. |

The package also exports the types `DomProvider`, `DomWithBody`, `D3Selection`, `PrepareSvgServerSideRender`, `PrepareSvgServerSideRenderOptions`, `SvgViewbox` and `WindowLike`.

## Other runtimes

d3-no-dom only needs the JavaScript built-ins plus `btoa` and `TextEncoder` for `asBase64`, so it runs wherever your DOM library runs. On [Cloudflare Workers][cfworkers], use linkedom: jsdom and happy-dom depend on Node.js modules and need the `nodejs_compat` flag at least.

## Contributing

All contributions are welcome! See [CONTRIBUTING.md](CONTRIBUTING.md) for the workflow and how releases are made.

## License

<!-- promat:spec:license legal
config|license=MIT|holder="Igor Klepacki a.k.a \"neg4n\""|since=2024
-->
<!-- promat:begin:license legal -->

Released under the [MIT](LICENSE) license. Copyright © 2024–2026 Igor Klepacki a.k.a "neg4n".

<!-- promat:end:license legal -->

[d3]: https://d3js.org/
[linkedom]: https://github.com/WebReflection/linkedom
[happy-dom]: https://github.com/capricorn86/happy-dom
[jsdom]: https://github.com/jsdom/jsdom
[vercel-functions]: https://vercel.com/docs/functions
[fluid-compute]: https://vercel.com/docs/fluid-compute
[cfworkers]: https://workers.cloudflare.com/
[satori]: https://github.com/vercel/satori
