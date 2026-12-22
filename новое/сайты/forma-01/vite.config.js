import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Relative base + in-browser demo API: the built site is a plain static bundle
// that runs from any sub-folder (GitHub Pages, local preview) without a server.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
  },
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 1200,
  },
})
