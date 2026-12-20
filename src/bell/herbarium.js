import { pivot, pipe, pathOf, turned, patch } from '../craft.js'
import { C, M, PI, tau, jewel } from './iron.js'
import { plots, urns, baskets } from './beds.js'
import { species } from './species.js'

// Every frond lives on a drooping, twisted rachis with folding blades.
// The local normals are retained by the lighting solver and the instanced
// runtime. Larger leaves get more longitudinal samples than small sprays.
const cos = Math.cos,
  sin = Math.sin,
  min = Math.min,
  max = Math.max
const plus = (u, v) => [u[0] + v[0], u[1] + v[1], u[2] + v[2]]
const times = (a, k) => [a[0] * k, a[1] * k, a[2] * k]
const offset = (a, v, k) => [a[0] + v[0] * k, a[1] + v[1] * k, a[2] + v[2] * k]
const dir = (a) => [sin(a), 0, cos(a)]
const side = (a) => [cos(a), 0, -sin(a)]
const norm = (a) => times(a, 1 / (Math.hypot(...a) || 1))
const difference = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
function rolls(seed) {
  let v = seed | 0
  const r = () => {
    v = (Math.imul(v, 1664525) + 1013904223) | 0
    return (v >>> 0) / 4294967296
  }
  r.alt = () => 2 * r() - 1
  r.pick = (a) => a[Math.floor(r() * a.length)]
  return r
}
const greens = [0xecffa2, 0xdfffab, 0xfaf5be, 0xc7e4b2, 0xc0f5ce, 0xcde5ba, 0xffefa6]
const lamps = [0xe86a19, 0xfbba25, 0xeca421, 0xff9419]
function leaf(B, key, control, colour, strength, rows = 3, cols = 2, curl = 0.24, twist = 0.21) {
  const [left, top, width, height] = species[key]
  const hue = typeof colour === 'function' ? colour : () => colour
  const start = B.colourEnd ?? B.c.length
  const points = []
  for (let j = 0; j <= rows; j++) points.push(control(j / rows))
  patch(
    B,
    cols,
    rows,
    (u, t, i, j) => {
      let [o, e, w] = points[j]
      const tangent = norm(difference(points[min(j + 1, rows)][0], points[max(0, j - 1)][0]))
      const topAxis = norm(cross(tangent, e))
      let roll = twist * t * t
      let unit = plus(times(e, cos(roll)), times(topAxis, sin(roll)))
      let n = norm(cross(tangent, unit))
      const q = 2 * u - 1
      const point = plus(offset(o, unit, w * q), times(n, curl * w * (q * q - 0.372)))
      const normal = offset(n, unit, -curl * q * 1.931)
      return [
        point,
        normal,
        (left + 4 + u * (width - 8)) / 2048,
        1 - (top + 4 + (1 - t) * (height - 8)) / 2048,
      ]
    },
    (i, j) => hue((j + 0.5) / rows),
    M.leaf,
    'leaf',
  )
  // Fine differences in age, occlusion at the base, and per-vertex
  // displacement weights. Keep a hard attachment point at each stem.
  const flex =
    key === 'date' || key === 'feather' ? 0.102 : key === 'banana' ? 0.073 : key === 'ivy' ? 0.022 : 0.018
  for (let j = 0, v = start; j < rows; j++)
    for (let i = 0; i < cols; i++)
      for (let k = 0; k < 4; k++, v += 4) {
        let t = (j + (k >= 2 ? 1 : 0)) / rows,
          x = (i + (k === 1 || k === 2 ? 1 : 0)) / cols
        const shade = strength * (0.552 + 0.448 * Math.sqrt(t)) * (0.876 + 0.271 * x)
        B.c[v] *= shade
        B.c[v + 1] *= shade
        B.c[v + 2] *= shade
        B.c[v + 3] = t * t * flex
      }
}
function frond(
  B,
  key,
  root,
  angle,
  span,
  up,
  drop,
  r,
  force = 1,
  colour = 0xffffff,
  light = 1,
  n = 4,
  div = 2,
) {
  const e = dir(angle),
    a = side(angle)
  const w = (species[key][2] / species[key][3]) * Math.hypot(span, up, drop * 0.789) * 0.483 * force
  const sway = r.alt() * 0.191 * span
  const fold = key === 'banana' ? 0.387 : key === 'heart' ? -0.29 : 0.31 * r.alt()
  return leaf(
    B,
    key,
    (t) => {
      const depth = span * t * (0.86 + 0.14 * t),
        lift = up * t + drop * t * (1 - t)
      const p = offset(offset(root, e, depth), a, sway * t * t)
      p[1] += lift
      return [p, a, w]
    },
    colour,
    light,
    n,
    div,
    fold,
    0.593 * r.alt(),
  )
}
function trunk(B, G, x, z, h, r) {
  const phi = tau * r(),
    lean = 0.24 + r() * 0.31
  const point = (t, rise = 0) => {
    const v = lean * (t ** 0.817 - 0.31 * sin(3.081 * t))
    return [x + v * sin(phi), 0.683 + h * t + rise, z + v * cos(phi) + 0.16 * sin(2.44 * t)]
  }
  const seg = Math.floor(h * 4.21),
    rad = 0.194 + 0.058 * r()
  const bark = 47
  // Older leaf bases remain as spiral scars. The wider basal flare
  // covers the fibrous exposed roots at soil level.
  patch(
    B,
    13,
    seg * 2,
    (u, t, i, j) => {
      const p = point(t),
        a = u * tau
      const tilt = 1 + 0.241 * sin(t * 4.09) + 0.317 * cos(t * 6.789) + 0.694 * Math.exp(-t * 32)
      const d = rad * (tilt + (j % 2 === 0 ? 0.026 : 0.173)) * (1 + 0.039 * cos(a * 6 + 0.6 * j))
      let q = offset(p, dir(a), d)
      q[1] += 0.041 * sin(2 * a + 8 * t) + 0.016 * cos(7 * a - 21 * t)
      const n = dir(a)
      n[1] = j % 2 === 0 ? 0.049 : -0.149
      return [q, n, u * tau * rad, t * h]
    },
    (i, j) => (j % 2 === 0 ? 0x9f8f76 : 0x9e8866),
    bark,
  )
  // Fractured frond boots form interlocking, overlapping scales.
  for (let j = 1; j < seg * 0.936; j++) {
    const t = j / seg
    const root = point(t)
    const radius =
      rad * (1 + 0.241 * sin(t * 4.09) + 0.317 * cos(t * 6.789) + 0.694 * Math.exp(-t * 32) + 0.168)
    for (let i = 0; i < 9; i++) {
      const a = ((i + j * 0.44) * tau) / 9 + r.alt() * 0.043,
        e = dir(a),
        v = side(a)
      const u = offset(root, e, radius * 0.964)
      const size = 0.064 + r() * 0.049
      const z = offset(u, v, size * 0.25)
      z[1] += 0.063 * r.alt()
      const hi = offset(z, e, 0.023 + r() * 0.051)
      const low = offset(z, e, -0.017)
      low[1] -= 0.157
      const left = offset(z, v, -radius * 0.327),
        right = offset(z, v, radius * 0.352)
      left[1] -= 0.056 + r.alt() * 0.05
      right[1] -= 0.052 + 0.057 * r.alt()
      const crown = offset(z, e, -0.018)
      crown[1] += 0.102
      const edge = r.pick([0x987858, 0x7d5c3e, 0x9d8066, 0x8b6748, 0xa58457])
      const lip = r.pick([0x5d4d3c, 0x766048, 0xafa074, 0x886a4d])
      B.quad(left, low, right, hi, edge, 47, 0.214, 0.208)
      B.quad(left, hi, right, crown, lip, 47, 0.199, 0.154)
    }
  }
  for (let i = 0; i < 28; i++) {
    const t = i / 28,
      a = t * PI * 19.103,
      base = point(0.874 + 0.113 * t)
    const d = dir(a),
      s = side(a)
    const bottom = offset(base, d, rad * 1.07)
    const p = offset(base, d, 0.336 + r() * 0.139)
    p[1] += 0.174 + r() * 0.163
    B.quad(
      offset(bottom, s, -0.115),
      offset(bottom, s, 0.115),
      offset(p, s, 0.074),
      offset(p, s, -0.061),
      i % 2 ? 0x8d6e3c : 0x7b5a36,
      bark,
      0.264,
      0.491,
    )
    B.quad(
      offset(p, s, -0.061),
      offset(p, s, 0.074),
      offset(base, s, 0.088),
      offset(base, s, -0.094),
      0x79522e,
      bark,
      0.127,
      0.31,
    )
  }
  for (let i = 0; i < 7; i++) {
    const t = r() * tau,
      u = dir(t),
      p = point(0.013)
    let q = offset(p, u, 0.567 + r() * 0.347)
    q[1] = 0.713
    B.beam(p, q, 0.086, 0x774732, bark)
  }
  const crown = point(1)
  jewel(B, ...crown, 0.401, 0.287, 0x766931, bark, 9, 4)
  for (let i = 0; i < 37; i++) {
    const turn = phi + i * 2.39996 + r.alt() * 0.221
    const t = (i + r() * 0.94) / 37,
      d = dir(turn),
      e = side(turn)
    const span = (0.673 + 3.523 * sin(t * 2.186 + 0.642)) * (0.78 + 0.298 * r())
    const climb = t * 7.091 - 3.497
    const high = 2.288 + sin(t * PI) * 2.699
    const p = point(0.969 + 0.031 * t)
    const tip = r.alt() * 0.62
    const curve = (u) => {
      const extension = u * (0.773 + 0.227 * u) * span
      let q = offset(offset(p, d, extension + 0.121), e, tip * u * u)
      q[1] += u * climb + high * sin(u * PI) * 0.418
      return q
    }
    // The light at the tip of the canopy is filtered by fewer leaves.
    const w = (0.41 + 0.229 * r()) * (1 - 0.24 * t ** 3)
    const type = r() > 0.51 ? 'date' : 'feather'
    const colour = t < 0.141 ? 0xd3bd87 : r.pick(greens)
    leaf(
      G,
      type,
      (u) => [curve(u), e, w],
      colour,
      0.964 + 0.21 * t,
      9,
      2,
      -0.242 - r() * 0.41,
      r.alt() * 0.55,
    )
    const count = 5
    for (let k = 0; k < count; k++) {
      let u = (k / count) * 0.82,
        v = ((k + 1) / count) * 0.82
      B.beam(curve(u), curve(v), 0.035 * (1 - u) + 0.012, 0x9c973f, M.leaf)
    }
  }
}
// Wood is a tapered, circular sweep. Successive shoots branch out
// at varying elevations from a single knobbled rootstock.
function shoot(B, a, b, c, base, tip, col, sides = 7, n = 4, type = 47) {
  const d = norm(difference(c, a)),
    right = norm(cross(d, Math.abs(d[1]) > 0.86 ? [1, 0, 0] : [0, 1, 0]))
  const up = norm(cross(d, right))
  const point = (t) => plus(times(a, (1 - t) * (1 - t)), plus(times(b, 2 * t * (1 - t)), times(c, t * t)))
  let l = Math.hypot(...difference(a, c))
  patch(
    B,
    sides,
    n,
    (u, t) => {
      const x = u * tau,
        normal = plus(times(up, cos(x)), times(right, sin(x)))
      return [
        offset(point(t), normal, (base + (tip - base) * t) * (1 + 0.064 * sin(u * 18.84956 + t * 4.811))),
        normal,
        u * base * tau,
        l * t,
      ]
    },
    col,
    type,
  )
  return point
}
function citrus(B, G, root, h, width, r, high = true) {
  const stem = offset(root, dir(r() * tau), 0.21)
  stem[1] += h * 0.481
  const knuckle = offset(root, dir(r() * tau), 0.17)
  knuckle[1] += h * 0.221
  const scale = h / 4
  const bark = 0x665636
  shoot(B, root, knuckle, stem, 0.146 * scale, 0.079 * scale, bark, 9, 5)
  const lim = high ? 8 : 4
  for (let i = 0; i < lim; i++) {
    const a = i * 2.399 + r.alt() * 0.528,
      q = dir(a),
      sidecar = side(a)
    let pivot = offset(stem, q, 0.193 * scale)
    pivot[1] -= scale * 0.186
    const outer = offset(pivot, q, width * 0.741 * (0.64 + r() * 0.421))
    outer[1] += h * (0.134 + r() * 0.27)
    let bend = offset(pivot, q, width * 0.486)
    bend[1] += 0.232 * scale
    const knot = shoot(B, stem, bend, outer, 0.079 * scale, 0.024 * scale, bark, 6, 3)
    let count = high ? 6 : 4
    for (let j = 0; j < count; j++) {
      const start = knot(0.142 + 0.857 * r()),
        angle = a + r.alt() * 1.622
      const b = dir(angle),
        xaxis = side(angle)
      const end = offset(start, b, 0.38 * scale + r() * 0.536 * width)
      end[1] += scale * (0.116 + r() * 0.863)
      const mid = offset(start, b, 0.411 * scale)
      mid[1] += scale * 0.046
      const branch = shoot(B, start, mid, end, 0.034 * scale, 0.012 * scale, bark, 4, 2)
      const leafColor = r.pick(greens)
      for (let k = 0; k < (high ? 6 : 4); k++) {
        let t = 0.245 + 0.754 * r(),
          p = branch(t)
        const exp = angle + k * 2.397 + 0.471 * r.alt()
        let height = (0.54 + r() * 0.356) * scale
        let wind = r.alt() * 0.27
        const force = 0.812 + 0.381 * r()
        frond(
          G,
          'twig',
          p,
          exp,
          height * (0.341 + 0.48 * r()),
          height * (0.56 + 0.336 * r.alt()),
          height * 0.342,
          r,
          0.949,
          leafColor,
          force,
          2,
          1,
        )
        if (k === 0 && r() < 0.637) {
          let point = p.slice()
          point[1] -= 0.103 * scale
          let rad = 0.079 * scale
          jewel(B, ...point, rad, rad * 1.062, r.pick(lamps), M.fruit, 7, 4)
          for (let p = 0; p < 3; p++) {
            const delta = exp + p * 2.094
            frond(
              G,
              'citrus',
              branch(t),
              delta,
              0.154 * scale,
              0.071 * scale,
              0.073,
              r,
              0.8,
              0xd7f1c6,
              1.23,
              2,
            )
          }
        }
      }
    }
  }
}

// Ground planting, graded down from broad foliage to edgings that
// spill over the lip. Keep colours massed into blocks like a nursery.
function heliconia(B, G, root, s, r, stalk = true) {
  const col = r.pick([0xec6023, 0xf25e1e, 0xfe8b12, 0xf78622])
  const phase = r() * tau
  for (let j = 0; j < 9; j++) {
    const t = j / 9
    const a = phase + j * 2.376
    let span = s * (0.717 - 0.476 * t) * (0.721 + r() * 0.576)
    let h = (0.471 + t * 1.192) * s
    const base = offset(root, dir(a), 0.221 * s * r())
    base[1] -= 0.04
    frond(
      G,
      'banana',
      base,
      a,
      span,
      h,
      0.62 * s,
      r,
      1.04,
      r.pick([0xadf8bb, 0x9dd2d6, 0xecf4d1]),
      0.83 + r() * 0.39,
      5,
      2,
    )
  }
  if (!stalk) return
  for (let j = 0; j < 3; j++) {
    const a = phase + j * 2.341,
      root2 = offset(root, dir(a), s * (0.12 + 0.251 * r()))
    const h = s * (1.323 + r() * 0.381)
    root2[1] += h
    B.beam(root, root2, 0.02 * s, 0x535f28, M.leaf)
    const d = dir(a)
    const o = offset(root2, d, -0.11 * s)
    let beak = offset(root2, d, s * 0.351)
    beak[1] += 0.073 * s
    let bend = offset(root2, d, s * 0.081)
    bend[1] -= 0.139 * s
    shoot(B, o, bend, beak, 0.064 * s, 0.004 * s, 0x974d38, 5, 3, M.leaf)
    for (let k = 0; k < 6; k++) {
      let t = k / 6
      let start = offset(o, d, 0.16 * s * t)
      let tip = offset(o, d, (0.346 * t - 0.151) * s),
        mid = offset(start, d, s * (t - 0.31) * 0.22)
      tip[1] += (0.26 - 0.151 * t) * s
      mid[1] += 0.056 * s
      shoot(B, start, mid, tip, 0.038 * s, 0.005 * s, k % 3 === 0 ? 0x5f398a : col, 5, 3, M.leaf)
    }
  }
}
function shrub(G, kind, x, y, z, s, r, n = 8, colour = null) {
  const a = r() * tau
  let key = kind
  for (let i = 0; i < n; i++) {
    let t = (i + 0.5 * r()) / n,
      b = a + 2.399 * i + 0.31 * r.alt()
    const span = s * (0.842 - t * 0.58) * (0.611 + 0.659 * r())
    const up = s * (0.268 + t * (key === 'fern' ? 0.409 : 0.71)) * (0.643 + 0.716 * r())
    const root = offset([x, y, z], dir(b), s * 0.116 * r())
    const tint = colour || r.pick(greens)
    const drop = key === 'fern' ? s * 0.896 : s * 0.349
    frond(
      G,
      key,
      root,
      b,
      span,
      up,
      drop,
      r,
      0.931 + t * 0.296,
      tint,
      0.784 + 0.318 * t + r() * 0.171,
      key === 'fern' || key === 'heart' ? 4 : 2,
      key === 'heart' ? 2 : 1,
    )
  }
}
function annuals(G, x, y, z, r, quantity, mainColour, style = 0) {
  for (let j = 0; j < quantity; j++) {
    let a = r() * tau
    const p = offset([x, y, z], dir(a), r() * 0.327)
    let up = 0.188 + 0.281 * r()
    const color = r() < 0.308 ? 0xffdfa4 : mainColour
    frond(G, 'flower', p, a, 0.177 * r(), up, 0.141, r, 1.054, color, 1.256, 3, 2)
  }
}
function tephra(G, B, small) {
  for (let [x, z, w, d, key, seed] of plots) {
    const r = rolls(seed)
    smallBed(small, G, x, z, w, d, rolls(seed * 931))
    const k = r() > 0.5 ? 1 : -1
    const origin = [x + r.alt() * 0.36, 0.686, z + k * r() * 0.495]
    if (key === 'palm') trunk(B, G, origin[0], origin[2], 5.521 + r() * 3.661, r)
    else citrus(B, G, origin, 3.167 + r() * 1.779, 1.233 + r() * 0.471, r)
    // Cover the soil with a gradient in height from the rootstock to the edges.
    for (let v of [-1, 1])
      heliconia(B, G, [x - 0.356 * r.alt(), 0.683, z + v * d * 0.281], 0.733 + 0.526 * r(), r, r() > 0.213)
    for (let v of [-1, 0, 1]) {
      for (let a of [-1, 1]) {
        shrub(G, 'heart', x + a * 0.69, 0.68, z + v * d * 0.238, 0.666 + r() * 0.692, r, 9)
        shrub(G, 'lance', x + a * 0.961, 0.671, z + v * d * 0.279, 0.453 + r() * 0.593, r, 6)
      }
    }
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * tau,
        px = x + (w - 0.301) * Math.sign(sin(a)) * Math.pow(Math.abs(sin(a)), 0.55)
      const pz = z + (d * 0.5 - 0.347) * Math.sign(cos(a)) * Math.pow(Math.abs(cos(a)), 0.55)
      let fern = i % 3 === 0 || r() < 0.357
      shrub(G, fern ? 'fern' : 'spray', px, 0.68, pz, (fern ? 0.551 : 0.279) + r() * 0.416, r, fern ? 8 : 4)
      if (i % 3 === 1) {
        const color = r.pick([0xff5f11, 0xf7eecc, 0xdd2c47, 0xffbd24, 0xd55bf3])
        annuals(G, px, 0.754, pz, r, 9, color)
      }
    }
    for (let i = 0; i < 10; i++) {
      let s = i % 2 ? 1 : -1,
        cz = z + r.alt() * (d / 2 - 0.46)
      frond(
        G,
        'ivy',
        [x + s * (w - 0.231), 0.789, cz],
        s * PI * 0.5,
        0.412,
        0.059 - r() * 0.583,
        0.482,
        r,
        0.837,
        0xc4e693,
        1.006,
        4,
        2,
      )
    }
  }
}
function balcony(G, B) {
  const r = rolls(9217)
  for (let [x, y, z, num] of baskets) {
    let c = r.pick([0xf8a421, 0xffefcb, 0xf24a46, 0xf97122, 0xd92a69])
    for (let i = 0; i < 9; i++) {
      const pz = z + 1.588 * (i / 4 - 1)
      const yp = y + 0.167
      const h = 0.36 + r() * 0.559
      shrub(G, 'lance', x - 0.05, yp, pz, 0.29 + r() * 0.209, r, 5)
      if (i % 2 === 1) annuals(G, x - 0.017, yp, pz, r, 4, c)
      frond(
        G,
        'ivy',
        [x - 0.144, yp + 0.134, pz],
        -1.697 + 0.39 * r.alt(),
        0.311 + r() * 0.276,
        -h,
        0.37,
        r,
        0.977,
        r.pick(greens),
        0.818 + r() * 0.318,
        3,
        2,
      )
      if (r() > 0.571)
        frond(
          G,
          'ivy',
          [x - 0.144, yp + 0.147, pz],
          -1.617,
          0.49,
          -1.511 * r(),
          0.473,
          r,
          0.689,
          0xf5ebad,
          1.113,
          4,
          1,
        )
    }
  }
  for (let [x, z, s, h = 0] of urns) {
    const y = h + 1.08 * s
    if (Math.abs(z) > 40 || (h > 6 && z > 9)) citrus(B, G, [x, y, z], 2.537 * s, s, r, false)
    else heliconia(B, G, [x, y, z], 0.942 * s, r, h === 0)
    shrub(G, 'fern', x, y, z, 0.781 * s, r, 9)
    if (!h) annuals(G, x, y, z, r, 6, r.pick([0xf94b24, 0xf27743, 0xffdfa4]))
  }
}
export function herbarium(stock) {
  const B = stock('sylvan', { max: 177 })
  const G = stock('citrus', { max: 178, leaf: true })
  const V = stock('trellis', { max: 137, leaf: true })
  const small = stock('duff', { max: 87, quick: 0, cast: false, local: 28 })
  tephra(G, B, small)
  balcony(V, B)
  conservatory(V, B)
}

function smallBed(B, G, x, z, w, d, r) {
  const paving = [0x92877a, 0x78665a, 0xa89a83, 0x544235, 0x6e5e48, 0x756761]
  const petals = [0xebbf30, 0xf6c94f, 0xe3a734, 0xffdf96, 0xe6ccc7]
  // Clusters of small gravel and flecks of crushed clay, displaced
  // from the planting holes. Do not intersect the stone coping.
  for (let j = 0; j < 18; j++) {
    let px = x + r.alt() * (w - 0.379),
      pz = z + r.alt() * (d * 0.5 - 0.471)
    for (let i = 0; i < 9; i++) {
      let u = px + r.alt() * 0.123,
        v = pz + r.alt() * 0.159,
        y = 0.719
      const k = r()
      if (i === 0) {
        shrub(G, 'spray', u, y, v, r() * 0.207 + 0.107, r, 4, k > 0.5 ? 0xd8ebaa : 0x96bb71)
        continue
      }
      if (k > 0.667) {
        const a = r() * tau
        const span = 0.041 + r() * 0.079
        const colour = r.pick([0xeba550, 0x92961c, 0xad963c, 0x9e942e, 0xa3c747, 0xe3cf68])
        leaf(
          G,
          'citrus',
          (t) => [
            [u + span * t * sin(a), y + 0.003 + 0.019 * sin(t * PI), v + span * t * cos(a)],
            side(a),
            span * 0.39,
          ],
          colour,
          1.31,
          2,
          1,
          0.132,
          0,
        )
        continue
      }
      const radius = 0.014 + 0.051 * r() ** 2
      const base = r.pick(paving)
      const n = 4
      patch(
        B,
        n,
        2,
        (s, t) => {
          const a = s * tau,
            b = t * PI * 0.5
          const normal = [0.84 * cos(a) * cos(b), sin(b), 1.174 * sin(a) * cos(b)]
          return [
            [
              u + 1.191 * radius * cos(a) * cos(b),
              y - 0.004 + 0.743 * radius * sin(b),
              v + 0.826 * radius * sin(a) * cos(b),
            ],
            normal,
            s * radius * tau,
            t * radius,
          ]
        },
        base,
        49,
      )
    }
  }
  for (let j = 0; j < 12; j++) {
    const t = (j / 12) * tau,
      dx = 0.887 * sin(t),
      dz = 0.883 * cos(t)
    const root = [x + dx * (w - 0.24), 0.715, z + dz * (d * 0.5 - 0.319)]
    const color = r.pick(petals)
    for (let i = 0; i < 4; i++) {
      const dir = t + i * 2.371
      const p = offset(root, [sin(dir), 0, cos(dir)], r() * 0.313)
      p[1] += 0.322 + 0.344 * r()
      B.beam(root, p, 0.0064, 0x527439, M.leaf)
      for (let k = 0; k < 7; k++) {
        const u = dir + (tau * k) / 7
        const len = 0.031 + r() * 0.028
        const tip = offset(p, [sin(u), 0.321 + r() * 0.34, cos(u)], len)
        const l = offset(p, [sin(u), -0.179, cos(u)], len * 0.491)
        B.quad(
          p,
          offset(l, side(u), len * 0.357),
          tip,
          offset(l, side(u), -len * 0.357),
          color,
          M.leaf,
          len,
          len,
        )
      }
      B.tube(...p, 0.012, 0.009, 0xf48717, M.fruit, 5)
    }
  }
}

// Suspend the trailing foliage above the gallery circulation strip.
// Each weathering iron bracket returns to the thick window pier.
function conservatory(G, B) {
  const r = rolls(773991)
  for (let k = -6; k <= 6; k++) {
    if (Math.abs(k) === 2) continue
    const z = k * 6,
      x = 25.442,
      y = 9.351 + 0.162 * r.alt()
    const w = r.pick([0x9a4d36, 0x986847, 0x7c5640, 0x356358])
    B.box(26.691, 10.227, z, 0.121, 0.844, 0.243, C.rail, M.iron)
    B.box(25.936, 10.529, z, 1.612, 0.071, 0.076, C.iron, M.iron)
    B.beam([26.692, 9.926, z], [25.712, 10.509, z], 0.041, C.rail, M.iron)
    jewel(B, 25.138, 10.521, z, 0.059, 0.071, C.brass, M.brass, 8, 4)
    B.tube(x, y + 0.931, z, 0.023, 10.523 - y - 0.931, C.copper, M.brass, 6)
    turned(
      B,
      x,
      y - 0.274,
      z,
      [
        [0.071, 0],
        [0.244, 0.033],
        [0.384, 0.131],
        [0.407, 0.227],
        [0.424, 0.252],
        [0.425, 0.312],
        [0.331, 0.321],
      ],
      w,
      M.ceramic,
      12,
    )
    B.tube(x, y - 0.022, z, 0.434, 0.031, C.brass, M.brass, 12)
    B.tube(x, y + 0.006, z, 0.362, 0.019, 0x382d20, M.dirt, 12)
    for (let i = 0; i < 3; i++) {
      let d = (i * tau) / 3 + 0.365
      let pt = [x + sin(d) * 0.427, y + 0.019, z + cos(d) * 0.427]
      B.beam(pt, [x, y + 0.942, z], 0.014, C.copper, M.brass)
      jewel(B, ...pt, 0.034, 0.038, C.brass, M.brass, 6, 3)
    }
    shrub(G, 'heart', x, y, z, 0.542, r, 8)
    shrub(G, 'fern', x, y, z, 0.823, r, 15)
    annuals(G, x, y + 0.082, z, r, 9, k % 2 === 0 ? 0xff7c32 : 0xffb841)
    for (let i = 0; i < 16; i++) {
      const a = i * 2.39996 + 0.58 * r()
      const o = offset([x, y + 0.096, z], dir(a), 0.259 + r() * 0.093)
      frond(
        G,
        'ivy',
        o,
        a,
        0.341 + r() * 0.28,
        -0.36 - r() ** 2 * 0.729,
        0.339,
        r,
        0.844 + r() * 0.322,
        r.pick(greens),
        0.951,
        4,
        2,
      )
    }
  }
}
