import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Two pages: index.html (reasoning-path demo) and console.html (AutoResearch console).
// In dev, /api is proxied to the local API server (server/dev.js).
export default defineConfig({
  plugins: [react()],
  base: './',
  // public/ holds only the demo snapshot (public/demo): it ships with `npm run build:demo`, never with the normal build.
  publicDir: false,
  // A literal, so the demo-only branches fold away in the normal build (VITE_DEMO=1 here also works; see vite.demo.config.js).
  define: { 'import.meta.env.VITE_DEMO': JSON.stringify(process.env.VITE_DEMO || '') },
  server: { proxy: { '/api': `http://localhost:${process.env.API_PORT || 8787}` } },
  build: {
    rollupOptions: { input: { main: 'index.html', console: 'console.html' } },
  },
})
