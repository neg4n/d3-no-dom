import { describe, expect, it } from 'vitest'
import { GET as happyDomGet } from '../examples/vercel-functions/api/happy-dom'
import { GET as jsdomGet } from '../examples/vercel-functions/api/jsdom'
import { GET as linkedomGet } from '../examples/vercel-functions/api/linkedom'
import { parseSvg } from './svg'

const routes = [
  { name: 'jsdom', get: jsdomGet },
  { name: 'linkedom', get: linkedomGet },
  { name: 'happy-dom', get: happyDomGet },
]

const barsOf = (svg: SVGSVGElement) =>
  [...svg.querySelectorAll<SVGRectElement>('rect[data-label]')].map(rect => ({
    label: rect.dataset['label'],
    height: Number(rect.getAttribute('height')),
  }))

describe.each(routes)('examples/vercel-functions/api/$name', ({ get }) => {
  it('responds with an svg image', async () => {
    const response = await get(new Request('https://example.vercel.app/api/chart'))

    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toBe('image/svg+xml; charset=utf-8')
    expect(parseSvg(await response.text()).getAttribute('viewBox')).toBe('0 0 640 320')
  })

  it('draws one bar per data point, scaled to its value, with axes', async () => {
    const response = await get(
      new Request('https://example.vercel.app/api/chart?data=Mon:10,Tue:20')
    )

    const svg = parseSvg(await response.text())
    const bars = barsOf(svg)
    expect(bars.map(bar => bar.label)).toStrictEqual(['Mon', 'Tue'])
    const [mon, tue] = bars
    expect(tue?.height).toBeCloseTo((mon?.height ?? 0) * 2)
    expect(svg.querySelectorAll('.tick').length).toBeGreaterThan(0)
  })

  it('draws the default week without a data parameter', async () => {
    const response = await get(new Request('https://example.vercel.app/api/chart'))

    expect(response.status).toBe(200)
    expect(barsOf(parseSvg(await response.text())).map(bar => bar.label)).toStrictEqual([
      'Mon',
      'Tue',
      'Wed',
      'Thu',
      'Fri',
    ])
  })

  it('answers 400 for data it cannot read', async () => {
    const response = await get(new Request('https://example.vercel.app/api/chart?data=Mon:ten'))

    expect(response.status).toBe(400)
    await expect(response.text()).resolves.toContain('"Mon:ten"')
  })

  it('answers 400 for more than 50 bars', async () => {
    const data = Array.from({ length: 51 }, (_, i) => `b${i}:1`).join(',')

    const response = await get(new Request(`https://example.vercel.app/api/chart?data=${data}`))

    expect(response.status).toBe(400)
  })

  it('serves concurrent requests from one renderer without mixing them up', async () => {
    const labels = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']

    const responses = await Promise.all(
      labels.map(label => get(new Request(`https://example.vercel.app/api/chart?data=${label}:1`)))
    )

    const drawn = await Promise.all(
      responses.map(async response => barsOf(parseSvg(await response.text())).map(bar => bar.label))
    )
    expect(drawn).toStrictEqual(labels.map(label => [label]))
  })
})
