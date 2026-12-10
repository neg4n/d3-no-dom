import * as d3 from 'd3'
import { prepareSvgServerSideRenderer } from 'd3-no-dom'
import { JSDOM } from 'jsdom'
import { chartResponse } from '../src/chart-response.js'

const { render } = prepareSvgServerSideRenderer({ d3Instance: d3, domProvider: JSDOM })

export function GET(request: Request): Promise<Response> {
  return chartResponse(request, render)
}
