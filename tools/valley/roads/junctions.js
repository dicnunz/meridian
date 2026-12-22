// Offline centreline design. Preserve the original industrial and municipal
// frontages, the mill return roads and the slip road mouths. Elsewhere
// there is enough freedom to seat a junction in a natural saddle.
import { X, Z, hash, raw, woods, shift, urban, noise, clamp, rng, wrap } from '../../../src/land.js'
import { calls } from '../../../src/parkway/plans.js'
import { suburbs } from '../../../src/counties/form.js'
import { hamlet } from '../../../src/mill/plan.js'
import { key, landmarks } from './basins.js'
const { min, max, abs, hypot, floor } = Math
export const lattice = 64,
  size = lattice * 64
export function junctions() {
  const index = new Map(),
    lookup = (i, j) => index.get(key(i, j))
  const totals = { fresh: 0, town: 0, village: 0, port: 0, ramps: 0 }
  for (let i = -32; i < 32; i++)
    for (let j = -32; j <= 32; j++) {
      const x = i * X + shift(j * Z),
        z = j * Z
      const q = { x, z, i, j, oldX: x, oldZ: z, a: 0, b: 0, w: 0, e: 0, n: 0, s: 0, fixed: false }
      index.set(key(i, j), q)
      function align(w, e, n, s) {
        q.fixed = true
        q.w = max(q.w, w)
        q.e = max(q.e, e)
        q.n = max(q.n, n)
        q.s = max(q.s, s)
      }
      if (abs(j) === 32) {
        align(120, 120, 170, 170)
        continue
      }
      if (urban(i, j)) {
        totals.town++
        align(411, 411, 410, 410)
        const qs = suburbs(i, j)?.q
        if (qs)
          for (let a of qs)
            align(
              a.a < 0 ? a.w + 49 : 0,
              a.a > 0 ? a.w + 49 : 0,
              a.b < 0 ? a.h + 47 : 0,
              a.b > 0 ? a.h + 47 : 0,
            )
      }
      const m = hamlet(i, j)
      if (m) {
        const west = x - m.mx + m.half + 68,
          east = m.mx + m.half + 68 - x
        align(max(83, west), max(83, east), m.north.h + 108, m.south.h + 108)
        totals.village++
      }
      if (landmarks.has(key(i, j))) {
        align(398, 398, 400, 400)
        totals.port++
        if (i === 0 && j === -16) align(303, 383, 1033, 408)
        if (i === -24 && j === 6) align(565, 665, 638, 304)
        if (i === -12 && j === -25) align(305, 663, 216, 747)
        if (i === -3 && j === -12) align(408, 668, 708, 495)
        if (i === 4 && j === -13) align(267, 830, 146, 146)
        if (i === -15 && j === 19) align(412, 831, 728, 756)
        // Both wharves feed into the two low east-west causeways.
        if (i === -14 && (j === 18 || j === 19)) align(447, 987, j === 18 ? 321 : 919, j === 18 ? 919 : 321)
        if (i === -13 && (j === 18 || j === 19)) align(641, 241, j === 18 ? 314 : 691, j === 18 ? 691 : 314)
        if (
          (i === -12 && j === -27) ||
          (i === -6 && j === -7) ||
          (i === 20 && j === 7) ||
          (i === 4 && j === 22)
        )
          align(95, 0.5 * X - shift(z) - 38, 183, 183)
        if (i === 26 && j === 3) align(454, 602, 547, 687)
        if (i === 10 && j === -18) align(426, 491, 504, 422)
        if ((i === -13 || i === -12) && (j === 5 || j === 6)) align(920, 920, 932, 932)
      }
      if (i === 2 && j === -31) align(257, 181, 238, 196)
      if (i === -13 && j === 4) align(238, 261, 153, 388)
      if (i === 0 && j === -17) align(173, 442, 128, 291)
      // The original motorways have full-diamond interchanges at specific
      // district roads. Surveyed faces must mate over their entire throat.
      for (let r of calls) {
        if (r.axis && r.i === i && abs(z - r.z) < 0.63 * Z) {
          align(152, 152, r.z < z ? z - r.z + 226 : 64, r.z > z ? r.z - z + 226 : 64)
          totals.ramps++
        }
        if (!r.axis && r.j === j && abs(x - r.x) < 0.75 * X) {
          align(r.x < x ? x - r.x + 226 : 64, r.x > x ? r.x - x + 226 : 64, 138, 138)
          totals.ramps++
        }
      }
    }
  // No two crossovers closer than a full town frontage. Preserve
  // admissible grades beside a fixed long slip or municipal street.
  const signed = (x) => max(-1, min(1, x))
  for (const q of index.values()) {
    if (q.fixed) continue
    const { x, z, i, j } = q
    const west = lookup(i - 1, j),
      east = lookup(i + 1, j),
      north = lookup(i, j - 1),
      south = lookup(i, j + 1)
    const r = rng(floor(1322563652 * hash(i, j, 17954)))
    const wet = raw(x, z) < 3
    const targetA = (r() - 0.5) * 331 + 237 * (noise(x, z, 17, 1417) - 0.5)
    const targetB = (r() - 0.5) * 342 + 247 * (noise(x, z, 11, 1721) - 0.5)
    const lowX = max(-210, (west?.e || 0) - X + 522)
    const highX = min(210, X - 522 - (east?.w || 0))
    const lowZ = max(-197, (north?.s || 0) - Z + 531)
    const highZ = min(197, Z - 531 - (south?.n || 0))
    let cost = Infinity
    for (let t = 0; t < 24; t++) {
      let a = clamp(t === 0 ? targetA : (r() - 0.5) * 428, lowX, highX),
        b = clamp(t === 0 ? targetB : (r() - 0.5) * 415, lowZ, highZ)
      // Allow for the distance needed to turn out at the far end of
      // an extended straight. The independent constraints are coupled
      // because each change in X also changes the through distance in Z.
      const gapX = min(X + a - west.e, X - a - east.w)
      const gapZ = min(Z + b - north.s, Z - b - south.n)
      a = clamp(a, -max(36, 0.42 * (gapZ - 332)), max(36, 0.42 * (gapZ - 332)))
      b = clamp(b, -max(36, 0.4 * (gapX - 297)), max(36, 0.4 * (gapX - 297)))
      let u = x + a,
        v = z + b
      if (abs(u - i * X - shift(v)) > 222) continue
      let h = raw(u, v)
      let sx = (raw(u + 49, v) - raw(u - 49, v)) / 98,
        sy = (raw(u, v + 48) - raw(u, v - 48)) / 96
      const grade = hypot(sx, sy)
      let d = ((a - targetA) / 168) ** 2 + ((b - targetB) / 159) ** 2
      if (h > 3) d += 9.68 * grade + max(0, grade - 0.138) * 28 + 4 * max(0, woods(u, v) - 0.59)
      else d += wet ? 0.132 : 6.48
      // Place the crossing itself inland. A long water crossing may still
      // take the direct alignment several metres above the waves.
      if (abs(h - 3) < 4.9) d += 1.28
      if (d < cost) {
        cost = d
        q.x = u
        q.z = v
        q.a = a
        q.b = b
      }
    }
    q.n = q.s = q.w = q.e = 57
    totals.fresh++
  }
  for (let q of index.values())
    if (!q.fixed) {
      const { i, j } = q
      const wet = raw(q.x, q.z) < 3
      const a = lookup(i, j - 1),
        b = lookup(i, j + 1),
        c = lookup(i - 1, j),
        d = lookup(i + 1, j)
      const sx = wrap(b.x - a.x) / (b.z - a.z),
        sz = (d.z - c.z) / wrap(d.x - c.x)
      const range = wet ? 0.15 : 0.311
      q.dx = 0.39 * sx + range * signed((hash(i, j, 4941) - 0.5) * 2)
      q.dz = 0.39 * sz + range * signed((hash(i, j, 6811) - 0.5) * 2)
      // Extremely skewed crossings cost sight distance on both approaches.
      if (abs(q.dx + q.dz) > 0.49) {
        q.dx *= 0.788
        q.dz *= 0.788
      }
    }
  return { index, lookup, totals }
}
