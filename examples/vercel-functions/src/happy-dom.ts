import type { DomWithBody } from 'd3-no-dom'
import { Window } from 'happy-dom'

// happy-dom ships its own DOM types instead of TypeScript's lib.dom types. Both describe the
// same objects, so the document is typed as lib.dom's Document here, in this one place.
export class HappyDom implements DomWithBody {
  window: { document: Document }

  constructor(html: string) {
    const window = new Window()
    window.document.write(html)
    this.window = { document: window.document as unknown as Document }
  }
}
