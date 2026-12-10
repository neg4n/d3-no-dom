import { safeHtml } from 'common-tags'
import type * as D3 from 'd3'
import { clone, isString, mergeDeep, set } from 'remeda'
import type { PartialDeep, Promisable, RequiredDeep } from 'type-fest'
import { toSvgBase64 } from './utils.js'

export type WindowLike = {
  document: Document & {
    body: HTMLElement
  }
} & Record<string, unknown>

export interface DomWithBody {
  window: WindowLike
}

export type DomProvider<T extends DomWithBody> = new (html: string) => T

interface PrepareSvgServerSideRendererParams<T extends DomWithBody> {
  domProvider: DomProvider<T>
  d3Instance: typeof D3
}

export type D3Selection<T extends D3.BaseType> = D3.Selection<T, unknown, null, undefined>

export type PrepareSvgServerSideRender<T extends DomWithBody> = ({
  currentDom,
  d3Selection,
  svgNode,
}: {
  currentDom: T
  d3Selection: D3Selection<SVGSVGElement>
  svgNode: SVGSVGElement
}) => Promisable<void> | Promisable<string>

type NumericString = `${number}` | `${number}e${number}` | `${number}E${number}`

export type SvgViewbox =
  | `${NumericString},${NumericString},${NumericString},${NumericString}`
  | `${NumericString} ${NumericString} ${NumericString} ${NumericString}`

export type PrepareSvgServerSideRenderOptions = PartialDeep<{
  svg: {
    width: number
    height: number
    viewBox: SvgViewbox
  }
  safe: boolean
  asBase64: boolean
}>

const DEFAULT_RENDER_OPTIONS: RequiredDeep<PrepareSvgServerSideRenderOptions> = {
  svg: {
    width: 100,
    height: 100,
    viewBox: '0 0 100 100',
  },
  safe: true,
  asBase64: false,
}

export function prepareSvgServerSideRenderer<T extends DomWithBody>({
  d3Instance,
  domProvider,
}: PrepareSvgServerSideRendererParams<T>) {
  const dom = new domProvider('<body></body>')

  const render = async (
    fn: PrepareSvgServerSideRender<T>,
    options: PrepareSvgServerSideRenderOptions = {}
  ) => {
    const renderOptions = mergeDeep(
      DEFAULT_RENDER_OPTIONS,
      options
    ) as RequiredDeep<PrepareSvgServerSideRenderOptions>
    const svgNode = dom.window.document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svgNode.setAttribute('width', `${renderOptions.svg.width}`)
    svgNode.setAttribute('height', `${renderOptions.svg.height}`)
    svgNode.setAttribute('viewBox', `${renderOptions.svg.viewBox}`)

    const svgToOperate = renderOptions.safe
      ? new Proxy(svgNode, {
          // DOM implementations such as jsdom 30+ reject getters and methods called on a
          // proxy, so reads go to the node itself.
          get(target, property) {
            const value: unknown = Reflect.get(target, property, target)
            return typeof value === 'function' ? value.bind(target) : value
          },
          set(target, property, value) {
            const allowedProps = ['innerHTML', 'outerHTML']
            const propertyKey = property as keyof SVGSVGElement
            if (allowedProps.includes(property.toString()) && typeof value === 'string') {
              set(target, propertyKey, safeHtml`${value}`)
              return true
            }

            set(target, propertyKey, value)
            return true
          },
        })
      : svgNode

    // Every render gets its own node, so concurrent renders on one renderer never share one.
    dom.window.document.body.append(svgNode)
    try {
      const result = await fn({
        currentDom: dom,
        svgNode: svgToOperate,
        d3Selection: d3Instance.select(svgNode),
      })
      const renderedHtmlString = clone(isString(result) ? result : svgToOperate.outerHTML)
      return renderOptions.asBase64 ? toSvgBase64(renderedHtmlString) : renderedHtmlString
    } finally {
      svgNode.remove()
    }
  }

  return {
    render,
  }
}
