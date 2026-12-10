import { parseHTML } from 'linkedom'
import { describe, expect, it } from 'vitest'
import { FONT_DATA } from '../examples/vercel-functions/src/font'
import { parseFont, textToPaths } from '../examples/vercel-functions/src/text-to-paths'

const font = parseFont(FONT_DATA)

const svgWith = (markup: string) => {
  const { document } = parseHTML(
    `<html><body><svg xmlns="http://www.w3.org/2000/svg">${markup}</svg></body></html>`
  )
  const svg = document.querySelector('svg') as unknown as SVGSVGElement
  textToPaths(svg, font)
  return svg
}

const extent = (path: Element | null) => {
  const data = path?.getAttribute('d') ?? ''
  if (/[^MLQCZ\d\s.,-]/u.test(data)) {
    throw new Error(`extent reads only absolute M, L, Q, C and Z commands, got "${data}"`)
  }
  const numbers = (data.match(/-?\d+(?:\.\d+)?/gu) ?? []).map(Number)
  const xs = numbers.filter((_, i) => i % 2 === 0)
  const ys = numbers.filter((_, i) => i % 2 === 1)
  return {
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minY: Math.min(...ys),
    maxY: Math.max(...ys),
  }
}

describe('examples/vercel-functions/src/text-to-paths', () => {
  it('replaces every text with a path of its glyphs', () => {
    const svg = svgWith('<text x="10" y="20">Mon</text><g><text>Tue</text></g>')

    expect(svg.querySelectorAll('text')).toHaveLength(0)
    expect(svg.querySelectorAll('path')).toHaveLength(2)
  })

  it('starts the glyphs at x without a text-anchor', () => {
    const { minX } = extent(
      svgWith('<text x="100" y="50" font-size="20">Mon</text>').querySelector('path')
    )

    expect(minX).toBeGreaterThanOrEqual(100)
    expect(minX).toBeLessThan(104)
  })

  it('centers the glyphs on x with an inherited text-anchor="middle"', () => {
    const { minX, maxX } = extent(
      svgWith(
        '<g text-anchor="middle"><text x="100" y="50" font-size="20">Mon</text></g>'
      ).querySelector('path')
    )

    expect((minX + maxX) / 2).toBeCloseTo(100, 0)
  })

  it('ends the glyphs at x with text-anchor="end"', () => {
    const { maxX } = extent(
      svgWith('<text x="100" y="50" font-size="20" text-anchor="end">Mon</text>').querySelector(
        'path'
      )
    )

    expect(maxX).toBeLessThanOrEqual(100)
    expect(maxX).toBeGreaterThan(96)
  })

  it('moves the baseline by dy in em of the inherited font-size, as d3 axes write it', () => {
    const plain = extent(
      svgWith('<g font-size="10"><text y="50">x</text></g>').querySelector('path')
    )
    const shifted = extent(
      svgWith('<g font-size="10"><text y="50" dy="0.71em">x</text></g>').querySelector('path')
    )

    expect(shifted.maxY - plain.maxY).toBeCloseTo(7.1, 1)
  })

  it('scales the glyphs with font-size', () => {
    const small = extent(svgWith('<text font-size="10">Mon</text>').querySelector('path'))
    const large = extent(svgWith('<text font-size="20">Mon</text>').querySelector('path'))

    expect(large.maxX - large.minX).toBeCloseTo((small.maxX - small.minX) * 2, 0)
  })

  it('throws on a text with a tspan, which it cannot position', () => {
    expect(() => svgWith('<text>a<tspan dy="1em">b</tspan></text>')).toThrow('<tspan>')
  })

  it('throws on letter-spacing', () => {
    expect(() => svgWith('<g letter-spacing="2"><text>Mon</text></g>')).toThrow('letter-spacing')
  })

  it('throws on a length in a unit other than px or em', () => {
    expect(() => svgWith('<text x="10pt">Mon</text>')).toThrow('"10pt"')
  })

  it('reads px lengths as user units', () => {
    const px = extent(svgWith('<text x="100px" font-size="20px">Mon</text>').querySelector('path'))
    const plain = extent(svgWith('<text x="100" font-size="20">Mon</text>').querySelector('path'))

    expect(px).toStrictEqual(plain)
  })

  it('keeps the fill, class and transform of the text', () => {
    const path = svgWith(
      '<text class="label" fill="currentColor" transform="rotate(-45)">Mon</text>'
    ).querySelector('path')

    expect(path?.getAttribute('fill')).toBe('currentColor')
    expect(path?.getAttribute('class')).toBe('label')
    expect(path?.getAttribute('transform')).toBe('rotate(-45)')
  })
})
