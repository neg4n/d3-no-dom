import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// Geist Regular from the `geist` package, under the SIL Open Font License (fonts/OFL.txt).
export const FONT_FAMILY = 'Geist'
export const FONT_PATH = fileURLToPath(new URL('../fonts/Geist-Regular.ttf', import.meta.url))
export const FONT_DATA = readFileSync(FONT_PATH)
