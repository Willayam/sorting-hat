export type ImageEl = HTMLImageElement
export function image(name: string) {
  const img = new Image()
  img.src = 'art/' + name + '.webp'
  return img.decode().then(() => img)
}
export function canvas(width: number, height: number) {
  const obj = document.createElement('canvas')
  obj.width = Math.round(width)
  obj.height = Math.round(height)
  return obj
}
export function context(c: HTMLCanvasElement) {
  return c.getContext('2d')!
}
export type Ctx = CanvasRenderingContext2D
export const tau = Math.PI * 2

export function cover(c: Ctx, img: ImageEl, w: number, h: number) {
  const scale = Math.max(w / img.width, h / img.height)
  c.drawImage(
    img,
    (w - img.width * scale) * 0.5,
    (h - img.height * scale) * 0.5,
    img.width * scale,
    img.height * scale,
  )
}

export function radial(c: Ctx, x: number, y: number, r: number, colors: string[]) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v))
  c.fillStyle = g
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
}
export function diamond(c: Ctx, x: number, y: number, rx: number, ry: number) {
  c.beginPath()
  c.moveTo(x - rx, y)
  c.quadraticCurveTo(x, y, x, y - ry)
  c.quadraticCurveTo(x, y, x + rx, y)
  c.quadraticCurveTo(x, y, x, y + ry)
  c.quadraticCurveTo(x, y, x - rx, y)
  c.fill()
}

export const font = {
  title: '"Cinzel", Georgia, serif',
  quote: '"Cormorant Garamond", Georgia, serif',
  ui: '"Manrope", sans-serif',
}

export function caption(
  ctx: Ctx,
  text: string,
  x: number,
  y: number,
  size: number,
  width: number,
  kind: keyof typeof font,
  spacing = 0,
  weight = 600,
) {
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = weight + ' ' + size + 'px ' + font[kind]
  if ('letterSpacing' in ctx) ctx.letterSpacing = spacing + 'px'
  ctx.fillText(text, x + spacing / 2, y, width)
}

export function foil(c: Ctx, y: number, h: number, accent = '#ffda91') {
  const g = c.createLinearGradient(0, y - h * 0.51, 0, y + h * 0.51)
  for (const [a, b] of [
    [0, '#e1ac59'],
    [0.21, '#fff2bf'],
    [0.39, '#fffce7'],
    [0.61, accent],
    [0.78, '#d59b48'],
    [1, '#ffecad'],
  ] as const)
    g.addColorStop(a, b)
  return g
}

// Draw two engraved lines meeting at a four-point star.
export function ornament(c: Ctx, x: number, y: number, w: number, opacity = 1) {
  c.save()
  c.translate(x, y)
  c.globalAlpha *= opacity
  c.fillStyle = '#ffe2a1'
  diamond(c, 0, 0, 7, 11)
  for (let f of [-1, 1]) {
    c.save()
    c.scale(f, 1)
    const g = c.createLinearGradient(14, 0, w / 2, 0)
    g.addColorStop(0, '#ead092')
    g.addColorStop(1, '#eabc5f00')
    c.fillStyle = g
    c.fillRect(15, -0.6, w / 2 - 15, 1.2)
    diamond(c, 23, 0, 4, 4)
    c.restore()
  }
  c.restore()
}
