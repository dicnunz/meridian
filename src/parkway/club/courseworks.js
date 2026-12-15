// Portable timing structures. Steel base plates carry a row of cells,
// two lit stanchions and a reader across the top. The timing lights are
// a separate pass from the painted metal, so they can pool on the tarmac
// without darkening the structure or hiding the landscape.
import * as T from 'three'
import { clubPoint } from './courses.js'
const { sin, cos, PI, abs, min, max, sqrt } = Math
function geometry(s) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(s.vertices, 3))
  g.setAttribute('tint', new T.Float32BufferAttribute(s.tint, 4))
  g.setAttribute('uv', new T.Float32BufferAttribute(s.uv, 2))
  g.setIndex(s.index)
  return { g, parts: s.parts }
}
const face = () => ({ vertices: [], tint: [], uv: [], index: [], parts: [] })
export function marshal(net, course) {
  const metal = face(),
    light = face(),
    out = {}
  let id = -1,
    lane = 1,
    point
  function locate(at, offset) {
    point = clubPoint(net, course, at, offset, out)
    const a = point.dx * point.side,
      b = point.dz * point.side
    point.right = -b
    point.along = a
    point.grade *= point.side
    point.bank *= point.side
  }
  function vertex(s, p, kind, u, v, level = 1) {
    const [x, y, z] = p,
      n = point
    s.vertices.push(
      n.x + x * n.right + z * n.along,
      n.y + y + n.grade * z + n.bank * x,
      n.z + x * n.along - z * n.right,
    )
    s.tint.push(id, lane, kind, level)
    s.uv.push(u, v)
  }
  function quad(a, b, c, d, kind, level = 1, flip = false) {
    const s = kind >= 12 ? light : metal
    const i = s.vertices.length / 3
    vertex(s, a, kind, 0, 0, level)
    vertex(s, b, kind, 1, 0, level)
    vertex(s, c, kind, 1, 1, level)
    vertex(s, d, kind, 0, 1, level)
    s.index.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  function upright(x, y, z, w, h, k, f = 1) {
    const u = x - 0.5 * w,
      v = x + 0.5 * w
    quad([u, y, z], [v, y, z], [v, y + h, z], [u, y + h, z], k, f)
  }
  function ground(x, y, z, w, d, k, f = 1) {
    const l = x - w * 0.5,
      r = x + w * 0.5,
      a = z - d * 0.5,
      b = z + d * 0.5
    quad([l, y, a], [r, y, a], [r, y, b], [l, y, b], k, f)
  }
  function box(x, y, z, w, h, d, k, f = 1) {
    const a = x - w * 0.5,
      b = x + w * 0.5,
      c = z - d * 0.5,
      e = z + d * 0.5,
      u = y - h * 0.5,
      v = y + h * 0.5
    upright(x, u, c, w, h, k, f)
    upright(x, u, e, w, h, k, f)
    for (let q of [a, b]) quad([q, u, c], [q, u, e], [q, v, e], [q, v, c], k, 0.781 * f)
    for (let q of [u, v]) ground(x, q, z, w, d, k, q === u ? 0.465 * f : f)
  }
  function post(x, y, z, r, h, k, top = r, sides = 12) {
    for (let i = 0; i < sides; i++) {
      const a = (i * 2 * PI) / sides,
        b = ((i + 1) * 2 * PI) / sides
      quad(
        [x + cos(a) * r, y, z + sin(a) * r],
        [x + cos(b) * r, y, z + sin(b) * r],
        [x + cos(b) * top, y + h, z + sin(b) * top],
        [x + cos(a) * top, y + h, z + sin(a) * top],
        k,
        0.89 + 0.11 * cos(a),
      )
    }
  }
  function tower(side, width, h, major) {
    const x = side * width * 0.5
    box(x, 0.056, 0, 0.421, 0.112, 0.88, 0)
    box(x, 0.133, 0, 0.401, 0.069, 0.69, 3)
    for (let z of [-0.33, 0.33]) post(x, 0.112, z, 0.038, 0.021, 1)
    box(x, 0.367, 0, 0.352, 0.478, 0.531, 2)
    upright(x, 0.223, -0.269, 0.306, 0.335, 5, side)
    post(x, 0.614, 0.025, 0.118, h - 0.557, 1, 0.08)
    for (let z of [-1, 1]) {
      const l = z * 0.144
      box(x, 0.58 + (h - 0.58) * 0.5, l, 0.213, h - 0.58, 0.088, 0)
      box(x, 0.58 + (h - 0.58) * 0.5, l * 1.342, 0.143, h - 0.553, 0.026, 3)
    }
    for (let y = 0.755; y < h - 0.047; y += 0.55) box(x, y, 0, 0.238, 0.041, 0.455, 2)
    box(x, h + 0.071, 0, 0.25, 0.153, 0.385, 2)
    if (major) {
      const s = x + side * 0.132
      post(s, 0.181, 0.164, 0.059, h + 0.95, 1, 0.033, 10)
      for (let j = 0; j < 4; j++) box(s, 1.201 + j, 0.045, 0.099, 0.121, 0.347, 2)
      upright(s - side * 0.186, h - 0.204, -0.211, 0.426, 1.319, 4)
    }
    ground(x, 0.028, -0.6, 1.31, 3.68, 14)
    ground(x, 0.036, -1.4, 2.265, 8.872, 13)
    upright(x, 0.02, -0.225, 0.962, h + 0.824, 12)
    upright(x, h - 0.12, -0.243, 2.113, 0.582, 15)
  }
  function arch(gate) {
    const full = gate.lane === 5 || id < 0
    const w = full ? 11.327 : gate.width + 0.209
    const h = full ? 5.487 : 4.076
    locate(gate.at, gate.offset)
    for (let s of [-1, 1]) tower(s, w, h, full)
    // A rigid top beam has visible return baffles and two lines of
    // luminous timing strip. A separate upper plate catches the sun.
    box(0, h + 0.131, 0, w, 0.261, 0.287, 0)
    box(0, h + 0.018, -0.013, w, 0.08, 0.371, 3)
    box(0, h + 0.257, 0, w, 0.066, 0.343, 1)
    for (let s of [-1, 1]) {
      const x = s * (w * 0.5 - 0.306)
      box(x, h + 0.094, 0, 0.497, 0.309, 0.46, 1)
      box(x, h + 0.116, -0.224, 0.398, 0.238, 0.038, full ? 4 : 5, s)
      for (let j = -1; j <= 1; j++) upright(x + j * 0.115, h - 0.121, -0.205, 0.081, 0.112, 3)
    }
    const panel = full ? 5.011 : 2.528,
      ph = full ? 0.946 : 0.642
    box(0, h + 0.266, 0.004, panel + 0.145, ph + 0.104, 0.413, 2)
    upright(0, h + 0.266 - ph * 0.5, -0.207, panel, ph, 6)
    box(0, h + 0.286 + ph * 0.5, 0, panel + 0.21, 0.078, 0.483, 1)
    for (let s of [-1, 1]) {
      const x = panel * 0.5 + 0.1
      for (let j = 0; j < (full ? 8 : 2); j++)
        box(s * (x + j * 0.255), h + 0.072, 0, 0.032, 0.596, 0.109, 2)
    }
    if (full) {
      for (let s of [-1, 1]) upright(s * 3.863, h - 0.005, -0.207, 2.467, 0.51, 4)
    }
    // Paired photo cells across the bed, clear of the road texture.
    ground(0, 0.034, 0.13, w, 0.397, full ? 4 : 5)
    ground(0, 0.031, -0.14, w, 0.108, 3)
    ground(0, 0.041, 0.044, w, 2.208, 16)
    upright(0, 0.04, -0.013, w - 0.046, h - 0.024, 17)
    upright(0, h - 0.107, -0.26, w + 0.03, 0.51, 18)
  }
  function pennants(at, offset, side, finish = false) {
    locate(at, offset)
    const height = finish ? 4.614 : 2.731
    post(0, 0, 0.22, 0.108, 0.492, 2, 0.08, 8)
    post(0, 0.492, 0.22, 0.059, height, 1, 0.022, 8)
    box(0, 0.449, 0, 0.203, 0.769, 0.692, 2)
    upright(0, 0.17, -0.348, 0.203, 0.159, 3)
    const f = height + 0.351
    for (let i = 0; i < 6; i++) {
      const t = i / 6,
        q = t + 1 / 6
      // Blade pennants bow slightly toward the track.
      const a = side * (t * t * 0.309 - 0.056),
        b = side * (q * q * 0.309 - 0.056)
      const width = (t) => side * (0.443 + 0.221 * t - 0.286 * t * t * t)
      const y = f - (1 - t) * 2.35,
        z = y + 2.35 / 6
      const waves = (u) => 0.19 + 0.107 * sin(u * 8)
      quad(
        [a, y, 0.19],
        [a + width(t), y, waves(t)],
        [b + width(q), z, waves(q)],
        [b, z, 0.19],
        i === 4 ? 3 : i < 4 && finish ? 4 : 7,
      )
    }
    ground(0, 0.028, 0, 0.83, 2.463, 14)
  }
  function advance(g) {
    if (id < 0) return
    const leg = course.plan.legs[g.section]
    for (let j = 1; j <= 3; j++) {
      const d = g.at - j * 6.53 - 11
      if (d < leg.at + 3) continue
      const u = g.lane === 4 ? 0 : g.lane === 3 ? 16 - j * 0.38 : g.offset
      locate(d, u)
      for (let side of [-1, 1]) {
        const a = side * 1.049
        quad([a, 0.037, -0.073], [a, 0.037, 0.438], [0, 0.038, 1.66], [0, 0.038, 1.149], 8, 1 - j * 0.093)
      }
    }
    if (g.lane === 3 || g.lane === 5) {
      for (let j = 1; j <= 8; j++) {
        let at = g.at - (j - 1) * 8.126 - 9.28
        if (at < leg.at + 15) continue
        if (g.lane === 3) {
          locate(at, 11.18 - j * 0.37)
          upright(0, 0.142, 0, 0.66, 1.331, 9)
          ground(0, 0.04, 0.1, 1.224, 1.75, 13)
        } else for (let sign of [-1, 1]) pennants(at, 6.4 + sign * 5.604, -sign, true)
      }
    }
  }
  for (let gate of [{ at: 27.6, lane: 6, offset: 6.4 }, ...course.gates]) {
    lane = gate.lane
    const mark = metal.index.length,
      halo = light.index.length
    arch(gate)
    if (id === -1) {
      for (let j = 0; j < 8; j++) {
        for (let side of [-1, 1]) pennants(8 + j * 8.65, 6.4 + side * 5.641, -side)
      }
    } else advance(gate)
    for (let [s, at] of [
      [metal, mark],
      [light, halo],
    ])
      s.parts.push({ id, d: gate.at, at, end: s.index.length })
    id++
  }
  return { body: geometry(metal), halo: geometry(light) }
}
