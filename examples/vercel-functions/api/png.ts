import { Resvg } from '@resvg/resvg-js'
import * as d3 from 'd3'
import { prepareSvgServerSideRenderer } from 'd3-no-dom'
import { barsFromRequest, imageResponse, renderBarChart } from '../src/chart-response.js'
import { FONT_FAMILY, FONT_PATH } from '../src/font.js'
import { Linkedom } from '../src/linkedom.js'

const { render } = prepareSvgServerSideRenderer({ d3Instance: d3, domProvider: Linkedom })

// The d3 chart as a PNG at twice its size: resvg-js turns the svg markup into pixels.
export async function GET(request: Request): Promise<Response> {
  const parsed = barsFromRequest(request)
  if (!parsed.ok) {
    return new Response(parsed.error, { status: 400 })
  }
  const svg = await renderBarChart(render, parsed.bars)
  const png = new Resvg(svg, {
    fitTo: { mode: 'zoom', value: 2 },
    font: {
      // The chart asks for `system-ui, sans-serif`. Without loadSystemFonts: false and a font
      // file, resvg depends on the fonts of the machine and draws no text where there are none.
      loadSystemFonts: false,
      fontFiles: [FONT_PATH],
      defaultFontFamily: FONT_FAMILY,
      sansSerifFamily: FONT_FAMILY,
    },
  })
    .render()
    .asPng()
  return imageResponse(new Uint8Array(png), 'image/png')
}
