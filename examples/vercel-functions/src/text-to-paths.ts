import type { Font } from 'opentype.js'
import { parse } from 'opentype.js/dist/opentype.mjs'

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg'
const DEFAULT_FONT_SIZE = 16
// Attributes that style the text and mean the same on a path.
const KEPT_ATTRIBUTES = ['class', 'fill', 'fill-opacity', 'opacity', 'transform']

// Reads a TTF, OTF or WOFF file for textToPaths.
export function parseFont(data: Uint8Array): Font {
  return parse(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength))
}

// Reads an attribute from the element or, like CSS inheritance, from its closest ancestor.
function inherited(element: Element, name: string): string | null {
  for (let node: Element | null = element; node; node = node.parentElement) {
    const value = node.getAttribute(name)
    if (value !== null) {
      return value
    }
  }
  return null
}

// A length in user units, `px` or `em`, as d3 axes write `dy="0.71em"`.
function length(value: string | null, fontSize: number): number {
  if (value === null) {
    return 0
  }
  if (value.endsWith('em')) {
    return Number(value.slice(0, -'em'.length)) * fontSize
  }
  return Number(value.replace(/px$/u, ''))
}

// Replaces every <text> in the svg with a <path> of its glyphs, drawn from `font`.
//
// A rasterizer draws <text> with the fonts it can find, and an svg embedded as an image gets
// none: satori and @vercel/og pass your fonts only to their own text. Paths look the same
// everywhere. This handles <text> with one line of text, `x`, `y`, `dx`, `dy`, `font-size`
// and `text-anchor`, which covers d3 axes and labels. It ignores <tspan> and letter-spacing.
export function textToPaths(svg: SVGSVGElement, font: Font): void {
  for (const text of svg.querySelectorAll('text')) {
    const content = text.textContent ?? ''
    const fontSize = length(inherited(text, 'font-size'), DEFAULT_FONT_SIZE) || DEFAULT_FONT_SIZE
    const width = font.getAdvanceWidth(content, fontSize)
    const anchor = inherited(text, 'text-anchor')
    const shift = { middle: width / 2, end: width }[anchor ?? ''] ?? 0
    const x = length(text.getAttribute('x'), fontSize) + length(text.getAttribute('dx'), fontSize)
    const y = length(text.getAttribute('y'), fontSize) + length(text.getAttribute('dy'), fontSize)

    const path = svg.ownerDocument.createElementNS(SVG_NAMESPACE, 'path')
    path.setAttribute('d', font.getPath(content, x - shift, y, fontSize).toPathData(2))
    for (const name of KEPT_ATTRIBUTES) {
      const value = text.getAttribute(name)
      if (value !== null) {
        path.setAttribute(name, value)
      }
    }
    text.replaceWith(path)
  }
}
