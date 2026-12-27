import type { Tracker } from './tracker'

// The camera is only requested after the visitor chooses to wear the hat.
// A late permissions response must never reopen a closed ceremony.
export class Camera {
  private stream?: MediaStream
  private video = document.createElement('video')
  private request = 0

  constructor(private tracker: Tracker) {
    this.video.playsInline = true
    this.video.muted = true
  }

  async open() {
    this.close()
    const request = this.request
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
    })
    if (request !== this.request) {
      stream.getTracks().forEach((track) => track.stop())
      return
    }
    this.stream = stream
    stream.getVideoTracks()[0].onended = () => {
      if (request === this.request) this.tracker.onFailure('Camera disconnected')
    }
    this.video.srcObject = stream
    await this.video.play()
    if (request !== this.request) return
    this.tracker.mirror = true
    this.tracker.attach(this.video)
    await this.tracker.open()
  }

  close() {
    this.request++
    this.stream?.getTracks().forEach((track) => track.stop())
    this.stream = undefined
    this.video.srcObject = null
    this.tracker.dispose()
  }
}
