import { t } from './language'
import { caption, cover, diamond, foil, font, ornament, radial, type Ctx } from './assets'
import { flag, type Magic } from './magic'
import { type House, houses } from './stories'

// A 10 × 15 cm print at about 300 dpi. All decoration stays inside the trim.
export const print = { width: 1200, height: 1800 }

function frame(c: Ctx) {
  c.save()
  const finish = c.createLinearGradient(0, 0, 1200, 1800)
  ;['#b27837', '#ffe8a9', '#d1a256', '#fff2c4', '#b28541', '#ffdfa0'].forEach((col, i) =>
    finish.addColorStop(i / 5, col),
  )
  c.strokeStyle = c.fillStyle = finish
  c.lineWidth = 3
  c.strokeRect(38, 38, 1124, 1724)
  c.lineWidth = 1.6
  c.strokeRect(47, 47, 1106, 1706)
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      c.save()
      c.translate(a < 0 ? 1200 - 47 : 47, b < 0 ? 1800 - 47 : 47)
      c.scale(a, b)
      c.lineWidth = 2.7
      c.beginPath()
      c.moveTo(0, 139)
      c.bezierCurveTo(0, 99, 15, 84, 38, 81)
      c.quadraticCurveTo(83, 78, 81, 38)
      c.bezierCurveTo(84, 15, 99, 0, 139, 0)
      c.stroke()
      c.lineWidth = 1.3
      c.beginPath()
      c.arc(6, 6, 56, 0, Math.PI * 0.5)
      c.stroke()
      diamond(c, 30, 30, 11, 18)
      diamond(c, 30, 30, 19, 6)
      diamond(c, 61, 61, 4, 7)
      for (let i = 0; i < 5; i++) {
        const d = 153 + 18 * i
        diamond(c, d, 0, 6 - i * 0.6, 5 - i * 0.6)
        diamond(c, 0, d, 5 - i * 0.6, 6 - i * 0.6)
      }
      c.restore()
    }
  for (const x of [42.5, 1157.5]) {
    diamond(c, x, 900, 17, 28)
    diamond(c, x, 845, 6, 12)
    diamond(c, x, 955, 6, 12)
  }
  c.restore()
}

// Balance the two lines even when one Swedish compound word is very long.
function quote(c: Ctx, text: string) {
  const words = ('”' + text + '”').split(' ')
  c.font = '600 49px ' + font.quote
  c.letterSpacing = '0px'
  const width = (s: string) => c.measureText(s).width
  const lines = [words.join(' ')]
  let best = Infinity
  if (width(lines[0]) > 929) {
    for (let i = 1; i < words.length; i++) {
      const a = words.slice(0, i).join(' '),
        b = words.slice(i).join(' ')
      const score = Math.max(width(a), width(b)) + (/[.!?]$/.test(a) ? -49 : 0)
      if (score < best) {
        best = score
        lines[0] = a
        lines[1] = b
      }
    }
  }
  const size = Math.min(49, (49 * 964) / Math.max(...lines.map(width)))
  c.fillStyle = '#ffefd0'
  lines.forEach((s, i) =>
    caption(c, s, 600, 1547 + (i - (lines.length - 1) / 2) * size * 1.14, size, 972, 'quote'),
  )
}

export function paintCard(
  c: Ctx,
  house: House,
  spoken: string,
  hall: HTMLImageElement,
  banners: HTMLImageElement,
  magic: Magic,
  guest: () => void,
) {
  const info = houses[house]
  c.save()
  c.imageSmoothingQuality = 'high'
  c.fillStyle = '#0b0a15'
  c.fillRect(0, 0, 1200, 1800)
  cover(c, hall, 1200, 1408)
  c.fillStyle = info.color + '37'
  c.fillRect(0, 0, 1200, 1420)
  radial(c, 600, 731, 690, [info.light + '69', info.color + '35', info.color + '00'])
  magic.dial(c, 600, 612, 1112, 0, 0.78)
  magic.background(c, 1200, 1350, 31, true)
  for (const x of [191, 1009]) flag(c, banners, info.banner, x, -21, 516, 0, 0)
  c.save()
  guest()
  c.restore()
  const fade = c.createLinearGradient(0, 1051, 0, 1740)
  fade.addColorStop(0, '#09091600')
  fade.addColorStop(0.24, '#0a081779')
  fade.addColorStop(0.49, '#0a0915fb')
  fade.addColorStop(1, '#080710')
  c.fillStyle = fade
  c.fillRect(0, 1051, 1200, 749)
  radial(c, 600, 1534, 697, [info.color + '54', info.color + '38', info.color + '00'])
  // Keep the spotlight on the eyes while letting the house colours reach
  // the outer edge even on printers that trim a few millimetres.
  const sides = c.createLinearGradient(0, 0, 1200, 0)
  ;[
    [0, 0.61],
    [0.22, 0.04],
    [0.38, 0],
    [0.62, 0],
    [0.78, 0.04],
    [1, 0.61],
  ].forEach(([p, a]) => sides.addColorStop(p, 'rgba(3,3,14,' + a + ')'))
  c.fillStyle = sides
  c.fillRect(0, 0, 1200, 1800)
  c.fillStyle = '#ffedc8'
  c.shadowBlur = 21
  c.shadowColor = '#080514'
  caption(c, t('WELCOME TO', 'VÄLKOMMEN TILL'), 600, 1247, 29, 863, 'ui', 8, 700)
  c.shadowColor = info.color
  c.shadowBlur = 31
  c.fillStyle = foil(c, 1350, 126, info.metal)
  caption(c, info.name, 600, 1356, 130, 1010, 'title', 2.4, 700)
  c.shadowBlur = 0
  ornament(c, 600, 1443, 620)
  quote(c, spoken.replace(/…$/, ' ' + info.name + '!'))
  c.fillStyle = '#f9d99b'
  caption(c, t('THE SORTING HAT', 'SORTERINGSHATTEN'), 600, 1665, 24, 842, 'ui', 6.9, 600)
  for (const side of [-1, 1]) diamond(c, 600 + side * 225, 1665, 5, 8)
  frame(c)
  c.restore()
}
