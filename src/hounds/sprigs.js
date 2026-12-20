import { rng } from '../land.js'

const { sin, cos, PI } = Math
const tau = 2 * PI

// Tiny meshes in units of plant height. Each ribbon is shaded from the stem
// to the translucent edge, so a blade remains readable from either side.
export function sprig(flower = false) {
  const pos = [],
    ink = [],
    index = []
  function point(x, y, z, r, g, b, part = 0) {
    const i = pos.length / 3
    pos.push(x, y, z)
    ink.push(r, g, b, part)
    return i
  }
  function face(a, b, c) {
    index.push(a, b, c)
  }
  function panel(a, b, c, d) {
    face(a, b, c)
    face(c, b, d)
  }
  function blade(angle, distance, len, bend, width, tint, h = 0, leaf = false) {
    const c = cos(angle),
      s = sin(angle)
    const x = distance * c,
      z = distance * s
    function p(t, side, luma) {
      const arc = bend * t * (0.34 + 0.66 * t)
      const lift = h + len * t - 0.075 * bend * t * t
      const k = luma * tint
      return point(
        x + c * arc - s * side,
        lift,
        z + s * arc + c * side,
        k * (1 + t * 0.115),
        k,
        k * (1 - 0.147 * t),
      )
    }
    const half = width * 0.5
    const a = p(0, leaf ? 0 : -half, 0.55)
    const b = leaf ? a : p(0, half, 0.61)
    const l = p(0.598, -half * (leaf ? 1.46 : 0.747), 0.99)
    const r = p(0.598, half * (leaf ? 1.46 : 0.747), 1.14)
    const tip = p(1, 0.125 * half, 1.25)
    if (leaf) face(a, l, r)
    else panel(a, b, l, r)
    face(l, r, tip)
  }
  if (!flower) {
    const rand = rng(2085)
    for (let i = 0; i < 5; i++) {
      const outer = i >= 3
      const len = (outer ? 0.619 : 0.887) + 0.287 * rand()
      blade(
        i * 2.39996 + 0.397 * rand(),
        0.072 + rand() * (outer ? 0.791 : 0.477),
        len,
        0.173 + (outer ? 0.61 : 0.289) * rand(),
        0.078 + 0.073 * rand(),
        0.763 + 0.316 * rand(),
        -0.076,
      )
    }
    // Two bowed sprays carry the finer strands between silhouette leaves.
    // Ink.xy is UV on these faces. The two sheets sample different sprays.
    for (let sheet = 0; sheet < 2; sheet++) {
      const angle = sheet * 1.479
      const c = cos(angle),
        s = sin(angle)
      let prev
      for (const t of [0, 0.55, 1]) {
        const side = 1.27 + 0.07 * t,
          y = 1.296 * t - 0.179,
          z = 0.295 * t * t - 0.096
        const l = point(-side * c + z * s, y, side * s + z * c, 0, t, sheet, 4)
        const r = point(side * c + z * s, y, -side * s + z * c, 1, t, sheet, 4)
        if (prev) panel(prev[0], prev[1], l, r)
        prev = [l, r]
      }
    }
  } else {
    // A ridged stem, four small lanceolate leaves and a cupped flower head.
    const top = 1.05
    let last = null
    for (let i = 0; i <= 4; i++) {
      const s = sin((tau * i) / 4),
        c = cos((tau * i) / 4)
      const a = point(c * 0.015, -0.079, s * 0.015, 0.38, 0.59, 0.254, 1)
      const b = point(c * 0.011, top, s * 0.011, 0.668, 0.743, 0.285, 1)
      if (last) panel(last[0], last[1], a, b)
      last = [a, b]
    }
    for (let i = 0; i < 4; i++) blade(i * 2.399, 0, 0.24, 0.244, 0.128, 0.882, 0.2 + i * 0.132, true)
    for (let i = 0; i < 11; i++) {
      const a = (i * tau) / 11,
        c = cos(a),
        s = sin(a)
      const lift = sin(i * 2.714) * 0.035
      function petal(r, y, w, k) {
        return point(r * c - w * s, top + y, r * s + w * c, k, k, k, 2)
      }
      const root = petal(0.02, 0, 0, 0.723)
      const l = petal(0.118, 0.022 + lift * 0.56, -0.032, 0.946)
      const m = petal(0.122, 0.009 + lift * 0.53, 0, 0.847)
      const r = petal(0.115, 0.027 + lift * 0.54, 0.032, 0.971)
      const a1 = petal(0.166, 0.051 + lift, -0.023, 0.998)
      const b1 = petal(0.168, 0.05 + lift, 0.024, 0.996)
      const end = petal(0.179, 0.049 + lift, 0, 0.974)
      face(root, l, m)
      face(root, m, r)
      face(l, a1, m)
      face(m, a1, end)
      face(r, m, b1)
      face(m, end, b1)
    }
    const crown = point(0, top + 0.062, 0, 1, 0.866, 0.232, 3)
    let prev
    for (let i = 0; i <= 10; i++) {
      const a = (i * tau) / 10
      const p = point(0.066 * sin(a), top + 0.012, 0.066 * cos(a), 0.928, 0.563, 0.073, 3)
      if (i) face(crown, p, prev)
      prev = p
    }
  }
  return { position: new Float32Array(pos), ink: new Float32Array(ink), index }
}
