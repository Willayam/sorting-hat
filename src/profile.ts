import { type Head } from './focus'

type Crop = { x: number; y: number; n: number }
type Outline = { x: number; top: number; width: number }
const median = (a: number[]) => a.sort((a, b) => a - b)[Math.floor(a.length / 2)]

// Follow only the contiguous part of the foreground that contains the head.
// Work on the segmenter's existing 256-square output. No extra inference.
function outline(mask: Float32Array, crop: Crop, h: Head): Outline | undefined {
  const scale = crop.n / 256
  const x = Math.round((h.x - crop.x) / scale)
  const y = Math.round((h.y - crop.y) / scale)
  const w = h.w / scale
  const inside = (x: number, y: number) => mask[y * 256 + x] > 0.6
  const widths: number[] = [],
    centers: number[] = [],
    tops: number[] = []
  if (x < 4 || x > 251 || y < 0 || y + w * 0.51 >= 255) return
  for (let i = 0; i < 7; i++) {
    const row = y + Math.round((0.07 + 0.07 * i) * w)
    if (!inside(x, row)) continue
    let l = x,
      r = x
    while (l && inside(l - 1, row)) l--
    while (r < 255 && inside(r + 1, row)) r++
    if (l === 0 || r === 255 || r - l < 0.65 * w || r - l > 1.86 * w) continue
    widths.push(r - l)
    centers.push((l + r + 1) / 2)
  }
  if (widths.length < 5) return
  const middle = median(centers)
  for (let i = -2; i <= 2; i++) {
    const col = Math.round(middle + 0.087 * w * i)
    let top = y + Math.round(0.17 * w)
    if (col < 1 || col > 254 || !inside(col, top)) continue
    while (top && inside(col, top - 1)) top--
    tops.push(top)
  }
  if (tops.length < 3) return
  return { x: crop.x + middle * scale, top: crop.y + median(tops) * scale, width: median(widths) * scale }
}

// A true profile can hide the far eye. Carry an existing pose briefly, only
// while the same silhouette is moving continuously. Never start a round here.
export class Profile {
  private anchor?: { edge: Outline; head: Head; until: number }

  eligible(head: Head | undefined, t: number) {
    if (!head || !this.anchor || t > this.anchor.until || Math.abs(head.yaw) < 0.64) {
      this.anchor = undefined
      return false
    }
    return true
  }

  measure(mask: Float32Array, crop: Crop, head: Head, t: number) {
    const edge = Math.abs(head.yaw) > 0.74 ? outline(mask, crop, head) : undefined
    this.anchor = edge ? { edge, head, until: t + 4900 } : undefined
  }

  follow(mask: Float32Array, crop: Crop, prior: Head): Head | undefined {
    const a = this.anchor
    const edge = outline(mask, crop, prior)
    if (a && edge) {
      const ratio = edge.width / a.edge.width
      const x = a.head.x + edge.x - a.edge.x
      const y = a.head.y + edge.top - a.edge.top
      if (ratio > 0.77 && ratio < 1.26 && Math.hypot(x - prior.x, y - prior.y) < prior.w * 0.33) {
        return { ...a.head, x, y, eyes: a.head.eyes + y - a.head.y, estimated: true }
      }
    }
    this.anchor = undefined
  }
}
