import { X, Z, C, L, shift } from '../../../src/land.js'
import { size } from './junctions.js'
const { floor, ceil, abs } = Math
const mask = size - 1

// Stations are absolute on the unrolled cylinder. Fixed intervals stay
// exactly on the existing survey, including its analytic northward bend.
// A bare crossing is tangent to both proposed roads at their common point.
export function section(lookup, axis, lane) {
  const span = axis ? L : C,
    spacing = span / size
  const base = lane * (axis ? X : Z)
  const u = (k) => (k - size / 2) * spacing
  const v = (a, b) => (axis ? shift(a) : 0)
  const locked = new Uint8Array(size + 1)
  const centre = new Float64Array(size + 1)
  function place(lo, hi, fn, rigid) {
    const first = floor(lo / spacing + size / 2) - 1,
      last = ceil(hi / spacing + size / 2) + 1
    for (let s = first; s <= last; s++) {
      if (axis && (s < 0 || s > size)) continue
      let k = axis ? s : s & mask
      let y = fn(u(s))
      if (locked[k] && abs(centre[k] - y) > 0.000001)
        throw Error('conflict on ' + [axis, lane, k, centre[k], y])
      centre[k] = y
      locked[k] = rigid ? 2 : 1
    }
  }
  for (let l = -32; l <= (axis ? 32 : 31); l++) {
    const q = axis ? lookup(lane, l) : lookup(l, lane)
    const t = axis ? q.z : q.x
    const offset = (axis ? q.x : q.z) - base
    const tangent = axis ? q.dx : q.dz
    const point = q.fixed ? v : (s) => offset + (s - t) * tangent
    const lo = t - (axis ? q.n : q.w),
      hi = t + (axis ? q.s : q.e)
    place(lo, hi, point, q.fixed)
  }
  const seams = []
  let last = locked.findIndex((v) => v !== 0)
  if (axis) last = 0
  if (last < 0 || !locked[last]) throw Error('no control')
  let k = last + 1
  const stop = last + size
  while (k <= stop) {
    let at = axis ? k : k & mask
    if (locked[at]) {
      if (k > last + 1) seams.push([last, k])
      last = k
    }
    k++
  }
  if (last !== stop) throw Error('unlocked end')
  return { axis, lane, span, spacing, base, u, v, locked, centre, seams }
}
