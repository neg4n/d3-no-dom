import { setTimeout as sleep } from 'node:timers/promises'
import * as d3 from 'd3'
import { describe, expect, it } from 'vitest'
import type { D3Selection, DomProvider, DomWithBody } from '../src/index'
import { prepareSvgServerSideRenderer } from '../src/index'
import { HappyDom, JSDOM, Linkedom } from './dom-providers'
import { countSvgs, decodeSvgDataUrl, parseSvg, standaloneSvgNamespace } from './svg'

const drawCircle = ({ d3Selection }: { d3Selection: D3Selection<SVGSVGElement> }) => {
  d3Selection.append('circle').attr('r', 40)
}

const drawNonLatin1Text = ({ d3Selection }: { d3Selection: D3Selection<SVGSVGElement> }) => {
  d3Selection.append('text').text('Przychód: 12 zł · 3 € · 📈')
}

function describeRenderer<T extends DomWithBody>(name: string, domProvider: DomProvider<T>) {
  const createRenderer = () => prepareSvgServerSideRenderer({ d3Instance: d3, domProvider })

  describe(`prepareSvgServerSideRenderer with ${name}`, () => {
    describe('standalone svg', () => {
      it('declares the SVG namespace, so the markup works as an .svg file', async () => {
        const { render } = createRenderer()

        const result = await render(drawCircle)

        expect(standaloneSvgNamespace(result)).toBe('http://www.w3.org/2000/svg')
      })

      it('declares the SVG namespace in the base64 data URL', async () => {
        const { render } = createRenderer()

        const dataUrl = await render(drawCircle, { asBase64: true })

        expect(standaloneSvgNamespace(decodeSvgDataUrl(dataUrl))).toBe('http://www.w3.org/2000/svg')
      })
    })

    describe('svg options', () => {
      it('renders a 100 by 100 svg by default', async () => {
        const { render } = createRenderer()

        const svg = parseSvg(await render(() => {}))

        expect(svg.getAttribute('width')).toBe('100')
        expect(svg.getAttribute('height')).toBe('100')
        expect(svg.getAttribute('viewBox')).toBe('0 0 100 100')
      })

      it('keeps the defaults of options that were not passed', async () => {
        const { render } = createRenderer()

        const svg = parseSvg(await render(() => {}, { svg: { width: 640 } }))

        expect(svg.getAttribute('width')).toBe('640')
        expect(svg.getAttribute('height')).toBe('100')
        expect(svg.getAttribute('viewBox')).toBe('0 0 100 100')
      })

      it('uses the default for an svg option set to undefined', async () => {
        const { render } = createRenderer()

        const svg = parseSvg(await render(() => {}, { svg: { width: undefined, height: 50 } }))

        expect(svg.getAttribute('width')).toBe('100')
        expect(svg.getAttribute('height')).toBe('50')
      })

      it('uses the default size for svg set to undefined', async () => {
        const { render } = createRenderer()

        const svg = parseSvg(await render(() => {}, { svg: undefined }))

        expect(svg.getAttribute('viewBox')).toBe('0 0 100 100')
      })

      it('accepts a comma-separated viewBox', async () => {
        const { render } = createRenderer()

        const svg = parseSvg(
          await render(() => {}, { svg: { width: 340, height: 120, viewBox: '0,0,34,12' } })
        )

        expect(svg.getAttribute('width')).toBe('340')
        expect(svg.getAttribute('height')).toBe('120')
        expect(svg.getAttribute('viewBox')).toBe('0,0,34,12')
      })
    })

    describe('render function', () => {
      it('draws into the rendered svg through d3Selection', async () => {
        const { render } = createRenderer()

        const result = await render(({ d3Selection }) => {
          d3Selection
            .selectAll('rect')
            .data([3, 1, 2])
            .join('rect')
            .attr('x', (_, i) => i * 10)
            .attr('height', value => value * 10)
        })

        const rects = [...parseSvg(result).querySelectorAll('rect')].map(rect => [
          rect.getAttribute('x'),
          rect.getAttribute('height'),
        ])
        expect(rects).toStrictEqual([
          ['0', '30'],
          ['10', '10'],
          ['20', '20'],
        ])
      })

      it('waits for an async render function', async () => {
        const { render } = createRenderer()

        const result = await render(async ({ d3Selection }) => {
          const label = await sleep(5, 'loaded')
          d3Selection.append('text').text(label)
        })

        expect(parseSvg(result).querySelector('text')?.textContent).toBe('loaded')
      })

      it('returns the string that the render function returns instead of the svg', async () => {
        const { render } = createRenderer()

        const result = await render(({ d3Selection }) => {
          d3Selection.append('circle')
          return '<svg>custom</svg>'
        })

        expect(result).toBe('<svg>custom</svg>')
      })

      it('passes the svg node and the DOM instance that the provider created', async () => {
        const { render } = createRenderer()
        let svgTagName = ''
        let isProviderInstance = false

        await render(({ currentDom, svgNode }) => {
          svgTagName = svgNode.tagName.toLowerCase()
          isProviderInstance = currentDom instanceof domProvider
        })

        expect(svgTagName).toBe('svg')
        expect(isProviderInstance).toBeTruthy()
      })

      it('rejects with the error that the render function throws', async () => {
        const { render } = createRenderer()
        const failure = new Error('no data')

        await expect(
          render(() => {
            throw failure
          })
        ).rejects.toBe(failure)
      })
    })

    describe('safe mode', () => {
      it('lets the render function call svg node methods', async () => {
        const { render } = createRenderer()

        const result = await render(({ svgNode }) => {
          svgNode.setAttribute('role', 'img')
        })

        expect(parseSvg(result).getAttribute('role')).toBe('img')
      })

      it('applies property writes on the svg node', async () => {
        const { render } = createRenderer()

        const result = await render(({ svgNode }) => {
          svgNode.id = 'revenue-chart'
        })

        expect(parseSvg(result).id).toBe('revenue-chart')
      })

      it('escapes markup assigned through innerHTML', async () => {
        const { render } = createRenderer()

        const result = await render(({ svgNode }) => {
          svgNode.innerHTML = '<script>alert("xss")</script>'
        })

        const svg = parseSvg(result)
        expect(svg.querySelector('script')).toBeNull()
        expect(svg.textContent).toBe('<script>alert("xss")</script>')
      })

      it('keeps the text written through innerHTML as it is, whitespace included', async () => {
        const { render } = createRenderer()
        const text = '  Revenue:\n    <b>12 zł</b> & more  '

        const result = await render(({ svgNode }) => {
          svgNode.innerHTML = text
        })

        expect(parseSvg(result).textContent).toBe(text)
      })

      it('ignores an outerHTML write that would replace the svg', async () => {
        const { render } = createRenderer()

        const result = await render(({ svgNode }) => {
          svgNode.outerHTML = '<script>alert("xss")</script>'
        })

        expect(countSvgs(result)).toBe(1)
        expect(result).not.toContain('script')
      })

      it('stays on when safe is set to undefined', async () => {
        const { render } = createRenderer()

        const result = await render(
          ({ svgNode }) => {
            svgNode.innerHTML = '<script>alert(1)</script>'
          },
          { safe: undefined }
        )

        expect(parseSvg(result).querySelector('script')).toBeNull()
      })

      it('writes innerHTML as markup when safe is false', async () => {
        const { render } = createRenderer()

        const result = await render(
          ({ svgNode }) => {
            svgNode.innerHTML = '<g id="raw"><circle r="5"></circle></g><script>alert(1)</script>'
          },
          { safe: false }
        )

        const svg = parseSvg(result)
        expect(svg.querySelector('g#raw circle')).not.toBeNull()
        expect(svg.querySelector('script')).not.toBeNull()
      })
    })

    describe('asBase64', () => {
      it('returns the same svg as a base64 data URL', async () => {
        const { render } = createRenderer()

        const markup = await render(drawCircle)
        const dataUrl = await render(drawCircle, { asBase64: true })

        expect(decodeSvgDataUrl(dataUrl)).toBe(markup)
      })

      it('encodes text outside Latin-1 as UTF-8', async () => {
        const { render } = createRenderer()

        const markup = await render(drawNonLatin1Text)
        const dataUrl = await render(drawNonLatin1Text, { asBase64: true })

        expect(decodeSvgDataUrl(dataUrl)).toBe(markup)
      })
    })

    describe('one renderer, many renders', () => {
      it('starts every render from an empty svg', async () => {
        const { render } = createRenderer()

        await render(({ d3Selection }) => {
          d3Selection.append('text').text('first')
        })
        const second = await render(({ d3Selection }) => {
          d3Selection.append('text').text('second')
        })

        expect(countSvgs(second)).toBe(1)
        expect(parseSvg(second).textContent).toBe('second')
      })

      it('leaves the document body empty after a render', async () => {
        const { render } = createRenderer()
        let body: HTMLElement | undefined

        await render(({ currentDom }) => {
          ;({ body } = currentDom.window.document)
        })

        expect(body?.childNodes).toHaveLength(0)
      })

      it('keeps concurrent renders apart', async () => {
        const { render } = createRenderer()

        // The first render is still waiting when the second one starts and finishes.
        const [first, second] = await Promise.all([
          render(async ({ d3Selection }) => {
            await sleep(20)
            d3Selection.append('text').text('first')
          }),
          render(({ d3Selection }) => {
            d3Selection.append('text').text('second')
          }),
        ])

        expect(parseSvg(first).textContent).toBe('first')
        expect(parseSvg(second).textContent).toBe('second')
      })

      it('cleans up after a render function throws', async () => {
        const { render } = createRenderer()

        await expect(
          render(({ d3Selection }) => {
            d3Selection.append('text').text('broken')
            throw new Error('no data')
          })
        ).rejects.toThrow('no data')
        const next = await render(({ d3Selection }) => {
          d3Selection.append('text').text('next')
        })

        expect(countSvgs(next)).toBe(1)
        expect(parseSvg(next).textContent).toBe('next')
      })
    })
  })
}

describeRenderer('jsdom', JSDOM)
describeRenderer('linkedom', Linkedom)
describeRenderer('happy-dom', HappyDom)
