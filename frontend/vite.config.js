import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// In development the UI runs on :5173 and forwards API calls to FastAPI on :8000.
const API_URL = process.env.API_URL || 'http://127.0.0.1:8000'
const apiPaths = ['/search', '/generate', '/history', '/documents', '/health']

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: Object.fromEntries(apiPaths.map((path) => [path, API_URL])),
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
    restoreMocks: true,
  },
})
