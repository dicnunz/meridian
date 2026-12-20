import { tent, tau } from './bearings.js'
import { ink as C, finish as M, along, inc, radial } from './iron.js'
import { crown } from './trapeze.js'
import { tickets } from './press.js'
import { sunburst } from './gateway.js'
const { sin, cos, PI, tanh, abs, max, min, pow, sqrt } = Math
const r = tent.radius,
  eave = tent.wall,
  peak = tent.peak,
  n = 40,
  step = tau / n
const scarlet = 0xb91b28,
  cream = 0xffefcc,
  wine = 0x75102a,
  violet = 0x2b163f,
  indigo = 0x382658
const B = C.brass,
  G = C.gold,
  T = M.brass
// A double king-pole marquee. Resolve the roof gores into catenaries
// between the seam ropes. Their crown follows a scalloped ridge, under
// a narrow second cap, instead of pinching the canvas into a cone.
export function silkPoint(a, t, d = 0) {
  const l = 1 - t
  const x = sin(a),
    z = cos(a)
  const u = tanh(2.13 * x) / tanh(2.13)
  const ridge = crown * 1.064 * u
  const ridgeY = peak - 1.443 * (1 - pow(abs(u), 3.24))
  const seam = sin(a * 20)
  const cup = seam * seam
  const sag = t * l * (5.268 + 1.38 * (1 - x * x)) + 0.171 * cup * t
  const y = t * eave + l * ridgeY - sag
  return [l * ridge + t * x * (r + 0.26), y + d, t * z * (r + 0.26) + l * z * 0.531]
}
const wallPoint = (a, v, o = 0) => {
  const fold = 0.062 * sin(83 * a + v * 0.91) + 0.021 * sin(157 * a + v * 2.921)
  const sag = 0.086 * sin(20 * a) ** 2
  const radius = r - 0.049 + fold * (1 - v * 0.77) + o
  return radial(radius, a, -0.466 + v * (eave + 0.479) - sag * 0.843)
}
export function skySilk(F) {
  const high = F.joinery,
    mid = F.relief
  const rows = high ? 13 : mid ? 8 : 4,
    slices = high ? 5 : mid ? 3 : 1
  for (let j = 0; j < n; j++) {
    let a = step * j,
      b = a + step
    let red = j % 2 === 0
    let col = red ? scarlet : cream
    for (let k = 0; k < slices; k++) {
      const al = a + (k * step) / slices,
        ar = a + ((k + 1) * step) / slices
      for (let i = 0; i < rows; i++) {
        const t = i / rows,
          v = (i + 1) / rows
        let p = silkPoint(al, t),
          q = silkPoint(ar, t),
          s = silkPoint(ar, v),
          u = silkPoint(al, v)
        // The alternating broad and narrow (gold) border is sewn along
        // the hem. A second canvas on the inside carries the night sky.
        F.quad(p, q, s, u, col, M.canopy, (1.047 + 1.032 * t) / slices, 16 / rows)
        if (mid) {
          const inside = (v) => inc(v, 0, -0.063, 0)
          F.quad(
            inside(p),
            inside(u),
            inside(s),
            inside(q),
            red ? indigo : violet,
            M.silk,
            2 / slices,
            16 / rows,
          )
        }
        if (k === 0 && mid) {
          F.rod(p, u, high ? 0.024 : 0.031, red ? wine : 0xe5bb7b, M.canvas, high ? 6 : 4, false)
          if (j % 2 === 0) {
            F.rod(inc(p, 0, -0.088, 0), inc(u, 0, -0.088, 0), 0.042, B, T, 5, false)
            F.bulb(inc(u, 0, -0.154, 0), 0.052, j % 4 ? C.bulb : 0x9ba0ff, 3, 0.5, t * 0.931 + j * 0.35)
          }
        }
      }
      const fringe = (angle, m) => {
        const [x, h, z] = silkPoint(angle, 1)
        const sag = 0.437 * sqrt(max(0, sin((PI * (angle - a)) / step)))
        return [x * 1.002, h - 0.683 - sag + m, z * 1.002]
      }
      const q = fringe(al, 0),
        s = fringe(ar, 0)
      F.quad(q, s, silkPoint(ar, 1, 0.023), silkPoint(al, 1, 0.023), red ? wine : scarlet, M.velvet)
      if (mid) {
        F.quad(q, s, fringe(ar, 0.097), fringe(al, 0.097), G, M.brassLit)
        F.rod(inc(q, 0, -0.032, 0), inc(s, 0, -0.032, 0), 0.036, B, T, 5, false)
        F.bulb(inc(q, 0, -0.073, 0), 0.077, C.bulb, 2, 0.62, (j + k / slices) * 0.061)
        F.bulb(inc(silkPoint(al, 1), 0, 0.069, 0), 0.062, C.bulb, 2, 0.424, j * 0.071)
        if (high && k === 2) {
          const p = silkPoint(0.5 * (ar + al), 1, -0.411)
          p[0] *= 1.007
          p[2] *= 1.007
          F.ellipsoid(p, 0.106, 0.151, 0.106, G, T, 8, 5)
        }
      }
      // Close the two faces of the seam at the ridge.
      F.quad(
        silkPoint(al, 0, 0.018),
        silkPoint(ar, 0, 0.018),
        [(crown * 1.064 * tanh(2.13 * sin(ar))) / tanh(2.13), silkPoint(ar, 0)[1] + 0.017, 0],
        [(crown * 1.064 * tanh(2.13 * sin(al))) / tanh(2.13), silkPoint(al, 0)[1] + 0.017, 0],
        scarlet,
        M.canvasLit,
      )
    }
    // A pair of gores is left open for the audience aisle.
    if (j !== 0 && j !== n - 1) {
      let take = high ? 13 : mid ? 5 : 1
      let height = high ? 7 : mid ? 3 : 1
      for (let k = 0; k < take; k++) {
        const l = a + (k * step) / take,
          u = a + ((k + 1) * step) / take
        for (let i = 0; i < height; i++) {
          const lo = i / height,
            hi = (i + 1) / height
          F.quad(
            wallPoint(l, lo),
            wallPoint(u, lo),
            wallPoint(u, hi),
            wallPoint(l, hi),
            red ? wine : cream,
            M.canvas,
            2 / take,
            6 / height,
          )
        }
      }
    }
    const tip = wallPoint(a, 1, -0.09)
    if (mid && j) {
      F.rod(wallPoint(a, 0, -0.071), tip, 0.069, wine, M.wood, high ? 8 : 5, false)
      let lo = radial(r + 0.09, a, -0.42),
        hi = radial(r + 0.091, a, eave)
      if (high) {
        F.rod(lo, hi, 0.031, 0xc8ab74, M.canvas, 6)
        for (let v of [0.164, 0.932])
          F.rod(along(lo, hi, v), along(lo, hi, v + 0.032), 0.059, 0xffd891, T, 7)
      }
      if (j % 2) {
        // Cross braces of the tent rail. Keep every foot and mooring shoe
        // inside the low circular fence.
        const anchor = radial(r + 0.39, a, -0.056)
        F.rod(radial(r + 0.2, a, eave + 0.073), anchor, 0.025, B, T, 5)
        F.rod(inc(anchor, 0, -0.389, 0), inc(anchor, 0, 0.274, 0), 0.057, C.steel, M.steel, 6)
        F.bulb(inc(anchor, 0, 0.344, 0), 0.062, C.honey)
      }
    }
  }
  if (mid) {
    for (let h of [0.581, 0.859]) F.rim([0, h, 0], r + 0.294, 0.021, B, T, 92, 5, 0.143, tau - 0.143, 'y')
    F.spin(
      [0, 0, 0],
      [
        [0.15, r + 0.117],
        [0.47, r + 0.11],
        [0.531, r + 0.137, G, T],
        [0.572, r + 0.146, G, T],
      ],
      wine,
      M.velvet,
      92,
      0.142,
      tau - 0.142,
      'y',
      false,
    )
  }
  for (let v of [-1, 1]) {
    const x = v * crown * 1.064
    F.rod([x, peak - 0.846, 0], [x, peak + 2.712, 0], 0.072, B, T, 12)
    F.ellipsoid([x, peak + 0.021, 0], 0.527, 0.478, 0.527, G, M.brassLit, mid ? 20 : 8, mid ? 8 : 4)
    F.ellipsoid([x, peak + 2.733, 0], 0.189, 0.188, 0.189, G, M.brassLit, 10, 6)
    F.bulb([x, peak + 2.897, 0], 0.211, C.bulb)
    const cnt = high ? 18 : mid ? 11 : 4
    function pennant(t, k) {
      const y = peak + 2.518 - 0.443 * t
      return [
        x + 2.794 * t,
        y + 0.167 * sin(5.344 * t) - k * (1 - t) * 1.316,
        0.487 * sin(6.617 * t) + 0.863 * t,
      ]
    }
    for (let i = 0; i < cnt; i++) {
      const a = i / cnt,
        s = (i + 1) / cnt
      F.quad(
        pennant(a, 0),
        pennant(s, 0),
        pennant(s, 1),
        pennant(a, 1),
        v > 0 ? scarlet : indigo,
        M.canvasLit,
      )
      if (mid)
        for (let t of [0.044, 0.932])
          F.quad(pennant(a, t), pennant(s, t), pennant(s, t + 0.053), pennant(a, t + 0.053), G, M.brassLit)
    }
  }
}
export function proscenium(F) {
  const mid = F.relief,
    fine = F.joinery
  const z = 12.634
  for (let side of [-1, 1]) {
    const x = side * 2.063
    F.box(x, 2.425, z, 0.273, 5.438, 0.387, wine, M.wood)
    F.rod([x, -0.226, z + 0.279], [x, 4.998, z + 0.279], 0.113, B, T, fine ? 12 : 6)
    F.rod([x, 0.201, z + 0.279], [x, 4.077, z + 0.279], 0.122, indigo, M.velvet, fine ? 12 : 6)
    for (let h of [0.07, 0.226, 0.317, 3.756, 3.964, 4.031])
      F.rod([x, h - 0.052, z + 0.279], [x, h + 0.052, z + 0.279], 0.139, G, T, fine ? 12 : 6)
    if (mid) {
      F.bulbs([x, 0.354, z + 0.415], [x, 3.614, z + 0.415], 15, 0.062, C.bulb, 2, 0.635)
      F.bulb([x, 4.373, z + 0.54], 0.111, C.bulb)
      // A heavy loop of gathered velvet. The waist pulls to the
      // brass cord and releases again just above the sawdust.
      function pelmet(t, k) {
        const v = t - 0.412
        const d = 0.523 + 5.471 * v * v
        const wave = 0.118 * sin(11 * PI * k + v)
        return [
          side * (2.453 - (1 - k) * d * 0.667),
          t * 3.659,
          0.368 + z + wave + 0.152 * k - 0.529 * v * v,
        ]
      }
      const n = fine ? 20 : 8,
        h = fine ? 16 : 6
      for (let j = 0; j < n; j++)
        for (let k = 0; k < h; k++) {
          const lo = k / h,
            hi = (k + 1) / h
          const a = pelmet(lo, j / n),
            b = pelmet(lo, (j + 1) / n),
            c = pelmet(hi, (j + 1) / n),
            d = pelmet(hi, j / n)
          F.quad(a, b, c, d, scarlet, M.velvet)
          if (j === 0) F.rod(a, d, 0.026, G, T, 5, false)
        }
      const cord = [side * 2.226, 1.797, z + 0.572]
      F.rod([side * 2.01, 1.923, z + 0.43], cord, 0.032, G, T, 6)
      F.rod(cord, inc(cord, 0.137 * side, -0.307, 0.019), 0.021, B, T, 5)
      F.rod(
        inc(cord, 0.133 * side, -0.274, 0.023),
        inc(cord, 0.146 * side, -0.534, 0.031),
        0.063,
        G,
        M.canvas,
        9,
        true,
        0.103,
      )
    }
  }
  F.box(0, 4.491, z + 0.196, 4.831, 1.208, 0.97, wine, M.wood)
  F.board(0, 4.394, z - 0.299, 4.371, 0.747, tickets.strip(15), -1, M.backlit)
  F.box(0, 3.71, z + 0.371, 4.16, 0.419, 0.804, indigo, M.velvet)
  F.origin(0, 0, 0.657)
  F.box(0, 4.49, z, 4.936, 1.193, 0.457, wine, M.velvet)
  F.box(0, 3.739, z, 4.309, 0.457, 0.369, indigo, M.velvet)
  F.box(0, 5.098, z, 5.299, 0.211, 0.538, B, T)
  F.board(0, 4.464, z + 0.234, 4.631, 0.934, tickets.strip(12), 1, M.backlit)
  F.board(0, 3.757, z + 0.19, 3.981, 0.409, tickets.strip(13), 1, M.backlit)
  if (mid) {
    for (let side of [-1, 1]) {
      F.bulbs([side * 2.374, 3.996, z + 0.317], [side * 2.374, 4.958, z + 0.317], 6, 0.068, C.bulb)
      sunburst(F, [2.796 * side, 4.518, z + 0.081], 0.619, 1, 11)
    }
    for (let y of [3.925, 5.006]) {
      F.bulbs([-2.387, y, z + 0.324], [2.387, y, z + 0.324], 29, 0.063, C.bulb, 1, 0.773)
      F.box(0, y, z + 0.261, 4.826, 0.051, 0.054, G, T)
    }
    F.box(0, 5.394, z, 3.517, 0.529, 0.317, indigo, M.velvet)
    F.board(0, 5.391, z + 0.169, 3.419, 0.469, tickets.strip(14), 1, M.backlit)
  }
}
