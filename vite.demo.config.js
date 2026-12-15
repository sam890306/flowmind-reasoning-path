import fs from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// `npm run build:demo`: the console as a static, read-only demo in dist-demo/.
// It reads the snapshot written by `npm run demo:export` (public/demo/*.json), needs no API and no sign-in,
// and works from any static host and sub-path: relative asset base, hash routing, relative snapshot URLs.
const out = 'dist-demo'

/** No request may leave the page's own folder: drop the web-font stylesheet (the CSS falls back to system fonts). */
const sameOriginOnly = () => ({
  name: 'demo-same-origin',
  transformIndexHtml: (html) => html.replace(/\s*<link[^>]+https?:\/\/[^>]+>/g, '').replace('<title>AutoResearch Console</title>', '<title>AutoResearch Console · demo</title>\n    <link rel="icon" href="data:," />'), // the empty icon stops the browser asking the host root for /favicon.ico
})
/** index.html opens the console directly. */
const consoleAsIndex = () => ({
  name: 'demo-index',
  closeBundle() {
    const src = path.resolve(out, 'console.html')
    if (fs.existsSync(src)) fs.copyFileSync(src, path.resolve(out, 'index.html'))
  },
})

export default defineConfig({
  plugins: [react(), sameOriginOnly(), consoleAsIndex()],
  base: './',
  publicDir: 'public',
  define: { 'import.meta.env.VITE_DEMO': JSON.stringify('1') },
  build: { outDir: out, emptyOutDir: true, rollupOptions: { input: { console: 'console.html' } } },
})
