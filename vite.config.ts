import { defineConfig } from 'vite'
import { speechAssets } from './speech-assets'

const headers = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
}

export default defineConfig({
  base: './',
  plugins: [speechAssets()],
  server: { headers },
  preview: { headers },
  worker: { format: 'es' },
  build: { target: 'es2022', rollupOptions: { output: { manualChunks: { three: ['three'] } } } },
})
