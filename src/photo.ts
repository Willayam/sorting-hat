import { canvas, context } from './assets'
import { print } from './card'
import { Stage } from './stage'
import { type House, houses } from './stories'

function jpeg(canvas: HTMLCanvasElement) {
  return new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/jpeg', 0.965))
}

export class Photo {
  inscription = ''
  private card = canvas(1, 1)
  private cardUrl = ''
  private best = -Infinity
  private shot = canvas(1, 1)
  private blob?: Blob
  private encoding?: Promise<Blob | undefined>
  private last = 0
  private url = ''
  private id = 0
  saved = false
  get exists() {
    return this.best !== -Infinity
  }
  get preview() {
    return this.url
  }
  clear() {
    this.id++
    this.encoding = undefined
    this.inscription = ''
    if (this.cardUrl) URL.revokeObjectURL(this.cardUrl)
    this.cardUrl = ''
    context(this.card).clearRect(0, 0, this.card.width, this.card.height)
    context(this.shot).clearRect(0, 0, this.shot.width, this.shot.height)
    if (this.url) URL.revokeObjectURL(this.url)
    this.blob = undefined
    this.url = ''
    this.best = -Infinity
    this.saved = false
    this.last = 0
  }
  capture(stage: Stage, t: number, age: number, force = false) {
    const focus = stage.tracker.focus
    const f = focus.head
    if (this.encoding || !f || f.estimated || t - focus.seen > 0.19 || (!force && t - this.last < 0.135))
      return false
    this.last = t
    // Prefer open eyes, a smile, and the moment when both banners are unfurled.
    const score =
      f.open +
      f.smile * 0.4 -
      Math.abs(f.yaw) * 0.081 -
      Math.abs(f.roll) * 0.059 -
      Math.max(0, 1.9 - age) * 0.33 -
      Math.abs(age - 2.46) * 0.017
    if (!force && this.best >= score) return false
    if (this.card.width !== print.width) this.card = canvas(print.width, print.height)
    if (!stage.printCard(context(this.card), this.inscription)) return false
    this.best = score
    this.saved = false
    const s = stage.screen
    if (this.shot.width !== s.width || this.shot.height !== s.height) this.shot = canvas(s.width, s.height)
    context(this.shot).drawImage(s, 0, 0)
    this.blob = undefined
    return true
  }
  async prepare() {
    if (!this.exists) return
    if (this.blob) return this.blob
    this.encoding ??= this.encode()
    return this.encoding
  }
  private async encode() {
    const id = this.id
    const [b, card] = await Promise.all([jpeg(this.shot), jpeg(this.card)])
    if (id !== this.id) return
    this.encoding = undefined
    if (!b) return
    if (this.cardUrl) URL.revokeObjectURL(this.cardUrl)
    this.cardUrl = card ? URL.createObjectURL(card) : ''
    this.blob = b
    if (this.url) URL.revokeObjectURL(this.url)
    this.url = URL.createObjectURL(b)
    return b
  }
  async save(house: House) {
    const id = this.id
    const frame = this.blob || (await this.prepare())
    if (id !== this.id || !frame) throw Error('Missing portrait')
    const link = document.createElement('a')
    link.href = this.cardUrl || this.url
    link.download = 'Sorting-Hat-' + houses[house].name + '.jpg'
    link.click()
    this.saved = true
  }
}
