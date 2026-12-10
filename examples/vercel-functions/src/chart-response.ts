import type {
  DomWithBody,
  PrepareSvgServerSideRender,
  PrepareSvgServerSideRenderOptions,
} from 'd3-no-dom'
import { drawBarChart, HEIGHT, parseBars, WIDTH } from './bar-chart.js'

type Render<T extends DomWithBody> = (
  fn: PrepareSvgServerSideRender<T>,
  options?: PrepareSvgServerSideRenderOptions
) => Promise<string>

// Turns a request for /api/<dom-library>?data=Mon:12,Tue:19 into an svg response.
export async function chartResponse<T extends DomWithBody>(
  request: Request,
  render: Render<T>
): Promise<Response> {
  const parsed = parseBars(new URL(request.url).searchParams.get('data'))
  if (!parsed.ok) {
    return new Response(parsed.error, { status: 400 })
  }
  const svg = await render(({ d3Selection }) => drawBarChart(d3Selection, parsed.bars), {
    svg: { width: WIDTH, height: HEIGHT, viewBox: `0 0 ${WIDTH} ${HEIGHT}` },
  })
  return new Response(svg, {
    headers: {
      'content-type': 'image/svg+xml; charset=utf-8',
      'cache-control': 'public, max-age=0, s-maxage=86400',
    },
  })
}
