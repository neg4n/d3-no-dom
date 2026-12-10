const CHUNK_SIZE = 0x80_00

export function toSvgBase64(svg: string): string {
  // btoa takes one byte per character, so the svg is encoded as UTF-8 first. Text outside
  // Latin-1, such as "zł" or emoji, would make btoa throw.
  const bytes = new TextEncoder().encode(svg)
  let binary = ''
  for (let offset = 0; offset < bytes.length; offset += CHUNK_SIZE) {
    binary += String.fromCodePoint(...bytes.subarray(offset, offset + CHUNK_SIZE))
  }
  return `data:image/svg+xml;base64,${btoa(binary)}`
}
