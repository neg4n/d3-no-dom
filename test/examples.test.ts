import { describe, expect, it } from 'vitest'
import { GET as cardGet } from '../examples/vercel-functions/api/card'
import { GET as happyDomGet } from '../examples/vercel-functions/api/happy-dom'
import { GET as jsdomGet } from '../examples/vercel-functions/api/jsdom'
import { GET as linkedomGet } from '../examples/vercel-functions/api/linkedom'
import { GET as pngGet } from '../examples/vercel-functions/api/png'
import { decodeSvgDataUrl, parseSvg } from './svg'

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

// The width and height from a PNG's IHDR chunk, which follows the 8-byte signature.
const pngSize = (png: Uint8Array) => {
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength)
  return { width: view.getUint32(16), height: view.getUint32(20) }
}

describe('examples/vercel-functions/api/png', () => {
  it('responds with the chart as a PNG at twice its size', async () => {
    const response = await pngGet(new Request('https://example.vercel.app/api/png'))

    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toBe('image/png')
    const png = new Uint8Array(await response.arrayBuffer())
    expect([...png.subarray(0, 8)]).toStrictEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    expect(pngSize(png)).toStrictEqual({ width: 1280, height: 640 })
  })

  it('draws different data into a different image', async () => {
    const [week, single] = await Promise.all([
      pngGet(new Request('https://example.vercel.app/api/png')),
      pngGet(new Request('https://example.vercel.app/api/png?data=Mon:1')),
    ])

    expect(new Uint8Array(await single.arrayBuffer())).not.toStrictEqual(
      new Uint8Array(await week.arrayBuffer())
    )
  })

  it('answers 400 for data it cannot read', async () => {
    const response = await pngGet(new Request('https://example.vercel.app/api/png?data=Mon:-1'))

    expect(response.status).toBe(400)
  })
})

// The d3 chart that satori embeds in the card as an <image> with a base64 data URL.
const chartIn = (card: SVGSVGElement) =>
  parseSvg(decodeSvgDataUrl(card.querySelector('image')?.getAttribute('href') ?? ''))

describe('examples/vercel-functions/api/card', () => {
  it('responds with a 1200x630 svg card', async () => {
    const response = await cardGet(new Request('https://example.vercel.app/api/card'))

    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toBe('image/svg+xml; charset=utf-8')
    const card = parseSvg(await response.text())
    expect(card.getAttribute('width')).toBe('1200')
    expect(card.getAttribute('height')).toBe('630')
  })

  it('embeds the d3 chart for the requested data', async () => {
    const response = await cardGet(
      new Request('https://example.vercel.app/api/card?data=Mon:10,Tue:20')
    )

    const chart = chartIn(parseSvg(await response.text()))
    expect(barsOf(chart).map(bar => bar.label)).toStrictEqual(['Mon', 'Tue'])
  })

  it('draws the chart labels as paths, so they show without system fonts', async () => {
    const response = await cardGet(new Request('https://example.vercel.app/api/card'))

    const chart = chartIn(parseSvg(await response.text()))
    expect(chart.querySelectorAll('text')).toHaveLength(0)
    expect(chart.querySelectorAll('.tick path').length).toBeGreaterThan(0)
  })

  it('draws the title as paths, so no markup from it reaches the svg', async () => {
    const title = '<script>alert(1)</script>'

    const response = await cardGet(
      new Request(`https://example.vercel.app/api/card?title=${encodeURIComponent(title)}`)
    )

    const markup = await response.text()
    expect(markup).not.toContain('<script')
    expect(parseSvg(markup).querySelectorAll('path').length).toBeGreaterThan(0)
  })

  it('answers 400 for a title longer than 80 characters', async () => {
    const response = await cardGet(
      new Request(`https://example.vercel.app/api/card?title=${'a'.repeat(81)}`)
    )

    expect(response.status).toBe(400)
  })

  it('answers 400 for data it cannot read', async () => {
    const response = await cardGet(new Request('https://example.vercel.app/api/card?data=Mon'))

    expect(response.status).toBe(400)
  })
})
