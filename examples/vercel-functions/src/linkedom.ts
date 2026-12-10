import type { DomWithBody } from 'd3-no-dom'
import { parseHTML } from 'linkedom'

export class Linkedom implements DomWithBody {
  window: { document: Document }

  constructor(html: string) {
    const { document, window } = parseHTML(html)
    this.window = { document }
    Object.assign(this.window, window)
  }
}
