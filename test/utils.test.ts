import { describe, expect, it } from 'vitest'
import { toSvgBase64 } from '../src/utils'

const PREFIX = 'data:image/svg+xml;base64,'

describe(toSvgBase64, () => {
  it('returns a base64 svg data URL', () => {
    const svg = '<svg><rect x="10" y="10" width="100" height="100" /></svg>'

    const dataUrl = toSvgBase64(svg)

    expect(dataUrl).toBe(`${PREFIX}${btoa(svg)}`)
  })
})
