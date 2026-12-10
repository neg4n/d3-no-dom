import * as d3 from 'd3'

export interface Bar {
  label: string
  value: number
}

export type BarsResult = { ok: true; bars: Bar[] } | { ok: false; error: string }

export const WIDTH = 640
export const HEIGHT = 320
const MARGIN = { top: 16, right: 16, bottom: 32, left: 40 }
const MAX_BARS = 50

export const DEFAULT_BARS: Bar[] = [
  { label: 'Mon', value: 12 },
  { label: 'Tue', value: 19 },
  { label: 'Wed', value: 7 },
  { label: 'Thu', value: 15 },
  { label: 'Fri', value: 22 },
]

// Reads `?data=Mon:12,Tue:19` into bars. Without the parameter, the chart shows DEFAULT_BARS.
export function parseBars(data: string | null): BarsResult {
  if (data === null) {
    return { ok: true, bars: DEFAULT_BARS }
  }
  const bars: Bar[] = []
  for (const pair of data.split(',')) {
    const [label, rawValue, ...rest] = pair.split(':')
    const value = Number(rawValue)
    if (
      !label ||
      rawValue === undefined ||
      rest.length > 0 ||
      !Number.isFinite(value) ||
      value < 0
    ) {
      return {
        ok: false,
        error: `Expected data=label:value,label:value with values >= 0, got "${pair}"`,
      }
    }
    bars.push({ label, value })
  }
  if (bars.length > MAX_BARS) {
    return { ok: false, error: `At most ${MAX_BARS} bars, got ${bars.length}` }
  }
  return { ok: true, bars }
}

export function drawBarChart(
  svg: d3.Selection<SVGSVGElement, unknown, null, undefined>,
  bars: readonly Bar[]
): void {
  const x = d3
    .scaleBand()
    .domain(bars.map(bar => bar.label))
    .range([MARGIN.left, WIDTH - MARGIN.right])
    .padding(0.2)
  const y = d3
    .scaleLinear()
    .domain([0, d3.max(bars, bar => bar.value) ?? 0])
    .nice()
    .range([HEIGHT - MARGIN.bottom, MARGIN.top])

  svg.attr('role', 'img').attr('font-family', 'system-ui, sans-serif')
  svg
    .append('g')
    .attr('fill', '#2563eb')
    .selectAll('rect')
    .data(bars)
    .join('rect')
    .attr('data-label', bar => bar.label)
    .attr('x', bar => x(bar.label) ?? 0)
    .attr('y', bar => y(bar.value))
    .attr('width', x.bandwidth())
    .attr('height', bar => y(0) - y(bar.value))
  svg
    .append('g')
    .attr('transform', `translate(0,${HEIGHT - MARGIN.bottom})`)
    .call(d3.axisBottom(x))
  svg.append('g').attr('transform', `translate(${MARGIN.left},0)`).call(d3.axisLeft(y).ticks(5))
}
