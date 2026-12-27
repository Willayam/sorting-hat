/* global AudioWorkletProcessor, sampleRate, registerProcessor */
// Send 20 ms frames at 16 kHz. No microphone audio reaches the speakers.
class Microphone extends AudioWorkletProcessor {
  constructor() {
    super()
    this.data = new Float32Array(320)
    this.pos = this.phase = 0
    this.active = true
    this.port.onmessage = () => {
      this.active = false
    }
  }
  process(inputs) {
    if (!this.active) return false
    const channel = inputs[0]?.[0]
    if (!channel) return true
    for (const sample of channel) {
      this.phase += 16000
      if (this.phase < sampleRate) continue
      this.phase -= sampleRate
      this.data[this.pos++] = sample
      if (this.pos === 320) {
        this.port.postMessage(this.data, [this.data.buffer])
        this.data = new Float32Array(320)
        this.pos = 0
      }
    }
    return true
  }
}
registerProcessor('hat-microphone', Microphone)
