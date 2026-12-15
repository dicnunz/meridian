// Divide each route into short stretches with identical ends at every
// level of detail. The outside lane of a slip merges *between* stretches.
// A cluster holds every translation of one stretch, for every camera.
import { R } from '../land.js'
import { pose } from './tape.js'

const { sin, cos, max, min, hypot, round } = Math

export function envelope(x, y, z, r) {
  const a = x / R
  return { x, y, z, radius: r * 1.014 + 1.25, east: (R - y) * sin(a), north: (R - y) * cos(a) }
}

export function swaths(network) {
  const zones = []
  const groups = []
  for (let r of network.lanes) {
    const breaks = new Set([0, r.n])
    if (r.abutment) breaks.add(r.abutment.cut)
    if (r.closed)
      for (let f of r.bays) {
        breaks.add(f.a)
        breaks.add(f.b)
      }
    const marks = [...breaks].sort((a, b) => a - b)
    const chain = []
    for (let j = 1; j < marks.length; j++) {
      const a = marks[j - 1],
        b = marks[j],
        n = max(1, round((r.s[b] - r.s[a]) / 151))
      let k = a
      for (let i = 1; i <= n; i++) {
        const l = a + round((i * (b - a)) / n)
        const s0 = r.s[k],
          s1 = r.s[l],
          length = s1 - s0,
          mid = pose(r, (s0 + s1) * 0.5)
        const pad = r.closed ? 26.8 : 11
        const bounds = envelope(mid.x, mid.y + 2, mid.z, length * 0.506 + pad)
        const item = { index: zones.length, r, a: k, b: l, s0, s1, length, bounds }
        zones.push(item)
        chain.push(item)
        k = l
      }
    }
    // One broad-phase volume for up to 1.8 km of the same lane.
    // A full-skydome view sees large pieces of the opposite roadway.
    // Casts for a headlamp, the local sun and the near field need few.
    for (let i = 0; i < chain.length; i += 12) {
      const j = min(i + 12, chain.length)
      const start = chain[i].s0,
        end = chain[j - 1].s1
      const p = pose(r, 0.5 * (start + end))
      const group = envelope(p.x, p.y, p.z, 0.511 * (end - start) + 33)
      group.begin = chain[i].index
      group.end = chain[j - 1].index + 1
      groups.push(group)
    }
    r.chain = chain
  }
  return { zones, groups }
}
export function regionOf(r, s) {
  const v = r.chain
  let a = 0,
    b = v.length
  while (a + 1 < b) {
    const i = (a + b) >> 1
    if (s < v[i].s0) b = i
    else a = i
  }
  return v[a]
}

// Recalculate a broad bound when fitting a deep trestle to a swath.
// The new centre may be below the bridge or above its carriageway.
export function widen(swath) {
  for (let g of swath.groups) {
    const a = g.begin,
      b = g.end
    let extra = 0
    for (let i = a; i < b; i++) {
      const v = swath.zones[i].bounds
      const d = hypot(g.east - v.east, g.north - v.north, g.z - v.z)
      extra = max(extra, d + v.radius)
    }
    g.radius = max(g.radius, extra)
  }
}

// Materialize coarse chords on demand. Both shoulders must follow
// the extra lane precisely when near a junction. No chord skips a
// join or a zone boundary. Ramps need shorter chords on tight loops.
export function chordStep(r, width) {
  const length = r.link?.kind === 'loop' ? 2.8 : r.closed ? 9.23 : 4.9
  const maxLength = r.link?.kind === 'loop' ? min(width * 0.45, 19) : r.closed ? width : min(43, width)
  return max(1, round(maxLength / length))
}
