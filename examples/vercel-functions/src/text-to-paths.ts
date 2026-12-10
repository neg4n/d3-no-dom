import type { Font } from 'opentype.js'
import { parse } from 'opentype.js/dist/opentype.mjs'

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg'
const DEFAULT_FONT_SIZE = 16
const ATTRIBUTES_SHARED_WITH_PATH = ['class', 'fill', 'fill-opacity', 'opacity', 'transform']

export function parseFont(data: Uint8Array): Font {
  return parse(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength))
}

function inherited(element: Element, name: string): string | null {
  for (let node: Element | null = element; node; node = node.parentElement) {
    const value = node.getAttribute(name)
    if (value !== null) {
      return value
    }
  }
  return null
}

const PX_OR_EM_LENGTH = /^(?<number>[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(?<unit>px|em)?$/iu

function toUserUnits(value: string | null, fontSize: number): number {
  if (value === null) {
    return 0
  }
  const match = PX_OR_EM_LENGTH.exec(value.trim())
  if (!match?.groups) {
    throw new Error(`textToPaths reads lengths in px or em, got "${value}"`)
  }
  const number = Number(match.groups['number'])
  return match.groups['unit']?.toLowerCase() === 'em' ? number * fontSize : number
}

function assertDrawable(text: SVGTextElement): void {
  if (text.children.length > 0) {
    throw new Error(
      'textToPaths draws one line of text per <text>, without <tspan> or other children'
    )
  }
  if (inherited(text, 'letter-spacing') !== null) {
    throw new Error('textToPaths does not support letter-spacing')
  }
}

export function textToPaths(svg: SVGSVGElement, font: Font): void {
  for (const text of svg.querySelectorAll('text')) {
    assertDrawable(text)
    const content = text.textContent ?? ''
    const fontSize =
      toUserUnits(inherited(text, 'font-size'), DEFAULT_FONT_SIZE) || DEFAULT_FONT_SIZE
    const width = font.getAdvanceWidth(content, fontSize)
    const anchor = inherited(text, 'text-anchor')
    const shift = { middle: width / 2, end: width }[anchor ?? ''] ?? 0
    const x =
      toUserUnits(text.getAttribute('x'), fontSize) + toUserUnits(text.getAttribute('dx'), fontSize)
    const y =
      toUserUnits(text.getAttribute('y'), fontSize) + toUserUnits(text.getAttribute('dy'), fontSize)

    const path = svg.ownerDocument.createElementNS(SVG_NAMESPACE, 'path')
    path.setAttribute('d', font.getPath(content, x - shift, y, fontSize).toPathData(2))
    for (const name of ATTRIBUTES_SHARED_WITH_PATH) {
      const value = text.getAttribute(name)
      if (value !== null) {
        path.setAttribute(name, value)
      }
    }
    text.replaceWith(path)
  }
}
