import { t, virtue } from './language'
import { canvas, context, image, cover, caption, foil, ornament, radial, type Ctx } from './assets'
import { clamp, mix, range, smooth } from './focus'
import { Hat, type Attitude } from './hat'
import { Magic, flag } from './magic'
import { type Speech } from './sound'
import { Tracker } from './tracker'
import { paintCard } from './card'
import { scarf } from './scarf'
import { houses, type House } from './stories'

const { sin, min, max, exp } = Math
export type Phase =
  | 'welcome'
  | 'setup'
  | 'waiting'
  | 'landing'
  | 'speaking'
  | 'listening'
  | 'chosen'
  | 'reason'
  | 'thinking'
  | 'reveal'
  | 'result'
  | 'lost'
export type Direction = {
  phase: Phase
  since: number
  entrance: number
  reveal: number
  house?: House
  choice?: { u: number; v: number }
  speech: Speech
}

export class Stage {
  hat = new Hat()
  tracker = new Tracker()
  private hall!: HTMLImageElement
  private banners!: HTMLImageElement
  private magic = new Magic()
  private back = canvas(16, 16)

  private quiet = matchMedia('(prefers-reduced-motion: reduce)').matches
  private portrait = canvas(16, 16)
  private lastFrame: ImageBitmap | null = null
  private recent = 0
  private width = 0
  private viewX = 0
  private viewY = 0

  private titleKey = ''
  private title = canvas(1, 1)
  private primary = canvas(1, 1)
  private main: Ctx
  private pose?: {
    x: number
    y: number
    py: number
    face: number
    tilt: number
    unit: number
    t: number
    house: House
  }
  private scale = 1
  widthUnits = 1920
  ready = false
  raise = 0
  hatSize = 1
  get screen() {
    return this.output
  }
  constructor(private output: HTMLCanvasElement) {
    this.main = context(output)
  }
  async load() {
    const a = await Promise.all([image('hall'), image('pennants'), this.hat.load()])
    this.hall = a[0]
    this.banners = a[1]
    this.resize()
    this.ready = true
  }
  resize() {
    const aspect = this.output.clientWidth / Math.max(1, this.output.clientHeight)
    const w = aspect * 1080
    const scale = Math.min(
      1.22,
      2130 / w,
      Math.max(0.92, (Math.min(devicePixelRatio, 2) * this.output.clientHeight) / 1080),
    )
    this.widthUnits = w
    this.scale = scale
    this.output.width = Math.round(w * scale)
    this.output.height = Math.round(1080 * scale)
    this.back = canvas(this.output.width, this.output.height)
    this.primary = canvas(this.output.width, this.output.height)
    const b = context(this.back)
    b.scale(scale, scale)
    cover(b, this.hall, w, 1080)
    b.fillStyle = '#07091938'
    b.fillRect(0, 0, w, 1080)
    const g = b.createRadialGradient(w / 2, 441, 156, w / 2, 435, Math.hypot(w * 0.5, 650))
    g.addColorStop(0, '#080e1900')
    g.addColorStop(0.75, '#06091c36')
    g.addColorStop(1, '#020407b6')
    b.fillStyle = g
    b.fillRect(0, 0, w, 1080)
    this.titleKey = ''
  }

  clearPortrait() {
    this.pose = undefined
    this.lastFrame = null
    this.recent = this.width = 0
    context(this.portrait).clearRect(0, 0, this.portrait.width, this.portrait.height)
    context(this.primary).clearRect(0, 0, this.primary.width, this.primary.height)
  }

  private preparePerson() {
    const frame = this.tracker.latest
    if (!frame || this.lastFrame === frame.frame) return
    this.lastFrame = frame.frame
    const { width: w, height: h } = frame.frame
    if (this.portrait.width !== w || this.portrait.height !== h) this.portrait = canvas(w, h)
    const c = context(this.portrait)
    c.save()
    c.clearRect(0, 0, w, h)
    c.drawImage(frame.frame, 0, 0)
    if (frame.matte) {
      c.globalCompositeOperation = 'destination-in'
      const box = frame.crop!
      c.drawImage(frame.matte, box.x, box.y, box.n, box.n)
    }
    c.restore()
  }

  private person(c: Ctx, w: number, t: number, state: Direction) {
    const focus = this.tracker.focus,
      head = focus.head,
      frame = this.tracker.latest
    if (!head || !frame || t - focus.seen > 0.48) return null
    if (!focus.dropped) this.preparePerson()
    if (!this.lastFrame) return null
    const fw = this.portrait.width,
      fh = this.portrait.height
    const mirror = this.tracker.mirror ? -1 : 1
    const dist = t - this.recent > 0.48 || !this.width ? 1 : 1 - exp(-5.4 * max(0, t - this.recent))
    this.recent = t
    this.width = mix(this.width, head.w, dist)
    this.viewX = mix(this.viewX, head.x, dist)
    this.viewY = mix(this.viewY, head.y, dist)
    const fit = min(249, w * 0.329) / max(1, this.hatSize * 0.89)
    const target = fit * (0.965 + clamp(this.width / fh - 0.17, -0.09, 0.12) * 0.41)
    const scale = target / this.width
    const face = head.w * scale
    const a = head.roll * mirror
    const dx = clamp(((this.viewX - fw / 2) / fw) * 1.1, -0.116, 0.116) * min(w, 1310)
    const px = w * 0.5 + (dx + (head.x - this.viewX) * scale) * mirror
    const along =
      (w < 960 ? 382 : 420) + clamp((this.viewY / fh - 0.36) * 160, -30, 36) + (head.y - this.viewY) * scale
    const clearance = face * (1.57 * this.hatSize + 0.039 - this.raise) + 26
    const py = clamp(along, min(clearance, 466), 484)
    const x = px + sin(a) * face * 0.007
    const y = py + face * this.raise
    const house = state.house && houses[state.house]
    const age = t - state.reveal
    const full = house && age > 0
    const yaw = head.yaw * (this.tracker.mirror ? -1 : 1) * 0.92
    const pitch = clamp((head.pitch - 0.086) * 0.49 - 0.024, -0.11, 0.057)
    const seated = y - face * 0.045
    const unit = face * 0.563 * this.hatSize
    const drop = state.entrance > 0 && state.phase !== 'lost' ? range(t - state.entrance, 0.57, 1.31) : 0
    if (drop > 0) {
      this.hat.lining(t, drop, pitch, yaw, -a)
      c.save()
      c.globalAlpha = drop * clamp(1 - (t - focus.seen - 0.18) * 3.3)
      c.drawImage(this.hat.canvas, x - 2.6 * unit, seated - 1.3 * unit, 5.2 * unit, 4.2 * unit)
      c.restore()
    }
    if (full && state.house) this.pose = { x, y: seated, py, face, tilt: a, unit, t, house: state.house }
    const radius = face * 2.7
    const p = context(this.primary)
    p.save()
    p.setTransform(this.scale, 0, 0, this.scale, 0, 0)
    p.clearRect(0, 0, w, 1080)
    p.translate(px, py)
    p.scale(mirror, 1)
    p.drawImage(this.portrait, -head.x * scale, -head.y * scale, fw * scale, fh * scale)
    p.globalCompositeOperation = 'destination-in'
    {
      p.save()
      p.scale(1, 1.58)
      const g = p.createRadialGradient(0, 0.63 * face, 0, 0, 0.63 * face, radius)
      const solid = frame.matte ? 0.45 : 0.31
      g.addColorStop(0, '#ffffff')
      g.addColorStop(solid, '#ffffff')
      g.addColorStop(0.74, frame.matte ? '#ffffffba' : '#ffffff21')
      g.addColorStop(0.98, '#ffffff00')
      p.fillStyle = g
      p.fillRect(-w, -1080, w * 2, 2160)
      p.restore()
    }
    const bottom = (fh - head.y) * scale
    if (bottom < 1110 - py) {
      const cut = p.createLinearGradient(0, bottom - 116, 0, bottom)
      cut.addColorStop(0, '#fff')
      cut.addColorStop(1, '#ffffff00')
      p.fillStyle = cut
      p.fillRect(-w, -1080, w * 2, 2160)
    }
    if (drop > 0) {
      // A soft contact shadow follows the tilted brow, within the silhouette.
      p.translate(0, seated - py)
      p.rotate(a * mirror)
      p.scale(unit, unit)
      // Tuck tall hair into the crown as the brim settles.
      p.globalCompositeOperation = 'destination-out'
      const tuck = p.createLinearGradient(0, -0.17, 0, 0.039)
      tuck.addColorStop(0, '#fff')
      tuck.addColorStop(1, '#fff0')
      p.fillStyle = tuck
      p.globalAlpha = range(drop, 0.45, 0.94)
      p.fillRect(-6, -6, 12, 6.05)
      p.globalCompositeOperation = 'source-atop'
      const bottom = 0.22 - pitch * 1.9
      const shadow = p.createLinearGradient(0, bottom - 0.116, 0, bottom + 0.39)
      shadow.addColorStop(0, '#170c06e0')
      shadow.addColorStop(0.31, '#170c0676')
      shadow.addColorStop(0.8, '#20100512')
      shadow.addColorStop(1, '#20100500')
      p.fillStyle = shadow
      p.globalAlpha = 0.8 * drop
      p.fillRect(-1.48, -0.35, 2.96, bottom + 0.8)
    }
    p.restore()
    c.save()
    const show = state.phase === 'waiting' ? range(t - Math.max(focus.found, state.since), 0.04, 0.36) : 1
    c.globalAlpha = show * clamp(1 - (t - focus.seen - 0.18) * 3.3)
    if (full) {
      // A halo of house light catches the silhouette from behind.
      const d = range(age, 0, 0.79)
      c.globalAlpha *= d
      c.shadowColor = house.light
      c.shadowBlur = 30 * this.scale
      c.drawImage(this.primary, 0, 0, w, 1080)
      c.shadowColor = 'transparent'
      c.globalAlpha = show * clamp(1 - (t - focus.seen - 0.18) * 3.3)
    }
    c.drawImage(this.primary, 0, 0, w, 1080)
    if (full && age > 0.12) {
      c.save()
      const k = range(age, 0.12, 0.98)
      c.globalAlpha *= k
      if (!this.quiet) {
        c.translate((1 - k) * face * 0.56, (1 - k) * face * 0.42)
      }
      const stripe = state.house === 'hufflepuff' ? '#27202c' : house.metal
      scarf(c, px - sin(a) * face * 0.98, py + face * 1.316, face, a, house.color, stripe, t, k)
      c.restore()
    }
    c.restore()
    return { x, y, face, a, pitch, yaw, seated, unit }
  }

  // Recompose the same exposure for a tall print. The head and the house
  // scarf keep their native proportions, independent of the projector aspect.
  printCard(c: Ctx, spoken: string) {
    if (!this.pose) return false
    const { x, y, py, face, tilt, unit, t, house } = this.pose
    const info = houses[house]
    const scale = min(360 / face, 207 / unit)
    const centerY = 684 + (207 - unit * scale) * 0.44
    paintCard(c, house, spoken, this.hall, this.banners, this.magic, () => {
      c.translate(600, centerY)
      c.scale(scale, scale)
      c.translate(-x, -y)
      c.drawImage(this.hat.layer(true), x - 2.6 * unit, y - 1.3 * unit, 5.2 * unit, 4.2 * unit)
      c.shadowColor = info.light + '8f'
      c.shadowBlur = 29
      c.drawImage(this.primary, 0, 0, this.widthUnits, 1080)
      c.shadowColor = 'transparent'
      const stripe = house === 'hufflepuff' ? '#27202c' : info.metal
      scarf(c, x - sin(tilt) * face * 0.987, py + face * 1.316, face, tilt, info.color, stripe, t, 1)
      c.drawImage(this.hat.layer(false), x - 2.6 * unit, y - 3.15 * unit, 5.2 * unit, 4.2 * unit)
    })
    return true
  }

  private award(c: Ctx, w: number, house: House, age: number, still = false) {
    const info = houses[house]
    const v = this.scale
    if (this.titleKey !== house) {
      this.titleKey = house
      this.title = canvas(Math.round(w * v), Math.round(443 * v))
      const q = context(this.title)
      q.scale(v, v)
      const n = w < 990
      const fade = q.createLinearGradient(0, 0, 0, 360)
      fade.addColorStop(0, '#05071300')
      fade.addColorStop(0.38, '#04071577')
      fade.addColorStop(1, '#020616e1')
      q.fillStyle = fade
      q.fillRect(0, 0, w, 443)
      const size = Math.min(145, w * 0.121)
      const y = n ? 177 : 185
      q.shadowColor = '#020419'
      q.shadowBlur = 24
      q.fillStyle = '#ffecc2'
      caption(
        q,
        t('WELCOME TO', 'VÄLKOMMEN TILL'),
        w / 2,
        y - size * 0.64 - 14,
        n ? 21 : 24,
        w * 0.76,
        'ui',
        6,
        600,
      )
      q.shadowBlur = 14
      q.fillStyle = '#573012'
      caption(q, info.name, w / 2, y + 5, size, w * 0.9, 'title', size * 0.044, 700)
      q.shadowColor = info.color
      q.shadowBlur = 33
      q.fillStyle = foil(q, y, size, info.metal)
      caption(q, info.name, w / 2, y, size, w * 0.9, 'title', size * 0.044, 700)
      q.shadowBlur = 10
      q.shadowColor = '#0b0810'
      q.fillStyle = '#ffedcd'
      caption(q, virtue(house), w / 2, y + size * 0.57 + 17, n ? 30 : 37, w * 0.8, 'quote', 1, 600)
      ornament(q, w / 2, y + size * 0.57 + 61, 310, 0.75)
    }
    c.save()
    c.globalAlpha *= range(age, 0.04, 0.57)
    const rise = still || this.quiet ? 0 : 38 * powOut(age)
    c.drawImage(this.title, 0, (w < 990 ? 653 : 694) + rise, w, 443)
    c.restore()
  }

  render(t: number, state: Direction) {
    if (!this.ready) return
    const c = this.main,
      w = this.widthUnits,
      h = 1080,
      narrow = w < 1000
    const phase = state.phase
    const intro = phase === 'welcome' || phase === 'setup'
    const waiting = phase === 'waiting' || phase === 'lost'
    const landing = phase === 'landing'
    const house = state.house && houses[state.house]
    const age = t - state.reveal
    const declared = !!house && age >= 0
    const elapsed = t - state.since
    const time = this.quiet ? 0 : t
    const active = state.entrance > 0 && t >= state.entrance && phase !== 'lost'
    const land = active ? range(t - state.entrance, 0, 0.97) : 0
    const leaving = phase === 'result'
    c.setTransform(this.scale, 0, 0, this.scale, 0, 0)
    c.drawImage(this.back, 0, 0, w, h)
    if (intro) {
      c.fillStyle = '#00061529'
      c.fillRect(0, 0, w, h)
    }
    const amount = declared ? range(age, 0, 0.66) : 0
    const offset = narrow ? 0.143 : 0.103
    const flagH = min(640, w * 0.359)
    const faded = 1 - 0.78 * land
    if (!declared || amount < 1) {
      c.save()
      c.globalAlpha = faded * (1 - amount) * (narrow ? 0.78 : 1)
      for (let f of [-1, 1]) {
        const left = f === -1
        const base = left ? 0 : w
        const height = flagH * (narrow ? 0.85 : 1)
        flag(
          c,
          this.banners,
          left ? 0 : 3,
          base - f * w * offset,
          -height * 0.053 - height * land * 0.33,
          height,
          time,
        )
        flag(
          c,
          this.banners,
          left ? 2 : 1,
          base - f * w * offset * 1.986,
          -height * 0.052 - height * land * 0.34,
          height * 0.741,
          time,
        )
      }
      c.restore()
    }
    this.magic.background(c, w, h, time, narrow || this.quiet)
    if (intro || waiting || landing) {
      const d = min(w * 1.01, 685)
      this.magic.dial(c, w / 2, narrow ? 353 : 363, d, time, 0.64 * (1 - land))
    }
    if (declared) {
      c.save()
      c.globalAlpha = amount
      c.fillStyle = house.color + '42'
      c.fillRect(0, 0, w, h)
      if (!this.quiet) this.magic.burst(c, w, h, w * 0.5, 490, age, house.light, true)
      this.magic.dial(c, w * 0.5, 466, min(w * 0.98, 966), time, 0.61)
      for (const f of [-1, 1]) {
        const fh = min(862, w * 0.47)
        const x = w / 2 + f * w * (narrow ? 0.37 : 0.321)
        const y = this.quiet
          ? -0.049 * fh
          : -0.049 * fh -
            fh * powOut(max(0, (age - 0.04) * 0.84)) +
            0.034 * fh * exp(-2.6 * age) * sin(11 * age)
        flag(c, this.banners, house.banner, x, y, fh, time, 1 + 1.6 * exp(-age * 2))
      }
      c.restore()
    }
    this.pose = undefined
    const person = !intro ? this.person(c, w, t, state) : null
    if (person?.face || !active || landing || waiting) {
      const hero = min(narrow ? w * 0.19 : w * 0.121, 160)
      let x = w / 2,
        y = (narrow ? 439 : 488) + sin(time * 1.59) * 10
      let unit = hero
      let rot = 0,
        yaw = 0,
        pitch = -0.015
      if (person) {
        const { x: px, y: py, face, a } = person
        const hover = py - face * 0.555
        const distant = min(face * 0.52, (hover - 28) / 2.86, 116)
        if (waiting) {
          const approach = range(t - Math.max(this.tracker.focus.found, state.since), 0, 0.41)
          y = mix(y, hover, approach)
          unit = mix(hero, distant, approach)
          x = mix(x, px, approach)
        } else {
          const z = active ? clamp((t - state.entrance) / 0.94) : 1
          const inAir = 1 - smooth(z)
          const bounce = max(0, t - state.entrance - 0.94)
          const bob = bounce < 1.4 ? 0.048 * sin(bounce * 16) * exp(-6 * bounce) : 0
          x = px + inAir * (this.quiet ? 0 : sin(z * 3.14) * 42)
          y = mix(person.seated, hover, inAir) + bob * face
          unit = mix(person.unit, distant, inAir)
          rot = -a * land + (this.quiet ? 0 : 0.19 * sin(z * 6.28) * inAir)
          yaw = person.yaw
          pitch = person.pitch
          c.save()
          c.globalAlpha = 0.46 * land
          c.translate(px, py + face * 0.033)
          c.rotate(a)
          c.scale(1, 0.34)
          radial(c, 0, 0, 0.67 * face, ['#0f0705e0', '#130908a1', '#190b0300'])
          c.restore()
        }
      } else if (!intro && active && phase !== 'landing') {
        unit *= 0.76
        y -= 46
      }
      const mood: Attitude = declared
        ? age < 2
          ? 'announce'
          : 'pose'
        : phase === 'thinking'
          ? 'thinking'
          : phase === 'listening'
            ? 'listen'
            : intro || waiting
              ? 'idle'
              : landing
                ? 'landing'
                : 'story'
      const strength =
        phase === 'thinking'
          ? 0.94
          : phase === 'landing'
            ? 0.76
            : intro
              ? 0.47
              : phase === 'chosen'
                ? 0.55
                : 0.0
      if (strength && !this.quiet) this.magic.gather(c, x, y, unit * 2.86, t, strength, true)
      const response = state.choice
      if (response && !this.quiet) {
        const beat = sin(Math.PI * clamp(elapsed / 0.82))
        yaw += Math.sign(response.u - 0.5) * 0.24 * beat
        pitch += 0.092 * beat
      }
      this.hat.draw(t, mood, state.speech, pitch, yaw, rot, declared ? house.color : undefined)
      c.drawImage(this.hat.canvas, x - 2.6 * unit, y - 3.15 * unit, 5.2 * unit, 4.2 * unit)
      if (strength && !this.quiet) this.magic.gather(c, x, y, unit * 2.86, t, strength, false)
      if (response && !this.quiet)
        this.magic.answer(c, response.u * w, response.v * 1080, x, y - 0.82 * unit, elapsed, w)
    }
    if (declared) {
      if (!this.quiet) this.magic.burst(c, w, h, w * 0.5, 490, age, house.light, false)
      this.award(c, w, state.house!, age, leaving)
    }
    if (intro || (!declared && !landing)) {
      const g = c.createLinearGradient(0, intro ? 485 : 645, 0, 1080)
      g.addColorStop(0, '#04061500')
      g.addColorStop(0.43, intro ? '#050919b8' : '#05071347')
      g.addColorStop(1, '#030612ef')
      c.fillStyle = g
      c.fillRect(0, 445, w, h - 445)
    }
  }
}
function powOut(t: number) {
  return (1 - clamp(t)) ** 4
}
