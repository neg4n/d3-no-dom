import { Window } from 'happy-dom'

// d3-no-dom creates its DOM with `new domProvider(html)` and reads `window.document`.
// happy-dom ships its own DOM types instead of TypeScript's lib.dom types. Both describe the
// same objects, so the document is typed as lib.dom's Document here, in this one place.
export class HappyDom {
  window: { document: Document }

  constructor(html: string) {
    const window = new Window()
    window.document.write(html)
    this.window = { document: window.document as unknown as Document }
  }
}
