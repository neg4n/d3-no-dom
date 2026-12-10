import type {
  DomWithBody,
  PrepareSvgServerSideRender,
  PrepareSvgServerSideRenderOptions,
} from 'd3-no-dom'
import { drawBarChart, HEIGHT, parseBars, WIDTH } from './bar-chart.js'
import type { Bar, BarsResult } from './bar-chart.js'

type Render<T extends DomWithBody> = (
  fn: PrepareSvgServerSideRender<T>,
  options?: PrepareSvgServerSideRenderOptions
) => Promise<string>

// Reads the bars from `?data=Mon:12,Tue:19` in the request URL.
export function barsFromRequest(request: Request): BarsResult {
  return parseBars(new URL(request.url).searchParams.get('data'))
}

// The svg options for the bar chart's size.
export const CHART_SVG = {
  width: WIDTH,
  height: HEIGHT,
  viewBox: `0 0 ${WIDTH} ${HEIGHT}`,
} satisfies PrepareSvgServerSideRenderOptions['svg']

// Draws the bar chart and resolves to its svg markup.
export function renderBarChart<T extends DomWithBody>(
  render: Render<T>,
  bars: readonly Bar[]
): Promise<string> {
  return render(({ d3Selection }) => drawBarChart(d3Selection, bars), { svg: CHART_SVG })
}

export function imageResponse(
  body: string | Uint8Array<ArrayBuffer>,
  contentType: string
): Response {
  return new Response(body, {
    headers: {
      'content-type': contentType,
      'cache-control': 'public, max-age=0, s-maxage=86400',
    },
  })
}

// Turns a request for /api/<dom-library>?data=Mon:12,Tue:19 into an svg response.
export async function chartResponse<T extends DomWithBody>(
  request: Request,
  render: Render<T>
): Promise<Response> {
  const parsed = barsFromRequest(request)
  if (!parsed.ok) {
    return new Response(parsed.error, { status: 400 })
  }
  const svg = await renderBarChart(render, parsed.bars)
  return imageResponse(svg, 'image/svg+xml; charset=utf-8')
}
