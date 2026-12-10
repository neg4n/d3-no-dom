import { describe, expect, it } from 'vitest'
import { toSvgBase64 } from '../src/utils'
import { decodeSvgDataUrl as decode } from './svg'

const PREFIX = 'data:image/svg+xml;base64,'

describe(toSvgBase64, () => {
  it('returns a base64 svg data URL', () => {
    const svg = '<svg><rect x="10" y="10" width="100" height="100" /></svg>'

    const dataUrl = toSvgBase64(svg)

    expect(dataUrl).toBe(`${PREFIX}${btoa(svg)}`)
  })

  it('encodes text outside Latin-1 as UTF-8', () => {
    const svg = '<svg><text>Zażółć gęślą jaźń · 3 € · 📈</text></svg>'

    expect(decode(toSvgBase64(svg))).toBe(svg)
  })

  it('round-trips an svg larger than one encoding chunk', () => {
    const svg = `<svg>${'<circle r="1" />ł'.repeat(10_000)}</svg>`

    expect(decode(toSvgBase64(svg))).toBe(svg)
  })
})
