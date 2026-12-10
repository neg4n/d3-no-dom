import * as d3 from 'd3'
import { prepareSvgServerSideRenderer } from 'd3-no-dom'
import { chartResponse } from '../src/chart-response.js'
import { Linkedom } from '../src/linkedom.js'

const { render } = prepareSvgServerSideRenderer({ d3Instance: d3, domProvider: Linkedom })

export function GET(request: Request): Promise<Response> {
  return chartResponse(request, render)
}
