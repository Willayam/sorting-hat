import { canvas, context, diamond, radial, tau, type Ctx } from './assets'
import { clamp, mix, range } from './focus'

const { sin, cos, random, PI, min, abs, exp } = Math
function seed(index: number) {
  const n = sin((index + 5) * 173.7817) * 6741.721
  return n - Math.floor(n)
}

function sparkle(color: string) {
  const obj = canvas(72, 72),
    c = context(obj)
  radial(c, 36, 36, 35, [color + 'ce', color + '48', color + '0d', color + '00'])
  radial(c, 36, 36, 9, ['#fffef1', color + 'df', color + '00'])
  return obj
}
function candle() {
  const o = canvas(240, 416),
    c = context(o)
  const g = c.createLinearGradient(98, 0, 142, 0)
  ;['#462618', '#976342', '#dbb076', '#f5cd86', '#ac7441', '#61391e'].forEach((a, i) =>
    g.addColorStop(i / 5, a),
  )
  c.fillStyle = g
  c.beginPath()
  c.roundRect(98, 127, 44, 260, 8)
  c.fill()
  const shade = c.createLinearGradient(0, 125, 0, 386)
  shade.addColorStop(0, '#ffecaa')
  shade.addColorStop(0.21, '#ffbe530d')
  shade.addColorStop(1, '#130d13cc')
  c.fillStyle = shade
  c.fill()
  c.fillStyle = '#ffdc96'
  c.beginPath()
  c.ellipse(120, 128, 22, 6, 0, 0, tau)
  c.fill()
  for (let i = 0; i < 5; i++) {
    c.fillStyle = i % 2 ? '#eec584' : '#f6da9a'
    c.beginPath()
    c.roundRect(99 + i * 7, 128, 4 + (i % 3) * 2, 12 + seed(i) * 85, 5)
    c.fill()
  }
  c.fillStyle = '#3f1c0c'
  c.fillRect(118, 105, 4, 23)
  radial(c, 120, 92, 115, ['#ffcc6df0', '#ff93082e', '#ff850500'])
  c.beginPath()
  c.moveTo(132, 49)
  c.bezierCurveTo(127, 76, 151, 108, 119, 115)
  c.bezierCurveTo(95, 99, 124, 69, 132, 49)
  c.fillStyle = '#fffbda'
  c.shadowBlur = 6
  c.shadowColor = '#ffbf1b'
  c.fill()
  return o
}

// The atlas is one transparent sheet. Animate each pennant in narrow horizontal strips.
export function flag(
  c: Ctx,
  img: HTMLImageElement,
  n: number,
  x: number,
  top: number,
  h: number,
  t: number,
  wind = 1,
) {
  const w = h * 0.354
  c.save()
  c.translate(x, top)
  c.rotate(0.013 * sin(t * 0.71 + n * 3.13) * wind)
  const sx = [24, 400, 775, 1152][n],
    step = 16
  for (let y = 0; y < 1024; y += step) {
    const l = y / 1024,
      sway = l * l * wind * h * (0.012 * sin(t * 1.58 + n + l * 4) + 0.007 * cos(t * 0.81 + n - l * 6))
    c.drawImage(img, sx, y, 363, step, -w * 0.5 + sway, h * l, w, (h * step) / 1024 + 0.56)
  }
  c.restore()
}

function orrery() {
  const o = canvas(1024, 1024),
    c = context(o)
  c.translate(512, 512)
  const ring = (r: number, a: number, w = 1.6) => {
    c.beginPath()
    c.arc(0, 0, r, 0, tau)
    c.globalAlpha = a
    c.lineWidth = w
    c.stroke()
  }
  c.fillStyle = c.strokeStyle = '#ffdc8c'
  ring(460, 0.38)
  ring(438, 0.6, 2)
  ring(430, 0.25, 1)
  ring(375, 0.23)
  ring(370, 0.19)
  for (let i = 0; i < 180; i++) {
    c.rotate(tau / 180)
    c.globalAlpha = i % 5 === 0 ? 0.81 : 0.44
    c.fillRect(-0.65, 439, 1.3, i % 5 === 0 ? 18 : 7)
    if (i % 15 === 0) {
      diamond(c, 0, 399, 11, 25)
      c.beginPath()
      c.arc(0, 399, 15, 0, tau)
      c.lineWidth = 1.8
      c.stroke()
    } else if (i % 3 === 0) diamond(c, 0, 399, 3.8, 4.2)
  }
  return o
}

export class Magic {
  gold = sparkle('#ffbc4c')
  bright = sparkle('#fff6c2')
  accent = sparkle('#d57643')
  ring = orrery()
  wax = candle()
  last = ''
  private trails = Array.from({ length: 560 }, () => [random(), random(), random(), random(), random()])
  background(c: Ctx, w: number, h: number, t: number, quiet: boolean) {
    c.save()
    c.globalCompositeOperation = 'lighter'
    for (let i = 0; i < (w > h ? 138 : 64); i++) {
      const d = seed(i + 583)
      const x = seed(i + 65) * w + 24 * sin(0.24 * t + 6 * d)
      const y = h * ((seed(i + 152) + (2000 - t * (0.011 + 0.016 * d))) % 1)
      const sz = 4 + 24 * d * d
      c.globalAlpha = 0.22 + 0.47 * (1 + sin(t * (1 + d) + i)) * 0.5
      c.drawImage(this.gold, x - sz / 2, y - sz / 2, sz, sz)
      if (d > 0.83 && sin(t * 1.03 + i) > 0.75) {
        c.fillStyle = '#ffefb5'
        diamond(c, x, y, sz * 0.11, sz * 0.21)
      }
    }
    c.restore()
    if (quiet) return
    c.save()
    for (let i = 0; i < 12; i++) {
      const f = i % 2 ? 1 : -1
      const d = seed(i + 28)
      const p = seed(i + 62)
      const s = h * (0.048 + 0.11 * p * p)
      const x = w * (0.5 + f * (0.213 + 0.276 * d))
      const y = h * (0.045 + 0.53 * seed(i + 14)) + 0.1 * s * sin(t * 0.85 + i)
      c.save()
      c.translate(x, y)
      c.rotate(0.038 * sin(t * 0.71 + i * 4))
      c.globalAlpha = 0.55 + 0.35 * p
      c.drawImage(this.wax, -s * 0.29, -s * 0.26, 0.58 * s, s)
      c.globalCompositeOperation = 'lighter'
      c.globalAlpha = 0.32 + 0.13 * sin(t * 6.23 + i) + 0.1 * sin(t * 13 + i)
      c.drawImage(this.gold, -s * 0.66, -s * 0.66, s * 1.32, s * 1.32)
      c.restore()
    }
    c.restore()
  }

  dial(c: Ctx, x: number, y: number, d: number, t: number, a: number) {
    c.save()
    c.translate(x, y)
    c.rotate(t * 0.032)
    c.globalCompositeOperation = 'screen'
    c.globalAlpha = a
    c.drawImage(this.ring, -d / 2, -d / 2, d, d)
    c.restore()
  }

  gather(c: Ctx, x: number, y: number, size: number, t: number, strength: number, shade = false) {
    c.save()
    c.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 54; i++) {
      const q = seed(i)
      const p = (q + t * 0.37) % 1
      const a = q * 74 + t * 1.65 + p * 2.7
      if (shade ? sin(a) > 0 : sin(a) <= 0) continue
      const r = size * (0.87 - 0.42 * p)
      const s = (8 + seed(i + 8) * 35) * sin(p * PI)
      c.globalAlpha = clamp(strength * (1.15 - p * 0.42))
      c.drawImage(
        this.gold,
        x + cos(a) * r - s / 2,
        y + r * 0.25 * sin(a) - size * (p - 0.2) * 0.75 - s / 2,
        s,
        s,
      )
    }
    c.restore()
  }
  // A spark travels from the answer medal to the hat, curving around the guest's face.
  answer(c: Ctx, x0: number, y0: number, x1: number, y1: number, t: number, w: number) {
    const scale = min(w / 960, 1)
    const side = x0 < x1 ? -1 : 1
    const around = x0 + side * min(120, w * 0.096)
    const high = y1 - 131 * scale
    const position = (p: number) => {
      const q = 1 - p
      return [
        x0 * q ** 3 + 3 * q * q * p * around + 3 * q * p * p * mix(x0, x1, 0.32) + x1 * p ** 3,
        y0 * q ** 3 + 3 * q * q * p * (y0 - 288) + 3 * q * p * p * high + y1 * p ** 3,
      ]
    }
    const p = range(t, 0, 0.68)
    c.save()
    c.globalCompositeOperation = 'lighter'
    const fade = 1 - range(t, 0.65, 0.84)
    for (let i = 0; i < 80; i++) {
      const d = seed(i + 240) * 0.43
      if (p < d) continue
      const [x, y] = position(p - d)
      const spread = d * scale * 155
      const r = (14 + 32 * seed(i + 74)) * scale * (1 - d)
      c.globalAlpha = fade * (1 - d * 2.1) * 0.84
      c.drawImage(
        this.gold,
        x + spread * (seed(i + 71) - 0.5) - r / 2,
        y + spread * (seed(i + 4) - 0.5) - r / 2,
        r,
        r,
      )
    }
    c.lineWidth = 2.1 * scale
    c.strokeStyle = '#ffedb9'
    for (let i = 0; i < 22; i++) {
      const a = p - i * 0.013
      if (a <= 0.013) break
      const [x, y] = position(a),
        [u, v] = position(a - 0.013)
      c.globalAlpha = fade * (1 - i / 22) * 0.95
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(u, v)
      c.stroke()
    }
    const [x, y] = position(p)
    const r = (85 + 77 * p ** 6) * scale
    c.globalAlpha = fade
    c.drawImage(this.gold, x - r / 2, y - r / 2, r, r)
    c.fillStyle = '#fffbda'
    diamond(c, x, y, r * 0.115, r * 0.19)
    c.restore()
  }

  burst(c: Ctx, w: number, h: number, x: number, y: number, t: number, accent: string, back: boolean) {
    if (this.last !== accent) {
      this.accent = sparkle(accent)
      this.last = accent
    }
    if (t < 0) return
    c.save()
    c.globalCompositeOperation = 'lighter'
    const wave = 1 - exp(-t * 4.6)
    if (back) {
      const size = h * (0.34 + wave * 0.68)
      c.translate(x, y)
      c.rotate(t * 0.049)
      for (let j = 0; j < 52; j++) {
        c.rotate(tau / 52)
        const b = size * (0.016 + 0.125 * seed(j) * seed(j)),
          d = size * (0.8 + 0.65 * seed(j + 62))
        c.globalAlpha = (0.28 + 0.19 * sin(2 * t + j)) * (0.36 + 0.65 * exp(-t * 0.52)) * range(t, 0, 0.24)
        const g = c.createLinearGradient(0, -d, 0, 0)
        g.addColorStop(0, accent + '00')
        g.addColorStop(0.62, accent + '55')
        g.addColorStop(1, '#fffacd')
        c.fillStyle = g
        c.beginPath()
        c.moveTo(0, 0)
        c.lineTo(-b, -d)
        c.lineTo(b, -d)
        c.fill()
      }
      radial(c, 0, 0, size * 0.75, [accent + 'e1', accent + '44', accent + '00'])
    } else {
      const k = exp(-t * 4.9)
      if (k > 0.01) {
        c.globalAlpha = k
        radial(c, x, y, w * 0.55, ['#fffbe4', '#ffcb79aa', accent + '00'])
      }
      const total = w > h ? this.trails.length : 325
      for (let i = 0; i < total; i++) {
        const [p, q, d, b, f] = this.trails[i]
        const local = t - p * 0.72
        const rise = local > 4.5 + f || i % 4 === 0
        if (local < 0) continue
        let cx, cy, s, alpha
        if (rise) {
          const u = (f + t * (0.07 + p * 0.072)) % 1
          cy = h * (1.12 - u * 1.21)
          cx = w * q + sin(t * 1.6 + f * 6) * 55
          alpha = sin(PI * u) * (0.68 + 0.32 * cos(t * 4.2 + b * 17))
          s = 7 + 22 * b
        } else {
          const th = d * tau
          const speed = (0.25 + q * 0.76) * h
          const travel = (1 - exp(-local * 1.43)) * speed
          cx = x + cos(th) * travel + 26 * sin(local * 2.1 + d * 53)
          cy = y + sin(th) * travel * 0.73 + local * local * 86 - local * 145
          alpha = clamp(1.43 - 0.29 * local) * (0.53 + 0.47 * sin(b * 14 + local * 6))
          s = 12 + 26 * b
        }
        if (cx < 0 || cx > w || cy < 0 || cy > h) continue
        const off = Math.hypot((cx - x) / w, (cy - y) / h)
        c.globalAlpha = alpha * mix(0.18, 1, range(off, 0.08, 0.23))
        const tex = q < 0.39 ? this.accent : q > 0.87 ? this.bright : this.gold
        c.drawImage(tex, cx - s * 0.5, cy - s * 0.5, s, s)
        if (i % 7 === 0) {
          c.fillStyle = i % 2 ? accent : '#fff2a1'
          diamond(c, cx, cy, abs(cos(p * 13 + t * 3)) * s * 0.24, s * 0.31)
        }
      }
    }
    c.restore()
  }
}
