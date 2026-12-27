import { clamp } from './focus'
const custom = import.meta.glob<string>('./voice/*.mp3', { eager: true, import: 'default', query: '?url' })
export const customVoice = (id: string) => custom['./voice/' + id + '.mp3']
const fx = ['hall', 'land', 'spell', 'chime', 'fanfare'] as const
type Fx = (typeof fx)[number]

export type Speech = { open: number; round: number }
const resting: Speech = { open: 0, round: 0 }

export class Sound {
  ac!: AudioContext
  private loaded = new Map<string, Promise<AudioBuffer>>()
  private active = new Set<AudioBufferSourceNode>()
  private music?: GainNode
  private bus!: GainNode
  private wet!: GainNode
  private dry!: GainNode
  private sequence = 0
  private sentence = 0
  private voice?: AudioBufferSourceNode
  private onset = 0
  get elapsed() {
    return this.voice ? this.ac.currentTime - this.onset : 0
  }
  get remaining() {
    return this.voice?.buffer ? this.voice.buffer.duration - this.elapsed : Infinity
  }
  private _mute = false
  private _music = true
  onFailure = (id: string) => console.warn('Missing audio', id)
  get mute() {
    return this._mute
  }
  set mute(b: boolean) {
    this._mute = b
    if (this.bus) this.bus.gain.setTargetAtTime(b ? 0 : 0.89, this.ac.currentTime, 0.022)
  }
  set ambience(b: boolean) {
    this._music = b
    this.unduck()
  }
  initialize() {
    if (!this.ac) {
      const ac = (this.ac = new AudioContext({ latencyHint: 'interactive' }))
      this.bus = ac.createGain()
      this.bus.gain.value = this.mute ? 0 : 0.89
      const peak = ac.createDynamicsCompressor()
      peak.threshold.value = -5
      peak.knee.value = 6
      peak.ratio.value = 8
      this.bus.connect(peak).connect(ac.destination)
      this.dry = ac.createGain()
      this.dry.connect(this.bus)
      const reverb = ac.createConvolver()
      const room = ac.createBuffer(2, Math.floor(ac.sampleRate * 1.9), ac.sampleRate)
      for (let n = 0; n < 2; n++) {
        const d = room.getChannelData(n)
        for (let i = Math.floor(0.038 * ac.sampleRate); i < d.length; i++) {
          d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.8) * 0.62
        }
      }
      reverb.buffer = room
      this.wet = ac.createGain()
      this.wet.gain.value = 0.18
      this.dry.connect(reverb).connect(this.wet).connect(this.bus)
    }
    return this.ac.resume()
  }
  private get(id: string) {
    if (!this.loaded.has(id)) {
      const path = fx.includes(id as Fx) ? 'sounds/' + id + '.mp3' : customVoice(id) || 'voice/' + id + '.mp3'
      const p = fetch(path)
        .then(async (r) => {
          if (!r.ok) throw new Error('Missing clip ' + id)
          return this.ac.decodeAudioData(await r.arrayBuffer())
        })
        .catch((e) => {
          this.loaded.delete(id)
          throw e
        })
      this.loaded.set(id, p)
    }
    return this.loaded.get(id)!
  }
  preload(ids: readonly string[]) {
    if (!this.ac) return Promise.resolve([])
    return Promise.allSettled(ids.map((id) => this.get(id)))
  }
  private play(buffer: AudioBuffer, dest: AudioNode, gain = 1, loop = false) {
    const s = this.ac.createBufferSource(),
      g = this.ac.createGain()
    s.buffer = buffer
    s.loop = loop
    g.gain.value = gain
    s.connect(g).connect(dest)
    this.active.add(s)
    s.addEventListener(
      'ended',
      () => {
        s.disconnect()
        g.disconnect()
        this.active.delete(s)
      },
      { once: true },
    )
    s.start()
    return s
  }
  async start() {
    const token = this.sequence
    const buffer = await this.get('hall').catch(() => null)
    if (!buffer || token !== this.sequence || this.music) return
    this.music = this.ac.createGain()
    this.music.connect(this.bus)
    this.music.gain.value = 0
    this.play(buffer, this.music, 1, true)
    this.unduck()
  }
  private unduck() {
    this.music?.gain.setTargetAtTime(
      this._music ? (this.voice?.buffer?.duration ? 0.21 : 0.41) : 0,
      this.ac.currentTime,
      0.25,
    )
  }
  async cue(fx: Fx, gain = 1) {
    const token = this.sequence
    const b = await this.get(fx).catch(() => null)
    if (b && token === this.sequence && this._music) this.play(b, this.bus, gain)
  }
  async say(id: string) {
    this.skip()
    const token = this.sentence
    let b
    try {
      b = await this.get(id)
    } catch {
      this.onFailure(id)
      return false
    }
    if (token !== this.sentence) return false
    this.wet.gain.value = b.duration < 2 ? 0.37 : 0.16
    this.onset = this.ac.currentTime
    const src = (this.voice = this.play(b, this.dry))
    this.unduck()
    await new Promise<void>((ok) => (src.onended = () => ok()))
    if (this.voice === src) {
      this.voice = undefined
      this.unduck()
    }
    return true
  }
  // Measure only the original voice, never the room, music or reverb.
  // Read just ahead of the sound to allow for the inertia of the folds.
  articulation(): Speech {
    const buffer = this.voice?.buffer
    if (!buffer) return resting
    const r = buffer.sampleRate
    const start = Math.floor(r * (this.elapsed + 0.007))
    const end = Math.min(buffer.length, start + Math.ceil(r * 0.038))
    if (start + 2 >= end) return resting
    const data = buffer.getChannelData(0)
    let energy = 0,
      change = 0
    for (let i = start + 1; i < end; i++) {
      const current = data[i]
      const delta = current - data[i - 1]
      energy += current * current
      change += delta * delta
    }
    const rms = Math.sqrt(energy / (end - start))
    if (rms < 0.013) return resting
    // Low, resonant syllables tend to purse the mouth. Bright consonants
    // barely open it. This is a continuous approximation, independent of text.
    const brightness = (Math.sqrt(change / energy) * r) / (2 * Math.PI)
    const hiss = clamp((brightness - 1700) / 2900)
    const open = Math.pow(clamp((rms - 0.013) / 0.232), 0.81) * (1 - 0.63 * hiss)
    const round = clamp((940 - brightness) / 590) * clamp((rms - 0.023) * 10.8)
    return { open, round }
  }
  skip() {
    this.sentence++
    this.voice?.stop()
    this.voice = undefined
    this.unduck()
  }
  endCues() {
    for (const s of this.active) if (s !== this.voice && !s.loop) s.stop()
  }
  reset() {
    this.sequence++
    this.sentence++
    for (const s of this.active) s.stop()
    this.active.clear()
    this.voice = undefined
    this.music?.disconnect()
    this.music = undefined
  }
}
