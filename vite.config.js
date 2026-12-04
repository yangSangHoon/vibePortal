import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const root = (path) => fileURLToPath(new URL(path, import.meta.url))

// https://vite.dev/config/
export default defineConfig({
  base: '/vibePortal/',
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        main: root('./index.html'),
        stock: root('./stock/index.html'), // 주식 배틀 → /vibePortal/stock/
      },
    },
  },
})
