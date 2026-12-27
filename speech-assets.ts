import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import type { Plugin } from 'vite'

// The Emscripten loaders locate their WASM and worker files relative to
// import.meta.url. Keep these paths intact, even in a subdirectory.
export function speechAssets(base = ''): Plugin {
  const root = dirname(createRequire(import.meta.url).resolve('@fugood/node-whisper-wasm'))
  const prefix = base + 'speech/runtime/'
  const files = [
    'index.js',
    'wasm/whisper-node.js',
    'wasm/whisper-node.wasm',
    'wasm/whisper-node.threads.js',
    'wasm/whisper-node.threads.wasm',
  ]
  return {
    name: 'local-speech-assets',
    configureServer(server) {
      server.middlewares.use('/' + prefix, (req, res, next) => {
        const file = (req.url || '').slice(1).split('?')[0]
        if (!files.includes(file)) return next()
        res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp')
        res.setHeader('Content-Type', file.endsWith('.wasm') ? 'application/wasm' : 'text/javascript')
        res.end(readFileSync(join(root, file)))
      })
    },
    generateBundle() {
      for (const file of files)
        this.emitFile({ type: 'asset', fileName: prefix + file, source: readFileSync(join(root, file)) })
    },
  }
}
