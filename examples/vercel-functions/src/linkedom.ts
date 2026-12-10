import { parseHTML } from 'linkedom'

// d3-no-dom creates its DOM with `new domProvider(html)` and reads `window.document`.
// linkedom exposes parseHTML() instead, so this class gives it that shape.
export class Linkedom {
  window: { document: Document }

  constructor(html: string) {
    const { document, window } = parseHTML(html)
    this.window = { document }
    Object.assign(this.window, window)
  }
}
