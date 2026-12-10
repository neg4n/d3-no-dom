import { JSDOM } from 'jsdom'
import { parseHTML } from 'linkedom'

const DATA_URL_PREFIX = 'data:image/svg+xml;base64,'

// DOM libraries serialize attributes in different orders, so tests read the parsed svg.
export function parseSvg(markup: string): SVGSVGElement {
  const svg = parseHTML(`<html><body>${markup}</body></html>`).document.querySelector('svg')
  if (!svg) {
    throw new Error(`No <svg> in: ${markup}`)
  }
  return svg
}

export function countSvgs(markup: string): number {
  return markup.match(/<svg[\s>]/gu)?.length ?? 0
}

export function decodeSvgDataUrl(dataUrl: string): string {
  if (!dataUrl.startsWith(DATA_URL_PREFIX)) {
    throw new Error(`Not a base64 svg data URL: ${dataUrl.slice(0, 40)}`)
  }
  const binary = atob(dataUrl.slice(DATA_URL_PREFIX.length))
  return new TextDecoder().decode(Uint8Array.from(binary, char => char.codePointAt(0) ?? 0))
}

const { DOMParser } = new JSDOM().window

// Parses markup as a standalone SVG file, the way an <img> data URL or resvg reads it, and
// returns the namespace of its <svg> root. Without an xmlns declaration that is null.
export function standaloneSvgNamespace(markup: string): string | null {
  const root = new DOMParser().parseFromString(markup, 'image/svg+xml').documentElement
  return root.localName === 'svg' ? root.namespaceURI : null
}
