# d3-no-dom on Vercel Functions

Three [Vercel Functions][vercel-functions] that draw the same d3 bar chart as an SVG image, one for each DOM library that d3-no-dom supports:

| Route | DOM library |
| --- | --- |
| `/api/linkedom` | [linkedom][linkedom] |
| `/api/happy-dom` | [happy-dom][happy-dom] |
| `/api/jsdom` | [jsdom][jsdom] |

Each route takes the bars from the `data` query parameter, for example `/api/linkedom?data=Mon:12,Tue:19,Wed:7`. Without it, the chart shows a sample week. Data it cannot read gets a `400` response.

## Files

- `api/<library>.ts`: the function. It creates one renderer when the module loads and answers `GET` requests. Copy the one for your DOM library.
- `src/linkedom.ts` and `src/happy-dom.ts`: the classes that give linkedom and happy-dom the shape d3-no-dom expects. jsdom needs none.
- `src/bar-chart.ts`: the d3 code that draws the chart, and the parser for `data`.
- `src/chart-response.ts`: turns a request into an SVG response.

## Deploy

1. Import the repository in Vercel and set **Root Directory** to `examples/vercel-functions`.
2. Deploy. Vercel installs the dependencies and builds every file in `api/` as a function on Node.js 24.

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
