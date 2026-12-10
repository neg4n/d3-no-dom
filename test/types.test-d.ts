import * as d3 from 'd3'
import { JSDOM } from 'jsdom'
import { describe, expectTypeOf, it } from 'vitest'
import type { D3Selection, PrepareSvgServerSideRender } from '../src/index'
import { prepareSvgServerSideRenderer } from '../src/index'
import { HappyDom, Linkedom } from './dom-providers'

const { render } = prepareSvgServerSideRenderer({ d3Instance: d3, domProvider: JSDOM })

describe('render types', () => {
  it('resolves to a string', () => {
    expectTypeOf(render).returns.toEqualTypeOf<Promise<string>>()
  })

  it('passes a typed svg selection, the svg node and the provider instance', () => {
    type Context = Parameters<PrepareSvgServerSideRender<JSDOM>>[0]

    expectTypeOf<Context['currentDom']>().toEqualTypeOf<JSDOM>()
    expectTypeOf<Context['d3Selection']>().toEqualTypeOf<D3Selection<SVGSVGElement>>()
    expectTypeOf<Context['svgNode']>().toEqualTypeOf<SVGSVGElement>()
  })

  it('accepts sync and async render functions that return nothing or a string', () => {
    expectTypeOf(render).toBeCallableWith(() => {})
    expectTypeOf(render).toBeCallableWith(() => '<svg />')
    expectTypeOf(render).toBeCallableWith(() => Promise.resolve())
    expectTypeOf(render).toBeCallableWith(() => Promise.resolve('<svg />'))
  })

  it('accepts partial options', () => {
    expectTypeOf(render).toBeCallableWith(() => {}, {})
    expectTypeOf(render).toBeCallableWith(() => {}, { svg: { width: 10 } })
    expectTypeOf(render).toBeCallableWith(() => {}, {
      svg: { viewBox: '0 0 10 10' },
      safe: false,
      asBase64: true,
    })
    expectTypeOf(render).toBeCallableWith(() => {}, { svg: { viewBox: '0,0,1e2,1E2' } })
  })

  it('rejects options of the wrong type', () => {
    // @ts-expect-error width is a number
    expectTypeOf(render).toBeCallableWith(() => {}, { svg: { width: '10px' } })
    // @ts-expect-error a viewBox has four numbers
    expectTypeOf(render).toBeCallableWith(() => {}, { svg: { viewBox: '0 0 10' } })
    // @ts-expect-error a viewBox holds numbers only
    expectTypeOf(render).toBeCallableWith(() => {}, { svg: { viewBox: 'auto' } })
    // @ts-expect-error a render function returns nothing or a string
    expectTypeOf(render).toBeCallableWith(() => 42)
  })
})

describe('DOM providers', () => {
  it('accepts jsdom, linkedom and happy-dom', () => {
    expectTypeOf(prepareSvgServerSideRenderer<JSDOM>).toBeCallableWith({
      d3Instance: d3,
      domProvider: JSDOM,
    })
    expectTypeOf(prepareSvgServerSideRenderer<Linkedom>).toBeCallableWith({
      d3Instance: d3,
      domProvider: Linkedom,
    })
    expectTypeOf(prepareSvgServerSideRenderer<HappyDom>).toBeCallableWith({
      d3Instance: d3,
      domProvider: HappyDom,
    })
  })

  it('rejects a provider without window.document', () => {
    class NotADom {
      html: string

      constructor(html: string) {
        this.html = html
      }
    }

    expectTypeOf(prepareSvgServerSideRenderer).toBeCallableWith({
      d3Instance: d3,
      // @ts-expect-error the provider needs window.document
      domProvider: NotADom,
    })
  })
})
