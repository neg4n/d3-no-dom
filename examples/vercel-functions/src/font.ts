import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// Geist Regular from the `geist` package, under the SIL Open Font License (fonts/OFL.txt).
// resvg and satori draw text only with the font files you give them, and both read TTF or
// OTF, not WOFF2. `new URL(..., import.meta.url)` lets Vercel include the file in the function.
export const FONT_FAMILY = 'Geist'
export const FONT_PATH = fileURLToPath(new URL('../fonts/Geist-Regular.ttf', import.meta.url))
export const FONT_DATA = readFileSync(FONT_PATH)
