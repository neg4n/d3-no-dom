import { safeHtml } from 'common-tags'
import type * as D3 from 'd3'
import { toSvgBase64 } from './utils.js'

type Promisable<T> = T | PromiseLike<T>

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

// An option that is missing or undefined gets its default.
export interface PrepareSvgServerSideRenderOptions {
  svg?:
    | {
        width?: number | undefined
        height?: number | undefined
        viewBox?: SvgViewbox | undefined
      }
    | undefined
  safe?: boolean | undefined
  asBase64?: boolean | undefined
}

interface ResolvedRenderOptions {
  svg: {
    width: number
    height: number
    viewBox: SvgViewbox
  }
  safe: boolean
  asBase64: boolean
}

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg'
const XMLNS_NAMESPACE = 'http://www.w3.org/2000/xmlns/'

const DEFAULT_RENDER_OPTIONS: ResolvedRenderOptions = {
  svg: {
    width: 100,
    height: 100,
    viewBox: '0 0 100 100',
  },
  safe: true,
  asBase64: false,
}

function resolveRenderOptions(options: PrepareSvgServerSideRenderOptions): ResolvedRenderOptions {
  const defaults = DEFAULT_RENDER_OPTIONS
  return {
    svg: {
      width: options.svg?.width ?? defaults.svg.width,
      height: options.svg?.height ?? defaults.svg.height,
      viewBox: options.svg?.viewBox ?? defaults.svg.viewBox,
    },
    safe: options.safe ?? defaults.safe,
    asBase64: options.asBase64 ?? defaults.asBase64,
  }
}

// Wraps the svg node handed to the render function in safe mode. Writes to innerHTML are
// escaped, so markup lands as text. Writes to outerHTML are ignored: they would replace the
// node the renderer reads. Every other read and write goes to the node itself, because DOM
// implementations such as jsdom 30+ reject getters and methods called on a proxy.
function createSafeSvgNode(svgNode: SVGSVGElement): SVGSVGElement {
  return new Proxy(svgNode, {
    get(target, property) {
      const value: unknown = Reflect.get(target, property, target)
      return typeof value === 'function' ? value.bind(target) : value
    },
    set(target, property, value) {
      if (property === 'outerHTML') {
        return true
      }
      if (property === 'innerHTML' && typeof value === 'string') {
        return Reflect.set(target, property, safeHtml`${value}`, target)
      }
      return Reflect.set(target, property, value, target)
    },
  })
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
    const renderOptions = resolveRenderOptions(options)
    const svgNode = dom.window.document.createElementNS(SVG_NAMESPACE, 'svg')
    // DOM libraries serialize an element of an HTML document without its namespace. Without
    // xmlns, the markup is not an SVG file: resvg rejects it and <img> data URLs show nothing.
    svgNode.setAttributeNS(XMLNS_NAMESPACE, 'xmlns', SVG_NAMESPACE)
    svgNode.setAttribute('width', `${renderOptions.svg.width}`)
    svgNode.setAttribute('height', `${renderOptions.svg.height}`)
    svgNode.setAttribute('viewBox', `${renderOptions.svg.viewBox}`)

    // Every render gets its own node, so concurrent renders on one renderer never share one.
    dom.window.document.body.append(svgNode)
    try {
      const result = await fn({
        currentDom: dom,
        svgNode: renderOptions.safe ? createSafeSvgNode(svgNode) : svgNode,
        d3Selection: d3Instance.select(svgNode),
      })
      const markup = typeof result === 'string' ? result : svgNode.outerHTML
      return renderOptions.asBase64 ? toSvgBase64(markup) : markup
    } finally {
      svgNode.remove()
    }
  }

  return {
    render,
  }
}
