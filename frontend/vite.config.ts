/// <reference types="vitest/config" />
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    exclude: ['e2e/**', 'node_modules/**'],
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  server: {
    host: '127.0.0.1',
    port: 3847,
    proxy: {
      '/api': { target: 'http://127.0.0.1:3848', changeOrigin: true },
      '/health': { target: 'http://127.0.0.1:3848', changeOrigin: true },
    },
  },
  preview: {
    host: '127.0.0.1',
    port: 3847,
  },
})
