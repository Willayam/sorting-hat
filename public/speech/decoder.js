// One dedicated worker per ceremony. Only the two local model parts and
// the matching WebAssembly runtime are fetched. Audio never becomes a URL.
import { configureWasm, initWhisper } from './runtime/index.js'

const threads = self.crossOriginIsolated && typeof SharedArrayBuffer !== 'undefined'
configureWasm({ worker: false, threads, printErr: () => {} })

async function load() {
  const parts = await Promise.all(
    ['kb-tiny-1.bin', 'kb-tiny-2.bin'].map(async (name) => {
      const file = await fetch(new URL(name, import.meta.url), { redirect: 'error' })
      if (!file.ok) throw Error('Missing Swedish speech model')
      return file.blob()
    }),
  )
  const model = new Blob(parts)
  if (model.size !== 29875738) throw Error('Incomplete Swedish speech model')
  const filePath = URL.createObjectURL(model)
  try {
    return await initWhisper({ filePath, worker: false, useGpu: false, cacheModel: false })
  } finally {
    URL.revokeObjectURL(filePath)
  }
}

let recognizer
self.onmessage = async ({ data }) => {
  try {
    if (!data) {
      recognizer = await load()
      self.postMessage({ ready: true })
      return
    }
    const { result, segments } = await recognizer.transcribeData(data, {
      language: 'sv',
      singleSegment: true,
      bestOf: 1,
      maxTokens: 20,
      temperature: 0,
      temperatureInc: 0,
      audioCtx: 0,
      maxThreads: threads ? Math.min(navigator.hardwareConcurrency || 2, 4) : 1,
    }).promise
    const first = segments[0]
    const quiet = !first || first.noSpeechProb > 0.7 || first.avgLogprob < -1.1
    self.postMessage({ text: quiet ? '' : result })
  } catch {
    self.postMessage({ error: true })
  }
}
