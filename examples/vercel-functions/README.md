# d3-no-dom on Vercel Functions

[Vercel Functions][vercel-functions] that draw the same d3 bar chart. Three return it as SVG, one for each DOM library that d3-no-dom supports. Two more turn it into images:

| Route | Returns | Made with |
| --- | --- | --- |
| `/api/linkedom` | SVG | [linkedom][linkedom] |
| `/api/happy-dom` | SVG | [happy-dom][happy-dom] |
| `/api/jsdom` | SVG | [jsdom][jsdom] |
| `/api/png` | PNG, 1280×640 | linkedom and [resvg-js][resvg] |
| `/api/card` | SVG card, 1200×630, with a title | linkedom and [satori][satori] |

Each route takes the bars from the `data` query parameter, for example `/api/linkedom?data=Mon:12,Tue:19,Wed:7`. Without it, the chart shows a sample week. `/api/card` also takes a `title` of up to 80 characters. Input it cannot read gets a `400` response.

## Files

- `api/<library>.ts`: the SVG functions. Each creates one renderer when the module loads and answers `GET` requests. Copy the one for your DOM library.
- `api/png.ts`: renders the chart and converts it to a PNG with resvg-js.
- `api/card.ts`: places the chart under a title with satori. It converts the chart's text into paths first, so the labels also show when the card becomes a PNG.
- `src/linkedom.ts` and `src/happy-dom.ts`: the classes that give linkedom and happy-dom the shape d3-no-dom expects. jsdom needs none.
- `src/bar-chart.ts`: the d3 code that draws the chart, and the parser for `data`.
- `src/chart-response.ts`: reads the request, renders the chart and builds the response.
- `src/font.ts` and `fonts/`: [Geist][geist] Regular, which resvg-js and satori draw text with. Geist is under the SIL Open Font License in `fonts/OFL.txt`.
- `src/text-to-paths.ts`: replaces `<text>` with `<path>` outlines drawn with [opentype.js][opentype].

## Deploy

1. Import the repository in Vercel and set **Root Directory** to `examples/vercel-functions`.
2. Deploy. Vercel installs the dependencies and builds every file in `api/` as a function on Node.js 24.

Vercel installs resvg-js on Linux, with the native binary for Linux. If you run `vercel build` on macOS or Windows and upload with `vercel deploy --prebuilt`, `/api/png` gets the wrong binary and fails.

To run it locally, install the [Vercel CLI][vercel-cli], then:

```sh
cd examples/vercel-functions
npm install
vercel dev
```

Open `http://localhost:3000/api/linkedom?data=Mon:12,Tue:19,Wed:7`.

## How the tests use it

The library's test suite imports these functions and calls `GET` with a `Request`, as the Vercel Node.js runtime does. It resolves `d3-no-dom` to the library's source, so the example is checked against every change. See `test/examples.test.ts`.

[vercel-functions]: https://vercel.com/docs/functions
[vercel-cli]: https://vercel.com/docs/cli
[linkedom]: https://github.com/WebReflection/linkedom
[happy-dom]: https://github.com/capricorn86/happy-dom
[jsdom]: https://github.com/jsdom/jsdom
[resvg]: https://github.com/thx/resvg-js
[satori]: https://github.com/vercel/satori
[geist]: https://vercel.com/font
[opentype]: https://github.com/opentypejs/opentype.js
