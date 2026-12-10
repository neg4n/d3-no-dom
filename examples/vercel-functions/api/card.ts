import * as d3 from 'd3'
import { prepareSvgServerSideRenderer } from 'd3-no-dom'
import satori from 'satori'
import { drawBarChart, HEIGHT, WIDTH } from '../src/bar-chart.js'
import { barsFromRequest, CHART_SVG, imageResponse } from '../src/chart-response.js'
import { FONT_DATA, FONT_FAMILY } from '../src/font.js'
import { Linkedom } from '../src/linkedom.js'
import { parseFont, textToPaths } from '../src/text-to-paths.js'

const { render } = prepareSvgServerSideRenderer({ d3Instance: d3, domProvider: Linkedom })
const font = parseFont(FONT_DATA)

const CARD_WIDTH = 1200
const CARD_HEIGHT = 630
const CHART_HEIGHT = 460
const MAX_TITLE_LENGTH = 80

// A 1200×630 card with a title over the d3 chart, as svg. satori lays the card out with
// flexbox and embeds the chart as an image from its base64 data URL. Social networks need a
// PNG or JPEG for og:image: pass the same card to `ImageResponse` from next/og for that.
export async function GET(request: Request): Promise<Response> {
  const parsed = barsFromRequest(request)
  if (!parsed.ok) {
    return new Response(parsed.error, { status: 400 })
  }
  const title = new URL(request.url).searchParams.get('title') ?? 'Weekly signups'
  if (title.length > MAX_TITLE_LENGTH) {
    return new Response(`At most ${MAX_TITLE_LENGTH} characters of title`, { status: 400 })
  }
  // satori draws the title with FONT_DATA, but the chart is an image with <text> of its own.
  // Paths keep its labels when the card becomes a PNG, for example with @vercel/og.
  const chart = await render(
    ({ d3Selection, svgNode }) => {
      drawBarChart(d3Selection, parsed.bars)
      textToPaths(svgNode, font)
    },
    { svg: CHART_SVG, asBase64: true }
  )

  // satori takes React elements. Plain objects of the same shape work without React.
  const card = {
    type: 'div',
    props: {
      style: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 24,
        width: '100%',
        height: '100%',
        padding: 48,
        background: '#ffffff',
        color: '#0f172a',
        fontFamily: FONT_FAMILY,
      },
      children: [
        { type: 'div', props: { style: { fontSize: 48 }, children: title } },
        {
          type: 'img',
          props: { src: chart, width: (CHART_HEIGHT * WIDTH) / HEIGHT, height: CHART_HEIGHT },
        },
      ],
    },
  }
  const svg = await satori(card, {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    fonts: [{ name: FONT_FAMILY, data: FONT_DATA, weight: 400, style: 'normal' }],
  })
  return imageResponse(svg, 'image/svg+xml; charset=utf-8')
}
