import { canvas, context, type Ctx } from './assets'
import { clamp } from './focus'

// A cable-knit texture over bent bands, with a tighter fold where the two ends meet.
function threads() {
  const o = canvas(56, 44),
    c = context(o)
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 4; j++) {
      const x = i * 7,
        y = j * 11
      c.lineWidth = 2.1
      c.strokeStyle = '#ffefc124'
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + 3, y + 7)
      c.stroke()
      c.strokeStyle = '#09071339'
      c.beginPath()
      c.moveTo(x + 6, y)
      c.lineTo(x + 3, y + 7)
      c.stroke()
    }
  return o
}
const knit = threads()
const cache = new Map<string, HTMLCanvasElement>()
function weave(col: string, stripe: string, tail: boolean) {
  const key = col + stripe + tail
  if (cache.has(key)) return cache.get(key)!
  const o = canvas(760, 178),
    c = context(o)
  c.fillStyle = col
  c.fillRect(0, 0, o.width, o.height)
  c.fillStyle = stripe
  for (let x = tail ? 40 : 76; x < o.width; x += 213) {
    c.fillRect(x, 0, 50, 178)
    c.fillRect(x + 58, 0, 10, 178)
  }
  c.fillStyle = c.createPattern(knit, 'repeat')!
  c.fillRect(0, 0, 760, 178)
  const g = c.createLinearGradient(0, 0, 0, 178)
  g.addColorStop(0, '#1a0d18a8')
  g.addColorStop(0.14, '#fce5b61a')
  g.addColorStop(0.44, '#ffffff0d')
  g.addColorStop(0.8, '#25131e35')
  g.addColorStop(1, '#130919aa')
  c.fillStyle = g
  c.fillRect(0, 0, 760, 178)
  const f = c.createLinearGradient(0, 0, 760, 0)
  ;['#170816a9', '#00000018', '#e3b58433', '#150b154a', '#00000006', '#ffe7b82a', '#07091688'].forEach(
    (a, i) => f.addColorStop(i / 6, a),
  )
  c.fillStyle = f
  c.fillRect(0, 0, 760, 178)
  cache.set(key, o)
  return o
}

export function scarf(
  c: Ctx,
  x: number,
  y: number,
  width: number,
  roll: number,
  col: string,
  stripe: string,
  t: number,
  progress: number,
) {
  const k = clamp(progress)
  c.save()
  c.translate(x, y)
  c.rotate(roll * 0.38)
  c.scale(width / 400, width / 400)
  const end = weave(col, stripe, true)
  const band = weave(col, stripe, false)
  for (let s of [-1, 1]) {
    c.save()
    c.translate(s * 121, 79)
    c.rotate(Math.PI / 2 - s * 0.15 + 0.018 * Math.sin(t * 1.72 + s))
    c.beginPath()
    c.roundRect(-22, -67, 552 * k, 134, 25)
    c.clip()
    c.drawImage(end, -22, -67, 553, 134)
    c.restore()
  }
  for (let i = 0; i < 2; i++) {
    c.save()
    c.translate(0, 14 + i * 49)
    c.rotate(i === 0 ? 0.146 : -0.15)
    c.beginPath()
    c.moveTo(-258, -71)
    c.bezierCurveTo(-210, -83, 9, 44, 260, -82)
    c.bezierCurveTo(303, -53, 302, 33, 278, 67)
    c.bezierCurveTo(180, 126, -208, 132, -280, 75)
    c.bezierCurveTo(-300, 35, -304, -15, -258, -71)
    c.closePath()
    c.shadowColor = '#0805148a'
    c.shadowBlur = 18
    c.shadowOffsetY = 9
    c.fillStyle = '#160f17'
    c.fill()
    c.shadowColor = 'transparent'
    c.clip()
    for (let j = 0; j < 152; j++) {
      const dx = j * 4 - 304
      const factor = 1 - (dx * dx) / 92416
      const y0 = -102 + 69 * factor
      c.drawImage(band, 5 * j, 0, 5, 178, dx, y0, 4.6, 176)
    }
    const shade = c.createLinearGradient(0, -38, 0, 125)
    shade.addColorStop(0, '#06051499')
    shade.addColorStop(0.6, '#26161a09')
    shade.addColorStop(1, '#05041178')
    c.fillStyle = shade
    c.fillRect(-303, -98, 606, 240)
    c.restore()
  }
  c.restore()
}
