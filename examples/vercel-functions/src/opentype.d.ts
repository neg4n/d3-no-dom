// opentype.js 2 ships no types, and Node.js finds no named exports in its CommonJS main
// entry. Its ESM build has them, with the API that @types/opentype.js describes.
declare module 'opentype.js/dist/opentype.mjs' {
  export * from 'opentype.js'
}
