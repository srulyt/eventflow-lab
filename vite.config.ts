import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    // The entry chunk carries the in-browser mock backend (seeds + MSW handlers, including every idea's
    // seed/handlers). It grows as students add ideas; 750 kB (~200 kB gzip) is acceptable for a prototype.
    chunkSizeWarningLimit: 750,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/@faker-js/faker/')) return 'fixture-generator'
          if (id.includes('/src/mocks/fixtures/')) return 'agenda-fixtures'
          if (id.includes('/node_modules/recharts/') || id.includes('/node_modules/victory-vendor/')) return 'charts'
          if (id.includes('/node_modules/msw/') || id.includes('/node_modules/@mswjs/')) return 'mock-worker'
          if (/\/node_modules\/(?:react|react-dom|scheduler)\//.test(id)) return 'react'
          if (/\/node_modules\/(?:radix-ui|@radix-ui|@floating-ui)\//.test(id)) return 'ui-primitives'
        },
        onlyExplicitManualChunks: true,
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
})
