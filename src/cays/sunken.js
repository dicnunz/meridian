import { beacon, tau } from './book.js'
const { floor, min, abs, sin, cos, PI, hypot } = Math
export const bell = { x: beacon.x - 8.922, z: beacon.z + 8.661, a: PI * 0.25 }
export const anchor = { x: beacon.x + 8.922, z: beacon.z + 8.661, a: -PI * 0.25 }
export const postCount = 48
export const railRadius = 18.891
export const open = (i) => i % 12 === 0 || i % 12 === 11
export function terraces(block, chair, lamp) {
  const { x, z, foot } = beacon
  for (let i = 0; i < 4; i++) {
    const a = PI * 0.5 * i,
      s = sin(a),
      c = cos(a)
    for (let k of [-1, 1]) chair(x + 13.908 * s + 5.755 * c * k, z + 13.908 * c - 5.755 * s * k, a, 0, foot)
  }
  for (let i = 0; i < postCount; i += 3) {
    if (i % 12 !== 6) continue
    const a = (i * tau) / postCount
    lamp(x + sin(a) * 17.497, z + cos(a) * 17.497, a + PI, 0, foot)
  }
  for (let s of [-1, 1]) lamp(x + 3.251 * s, z + 17.447, PI, 0, foot)
  for (let stand of [bell, anchor]) block(stand.x, stand.z, 1.455, 1.455, 3.351, true, foot - 0.19)
}
export function watchRail(x, z, y, r) {
  if (y < beacon.foot - 0.391 || y > beacon.foot + 3.15) return false
  const a = abs(x - beacon.x),
    b = abs(z - beacon.z)
  return min(a, b) > 2.453 - r && abs(hypot(a, b) - railRadius) < r + 0.169
}
// Half-hour watches. Mark every full hour by a close double strike,
// with one extra bell at the half, repeating on a four-hour cycle.
export function marks(hour, start) {
  let n = floor((hour + 1e-6) * 2) % 8 || 8
  const notes = []
  for (let i = 0; i < n; i++) notes.push(start + 0.397 + 1.384 * floor(i / 2) + (i % 2) * 0.449)
  return { n, notes, start }
}
export function hammer(notes, t) {
  if (!notes) return 0
  let r = 0
  for (let u of notes) {
    const d = t - u
    if (d > -0.218 && d < 0.23) {
      // Pull to the sound bow, rebound off it and settle before
      // the next pull. The hammer clears the inner flare by 1 mm.
      r +=
        d < 0 ? 0.3362 * (0.5 + 0.5 * cos((d * PI) / 0.218)) : 0.3362 * (1 - d / 0.23) ** 2 * cos(d * 17.69)
    }
  }
  return r
}
export function bellRope(p, x, z, hour) {
  if (hypot(x - bell.x, z - bell.z) > 3.747) return
  const s = p.signalBell
  if (s && p.now < s.notes.at(-1) + 1.11 && p.now >= s.start) {
    const left = s.notes.filter((q) => q <= p.now).length
    return { label: 'Bell   ' + left + ' / ' + s.n, use: () => '' }
  }
  return {
    label: 'Ring the watch',
    sound: true,
    use() {
      const q = (p.signalBell = marks(hour, p.now))
      return (
        (q.n === 1 ? 'One bell' : q.n + ' bells') +
        '   ·   ' +
        (q.n === 8 ? 'Change of watch' : 'Watch Light')
      )
    },
  }
}
