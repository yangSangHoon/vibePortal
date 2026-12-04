import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const root = (path) => fileURLToPath(new URL(path, import.meta.url))

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // `vite build --mode app` → 안드로이드 앱(Capacitor)용: 주식 배틀만 dist-app/ 루트에 빌드
  if (mode === 'app') {
    return {
      root: root('./stock'),
      envDir: root('.'),
      publicDir: false,
      base: './',
      plugins: [react()],
      build: { outDir: root('./dist-app'), emptyOutDir: true },
    }
  }

  return {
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
  }
})
