/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  // Only scan the app's own entry. public/cozy-world.html is a standalone page that loads
  // its libraries from a CDN import map, which Vite's dependency scanner can't resolve.
  optimizeDeps: { entries: ['index.html'] },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
  },
})
