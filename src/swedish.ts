// Recognition is opt-in. The worker holds the Swedish model across the
// questions of one round. The microphone only lives for a single answer.
export class Swedish {
  private worker?: Worker
  private approved = false
  private worklet?: Promise<void>

  close() {
    this.worker?.terminate()
    this.worker = undefined
  }

  private send(samples: Float32Array | null, signal: AbortSignal) {
    signal.throwIfAborted()
    const worker = (this.worker ??= new Worker(new URL('speech/decoder.js', document.baseURI), {
      type: 'module',
    }))
    return new Promise<string>((resolve, reject) => {
      const finish = (text?: string) => {
        worker.onmessage = worker.onerror = null
        signal.removeEventListener('abort', failed)
        clearTimeout(timeout)
        if (typeof text === 'string') resolve(text)
        else {
          this.close()
          reject(new Error('Speech unavailable'))
        }
      }
      const failed = () => finish()
      const timeout = setTimeout(failed, samples ? 20000 : 60000)
      signal.addEventListener('abort', failed)
      worker.onmessage = ({ data }) => finish(data.ready ? '' : data.text)
      worker.onerror = failed
      worker.postMessage(samples, samples ? [samples.buffer] : [])
    })
  }

  async answer(ac: AudioContext, status: (text: string) => void, signal: AbortSignal) {
    if (!this.approved) {
      this.approved = confirm('Hämta svenskt talstöd (35 MB)? Din röst stannar på din enhet.')
      if (!this.approved) return
    }
    await ac.resume()
    if (!this.worker) {
      status('Hämtar talstöd…')
      await this.send(null, signal)
    }
    if (!this.worklet) {
      this.worklet = ac.audioWorklet.addModule('speech/pcm.js').catch((error) => {
        this.worklet = undefined
        throw error
      })
    }
    await this.worklet
    signal.throwIfAborted()
    status('Öppnar mikrofonen…')
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
      video: false,
    })
    let samples
    try {
      // Permission may have arrived after someone tapped an answer.
      signal.throwIfAborted()
      status('Lyssnar…')
      samples = await record(ac, stream, signal)
    } finally {
      for (const track of stream.getTracks()) track.stop()
    }
    if (!samples) return ''
    status('Tänker…')
    return this.send(samples, signal)
  }
}

async function record(ac: AudioContext, stream: MediaStream, signal: AbortSignal) {
  const mic = ac.createMediaStreamSource(stream)
  const filter = ac.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 7200
  const node = new AudioWorkletNode(ac, 'hat-microphone')
  mic.connect(filter).connect(node).connect(ac.destination)
  const frames: Float32Array[] = []
  let loud = 0,
    quiet = 0,
    speaking = false
  let done!: () => void
  const stopped = new Promise<void>((resolve) => {
    done = resolve
  })
  const limit = setTimeout(done, 7500)
  signal.addEventListener('abort', done)
  node.port.onmessage = ({ data }: MessageEvent<Float32Array>) => {
    frames.push(data)
    let energy = 0
    for (const x of data) energy += x * x
    const voice = Math.sqrt(energy / data.length) >= 0.005
    quiet = voice ? 0 : quiet + 1
    loud = voice ? loud + 1 : Math.max(0, loud - 1)
    if (loud >= 3) speaking = true
    // Keep 240 ms before the first syllable. End after 500 ms of
    // silence or five seconds of speech, even in a noisy room.
    if (!speaking && frames.length > 12) frames.shift()
    if (speaking && (quiet >= 25 || frames.length >= 250)) done()
  }
  await stopped
  clearTimeout(limit)
  signal.removeEventListener('abort', done)
  node.port.onmessage = null
  node.port.postMessage('stop')
  node.port.close()
  node.disconnect()
  filter.disconnect()
  mic.disconnect()
  signal.throwIfAborted()
  if (!speaking) return
  const clip = new Float32Array(frames.length * 320)
  frames.forEach((frame, i) => clip.set(frame, i * 320))
  const peak = clip.reduce((max, sample) => Math.max(max, Math.abs(sample)), 0)
  if (peak < 0.25) {
    const gain = Math.min(20, 0.35 / peak)
    for (let i = 0; i < clip.length; i++) clip[i] *= gain
  }
  return clip
}
