import * as d3 from 'd3'
import { prepareSvgServerSideRenderer } from 'd3-no-dom'
import { chartResponse } from '../src/chart-response.js'
import { HappyDom } from '../src/happy-dom.js'

// One renderer per function instance, created when the module loads. With Fluid compute an
// instance serves several requests at once, and every render gets its own svg element.
const { render } = prepareSvgServerSideRenderer({ d3Instance: d3, domProvider: HappyDom })

export function GET(request: Request): Promise<Response> {
  return chartResponse(request, render)
}
