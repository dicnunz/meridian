import { opening } from './cays/book.js'
import { Batch } from './batch.js'
import { ground, shift, X, Z } from './land.js'

// The suspension bridge and the low causeways are generated separately.
// At Glasswater the north-south span crosses below a pair of hanging lights.
export function glasswater(B, x, z) {
  B.origin(x, 3, z)
  let enamel = 0xb84b2a,
    red = 0x923722,
    slate = 0x384652,
    gold = 0xffce7a
  for (let t of [98, 554]) {
    B.box(t, -1.34, 0, 10, 2.5, 33, slate)
    for (let s of [-1, 1]) {
      let u = s * 10.3
      B.box(t, 39, u, 4.4, 82, 3.73, enamel)
      B.box(t, 38, u - 1.87 * s, 2.53, 77, 0.31, red)
      B.box(t, 80, u, 5, 1.01, 4.14, red)
      B.box(t, 81, u, 0.55, 0.9, 0.55, 0xff4833, 7)
      B.box(t, 0.96, u, 7.7, 5.1, 7.9, 0x918f89)
      for (let h = 18; h < 79; h += 15) {
        B.box(t, h, u, 5, 1.23, 4.02, red)
        B.beam([t, h, u], [t, h + 15, -u], 0.87, enamel)
      }
    }
    for (let h = 18; h <= 78; h += 15) {
      B.box(t, h, 0, 3.71, 2.6, 19, enamel)
      B.box(t, h - 1.25, 0, 3.92, 0.21, 21, red)
    }
  }
  for (let s of [-1, 1]) {
    const at = (a) => {
      let f = (a - 98) / 456
      let h =
        a < 98
          ? 78 * (1 - (98 - a) / 250)
          : a > 554
            ? 78 * (1 - (a - 554) / 250)
            : 78 - 67 * 4 * f * (1 - f)
      return [a, Math.max(0.7, h), s * (6.37 + h * 0.05)]
    }
    for (let a = -142; a < 794; a += 6) {
      let u = at(a),
        v = at(a + 6)
      B.beam(u, v, 0.69, red)
      if (a % 12 === 2 || a % 12 === -10) {
        const crossing = a === 2
        B.beam([a, crossing ? 6.52 : 0.3, s * 5.76], u, 0.106, slate)
        if (!crossing) B.box(a, 0.75, s * 5.2, 0.39, 0.42, 0.41, gold, 7)
      }
    }
    for (let a = -142; a < 794; a += 24) {
      // A shallow steel deck leaves at least 2.36 m beneath the
      // lateral beams, including the narrowest section by a tower.
      if (s < 0) {
        B.box(a, -0.314, 0, 24, 0.496, 12.66, red)
        for (let delta of [-8, 0, 8]) B.box(a + delta, -0.582, 0, 0.213, 0.082, 12.46, slate)
      }
      B.box(a, -0.545, s * 6.295, 24, 0.095, 0.156, slate)
      B.box(a, -0.367, s * 6.384, 0.182, 0.137, 0.146, gold, 7)
      if (a === 2) {
        // A crossbeam hangs from the main cables above the skew junction.
        // Keep the entire crossing clear to six metres above the roadway.
        if (s < 0) {
          B.box(a, 6.49, 0, 0.268, 0.298, 11.99, red)
          for (const h of [6.341, 6.639]) B.box(a, h, 0, 0.428, 0.065, 11.99, slate)
        }
        B.box(a, 6.53, s * 5.76, 0.471, 0.538, 0.42, enamel)
        B.box(a, 6.319, s * 3.36, 0.333, 0.135, 0.741, slate)
      } else {
        B.beam([a, 0, s * 5.53], [a, 5.79, s * 5.53], 0.125, slate)
        B.beam([a, 5.79, s * 5.53], [a, 6.23, s * 3.4], 0.147, slate)
      }
      B.box(a, 6.22, s * 3.36, 0.52, 0.11, 1.04, gold, 7)
    }
  }
}

export function bridges(x, z, s) {
  let B = new Batch()
  for (let across of [true, false]) {
    let step = 8
    for (let j = across ? x : z; j < (across ? x : z) + s; j += step) {
      let a = across ? j : Math.round((x + s / 2 - shift(j)) / X) * X + shift(j),
        b = across ? Math.round((z + s / 2) / Z) * Z : j
      if (b < z || b >= z + s || a < x || a >= x + s) continue
      let A = across ? a + step : a - shift(j) + shift(j + step),
        D = across ? b : b + step
      let h = ground(a, b),
        H = ground(A, D)
      if (Math.min(h, H) > 4) continue
      h = Math.max(h, 3)
      H = Math.max(H, 3)
      const point = (distance, lateral, rise = 0) => [
        a + (A - a) * (distance / step) + (across ? 0 : lateral),
        h + (H - h) * (distance / step) + rise,
        b + (D - b) * (distance / step) + (across ? lateral : 0),
      ]
      B.quad(point(0, -5), point(step, -5), point(step, 5), point(0, 5), 0x636464, 208, step / 6, 10 / 6)
      for (let k of [-1, 1]) {
        // The skew of the other street puts the two guardrail ends at
        // different coordinates. Clip each side at its actual crossing.
        const edge = k * 5
        const origin = across ? shift(b + edge) : 0
        const period = across ? X : Z
        const crossing = origin + period * Math.round((j + step / 2 - origin) / period) - j
        const left = crossing <= step / 2
        let from = left ? Math.max(0, crossing + 5.41) : 0
        let to = left ? step : Math.min(step, crossing - 5.41)
        const gap = across && opening(a + step * 0.5, b, k)
        if (gap) {
          const u = gap[0] - a
          if (u > step * 0.5) to = Math.min(to, u - gap[1])
          else from = Math.max(from, u + gap[1])
        }
        if (to - from < 0.104) continue
        if (j % 64 === 0 && from === 0) {
          B.box(...point(0, edge, 0.781), 0.245, 0.092, 0.255, 0x495057)
          B.box(...point(0, k * 4.979, 0.888), 0.17, 0.142, 0.19, 0xffd192, 7)
        }
        B.beam(point(from, edge, 0.65), point(to, edge, 0.65), 0.22, 0xa1a7a6)
        B.beam(point(from, edge, -0.26), point(to, edge, -0.26), 0.72, 0x707673)
        B.beam(point(from, edge), point(from, edge, 0.71), 0.18, 0x999c96)
        if (to < step) B.beam(point(to, edge), point(to, edge, 0.71), 0.18, 0x999c96)
      }
      if (j % 32 === 0) B.box(a, 1.1, b, across ? 1.3 : 9, 3.54, across ? 9 : 1.3, 0x7c8184)
    }
  }
  return B.build()
}
