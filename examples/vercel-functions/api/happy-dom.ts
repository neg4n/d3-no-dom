import * as d3 from 'd3'
import { prepareSvgServerSideRenderer } from 'd3-no-dom'
import { chartResponse } from '../src/chart-response.js'
import { HappyDom } from '../src/happy-dom.js'

const { render } = prepareSvgServerSideRenderer({ d3Instance: d3, domProvider: HappyDom })

export function GET(request: Request): Promise<Response> {
  return chartResponse(request, render)
}
