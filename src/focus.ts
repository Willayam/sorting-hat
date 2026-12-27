export type Head = {
  x: number
  y: number
  w: number
  roll: number
  yaw: number
  pitch: number
  eyes: number
  open: number
  smile: number
  estimated?: boolean
}
export const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (x: number) => {
  const t = clamp(x)
  return t * t * (3 - 2 * t)
}
export const range = (n: number, a: number, b: number) => smooth((n - a) / (b - a))

// Coordinates are in source pixels before the selfie mirror. Use geometry only.
// Never acquire an off-centre spectator to fill in a couple of missing frames.
export function choose(
  faces: Head[],
  width: number,
  height: number,
  previous: Head | null | undefined,
  locked: boolean,
) {
  let best: Head | undefined
  let lowest = Infinity
  for (const f of faces) {
    if (f.estimated && (!previous || !locked)) continue
    const offset = Math.abs(f.x / width - 0.5)
    const size = f.w / Math.min(height, width)
    if (size < 0.083 || f.eyes < height * 0.085 || f.eyes > height * 0.87) continue
    let score = offset * 2.7 + 0.23 * Math.abs(f.eyes / height - 0.47) - 0.48 * Math.min(0.44, size)
    if (previous) {
      const dist = Math.hypot(f.x - previous.x, f.eyes - previous.eyes) / previous.w
      const delta = Math.abs(Math.log(f.w / previous.w))
      if (dist > (locked ? 0.98 : 1.55) || delta > 0.52) continue
      score += dist * 0.87 + delta * 0.73
    } else if (offset > 0.22) continue
    if (score < lowest) {
      lowest = score
      best = f
    }
  }
  return best
}

export class Focus {
  head: Head | null = null
  found = 0
  seen = 0
  dropped = 0
  locked = false
  update(faces: Head[], width: number, height: number, t: number) {
    const previous = this.head
    const best = choose(faces, width, height, previous, this.locked)
    if (!best) {
      if (!this.dropped) this.dropped = t
      if (t - this.seen > (this.locked ? 1.85 : 0.48)) {
        this.head = null
        this.found = 0
      }
      return null
    }
    if (!previous || !this.found) this.found = t
    const dt = clamp(t - this.seen, 0.012, 0.22)
    this.dropped = 0
    this.seen = t
    if (!previous) this.head = best
    else {
      const motion = Math.hypot(previous.x - best.x, previous.y - best.y) / best.w
      const pos = 1 - Math.exp(-dt * (18 + clamp(motion * 15) * 47))
      const angle = 1 - Math.exp(-dt * 17)
      const zoom = 1 - Math.exp(-dt * (9 + clamp(20 * Math.abs(previous.w / best.w - 1)) * 15))
      this.head = {
        ...best,
        x: mix(previous.x, best.x, pos),
        y: mix(previous.y, best.y, pos),
        w: mix(previous.w, best.w, zoom),
        roll: mix(previous.roll, best.roll, angle),
        yaw: mix(previous.yaw, best.yaw, angle),
        pitch: mix(previous.pitch, best.pitch, angle),
      }
    }
    return this.head
  }
  clear() {
    this.head = null
    this.seen = this.found = this.dropped = 0
    this.locked = false
  }
}
