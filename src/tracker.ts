import { Focus, type Head } from './focus'
import { image } from './assets'

type Result = {
  type: 'frame'
  time: number
  faces: Head[]
  matte?: ImageBitmap
  crop?: { x: number; y: number; n: number }
  frame: ImageBitmap
}
type Reply = Result | { type: 'ready'; cutout: boolean } | { type: 'error'; message: string }

export class Tracker {
  focus = new Focus()
  source: HTMLVideoElement | HTMLImageElement | null = null
  latest: Result | null = null
  segmented = true
  mirror = true
  available = false
  onFailure = (message: string) => {
    console.error(message)
  }
  private worker: Worker | null = null
  private opening: Promise<void> | undefined
  private pending = false
  private sequence = 0
  private sent = -1
  private time = 0
  private manual = false

  open() {
    if (this.opening) return this.opening
    this.opening = new Promise<void>((ok, fail) => {
      const w = new Worker(new URL('./vision.worker.ts', import.meta.url), { type: 'module' })
      this.worker = w
      const timer = setTimeout(() => fail(new Error('Spårningen tog för lång tid.')), 25000)
      const reject = (e: unknown) => {
        clearTimeout(timer)
        this.pending = false
        if (this.available) this.onFailure(String(e))
        else fail(e)
      }
      w.onerror = (e) => reject(new Error(e.message || 'Kunde inte starta spårning.'))
      w.onmessage = ({ data: r }: MessageEvent<Reply>) => {
        if (r.type === 'error') return reject(new Error(r.message))
        if (r.type === 'ready') {
          this.available = true
          this.segmented = r.cutout
          clearTimeout(timer)
          ok()
          return
        }
        this.pending = false
        if (this.sent !== this.sequence || !this.source) {
          r.frame.close()
          r.matte?.close()
          return
        }
        this.latest?.frame.close()
        this.latest?.matte?.close()
        this.latest = r
        this.focus.update(r.faces, r.frame.width, r.frame.height, performance.now() / 1000)
      }
      w.postMessage({ url: new URL('./models/', document.baseURI).href })
    })
    return this.opening
  }

  async rehearse() {
    // The stand-in is always the same. Reuse its landmarks to keep the phone preview light.
    this.detach()
    const token = this.sequence
    const [guest, data] = await Promise.all([
      image('guest'),
      fetch('models/guest.json').then((r) => r.json()),
    ])
    if (token !== this.sequence) return
    const alpha = atob(data.weights)
    const matte = new ImageData(256, 256)
    for (let i = 0; i < alpha.length; i++) matte.data[4 * i + 3] = alpha.charCodeAt(i)
    const [mask, frame] = await Promise.all([createImageBitmap(matte), createImageBitmap(guest)])
    if (token !== this.sequence) {
      mask.close()
      frame.close()
      return
    }
    const time = performance.now() / 1000
    this.source = guest
    this.manual = true
    this.mirror = false
    this.latest = { type: 'frame', time, faces: data.faces, crop: data.crop, matte: mask, frame }
    this.focus.update(data.faces, frame.width, frame.height, time)
  }
  attach(el: HTMLVideoElement | HTMLImageElement) {
    this.detach()
    this.source = el
    this.manual = el instanceof HTMLImageElement
  }
  async tick(t: number) {
    const s = this.source
    if (this.manual && this.latest) {
      this.focus.seen = t
      return
    }
    if (!s || !this.available || this.pending || t - this.time < 0.03) return
    if (s instanceof HTMLVideoElement && (s.readyState < 2 || !s.videoWidth)) return
    this.time = t
    this.pending = true
    const token = (this.sent = this.sequence)
    try {
      const frame = await createImageBitmap(s)
      if (token !== this.sequence) {
        frame.close()
        this.pending = false
        return
      }
      this.worker!.postMessage(
        {
          frame,
          time: Math.round(t * 1000),
          cutout: this.segmented,
          locked: this.focus.locked,
          prior: this.focus.head,
        },
        [frame],
      )
    } catch (error) {
      this.pending = false
      if (this.source === s) this.onFailure(String(error))
    }
  }
  detach() {
    this.sequence++
    this.focus.clear()
    this.source = null
    this.manual = false
    this.latest?.frame.close()
    this.latest?.matte?.close()
    this.latest = null
  }
  dispose() {
    this.detach()
    this.worker?.terminate()
    this.worker = null
    this.opening = undefined
    this.available = false
    this.pending = false
  }
}
