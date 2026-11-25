import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  // Relatieve paden, zodat de build werkt op https://<naam>.github.io/<repo>/
  base: './',
  plugins: [vue()],
  // TensorFlow.js is groot (~1 MB); dat is normaal voor een ML-app.
  build: { chunkSizeWarningLimit: 1200 },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
