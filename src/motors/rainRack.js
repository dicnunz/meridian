import { axleStation } from './platform.js'
import { sin, cos, seq, unit, dot, shift, sub, PI, tau, trim, rubber } from './form.js'

// Measure in the plane across the glass. The sloping axis follows the
// centreline, including the wheelbase extension. Each pressure point
// rests on the corresponding triangle of the real, faceted outer pane.
const steps = 20
const home = 0.029
const { min, max, abs, floor } = Math
const mm = (x) => x * 0.001
const trace = (t) => 1.196 * (0.5 - 0.5 * cos(t)) ** 1.17
const list = Array.from({ length: 8 })
const none = new Float32Array(6 * (steps + 1))

export function survey(rows) {
  const n = rows.length - 1,
    m = rows[0].length - 1
  const mid = (row) => row[floor(m * 0.5)].map((v, i) => 0.5 * (v + row[Math.ceil(m * 0.5)][i]))
  const base = mid(rows[0])
  const up = unit(sub(mid(rows[n]), base))
  up[0] = 0
  const normal = [0, -up[2], up[1]]
  const project = (p) => [p[0], dot(sub(p, base), up), dot(sub(p, base), normal)]
  const sheet = rows.map((r) => r.map(project))
  const H = dot(sub(mid(rows[n]), base), up)
  const W = sheet[0][m][0]
  const bins = new Map()
  const bin = (x) => floor(x * 16)
  const triangle = (a, b, c) => {
    const p = sub(b, a),
      q = sub(c, a)
    const det = p[0] * q[1] - q[0] * p[1]
    if (abs(det) < 0.0000001) throw Error('Vanishing glass pane')
    const row = [a[0], a[1], a[2], q[1] / det, -q[0] / det, -p[1] / det, p[0] / det, p[2], q[2]]
    for (let i = bin(min(a[0], b[0], c[0])); i <= bin(max(a[0], b[0], c[0])); i++)
      for (let j = bin(min(a[1], b[1], c[1])); j <= bin(max(a[1], b[1], c[1])); j++) {
        const k = i + 64 * j
        if (!bins.has(k)) bins.set(k, [])
        bins.get(k).push(row)
      }
  }
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++) {
      const a = sheet[j - 1][i - 1],
        b = sheet[j - 1][i],
        c = sheet[j][i],
        d = sheet[j][i - 1]
      triangle(a, b, c)
      triangle(a, c, d)
    }
  function lift(x, y) {
    const triangles = bins.get(bin(x) + 64 * bin(y))
    if (triangles)
      for (let k = 0; k < triangles.length; k++) {
        const a = triangles[k],
          u = x - a[0],
          v = y - a[1]
        const p = u * a[3] + v * a[4],
          q = u * a[5] + v * a[6]
        if (p >= -0.00001 && q >= -0.00001 && p + q <= 1.00001) return a[2] + p * a[7] + q * a[8]
      }
    return NaN
  }
  // A little overlap in the field of view, with both ends clear
  // of the pillar and the inner lip stopping short of the other post.
  const grade = max(...sheet[0].map((p) => p[1])) + H * 0.052
  const feet = [-0.052 * W, 0.846 * W]
  const lengths = [min(0.803 * W, 0.792 * (H - grade)), min(0.857 * W, 0.826 * (H - grade))]
  function at(side, t, angle) {
    const radius = lengths[side] * t
    const x = feet[side] - radius * cos(angle)
    const y = grade + radius * sin(angle)
    return [x, y, lift(x, y)]
  }
  function point(side, t, angle = home, across = 0, height = 0) {
    const [x, y, h] = at(side, t, angle)
    const y2 = y + cos(angle) * across
    if (!Number.isFinite(h)) throw Error('Wiper outside pane')
    return [
      x + sin(angle) * across,
      base[1] + y2 * up[1] + (h + height) * normal[1],
      base[2] + y2 * up[2] + (h + height) * normal[2],
    ]
  }
  return { normal, up, feet, lengths, point, at, H, W, base, lift, grade }
}

// Three nested profiles. A flexible lip follows the glass, the
// spring carries the blade, and the arm ends at its snap-in pin.
export function outsideWipers(B, variant, rows, H, pane) {
  const extra = axleStation(variant) - 1.44
  const warp = (p) => [p[0], p[1], p[2] + extra * min(1, p[2] / 0.968)]
  const undo = (p) => [p[0], p[1], p[2] - extra * min(1, p[2] / (0.968 + extra))]
  const glass = survey(rows.map((v) => seq(H).map((u) => warp(pane(u, v)))))
  for (let s = 0; s < 2; s++) {
    const foot = glass.point(s, 0)
    B.rod(undo(foot), undo(shift(foot, glass.normal, 0.028)), 0.017, rubber, 60, 10)
    B.rod(
      undo(shift(foot, glass.normal, 0.025)),
      undo(shift(foot, glass.normal, 0.031)),
      0.0117,
      trim,
      60,
      9,
    )
    function extrusion(start, end, profile, colour, bright = false, rise = () => 0) {
      const k = B.uv.length
      const M = profile.length
      const stops = seq(end - start, start, end)
      B.patch(
        profile.map((_, i) => i),
        stops,
        (i, t) => {
          const [a, h] = profile[i]
          return undo(glass.point(s, t / steps, home, mm(a), mm(h + rise(t))))
        },
        colour,
        162 + s + (bright ? 2 : 0),
        true,
      )
      let off = k
      for (const t of stops)
        for (const [a] of profile) {
          B.uv[off++] = t / steps
          B.uv[off++] = a * 0.05
        }
    }
    extrusion(
      7,
      20,
      [
        [-0.72, 0.4],
        [0.72, 0.4],
        [2, 5.5],
        [-2, 5.5],
        [-0.72, 0.4],
      ],
      0x131619,
    )
    extrusion(
      7,
      20,
      [
        [-5.7, 5.2],
        [5.7, 5.2],
        [5, 8],
        [0.7, 13],
        [-5.3, 10],
        [-5.7, 5.2],
      ],
      0x272a2b,
    )
    extrusion(
      8,
      19,
      [
        [3.5, 8.9],
        [4.7, 8.8],
        [3.6, 10.9],
        [3.5, 8.9],
      ],
      0x464949,
    )
    extrusion(
      0,
      14,
      [
        [-5, 0],
        [5, 0],
        [5, 5],
        [2, 7],
        [-5, 6],
        [-5, 0],
      ],
      0x242629,
      false,
      (t) => 21 - (5 * t) / 14 + 2 * sin((t * PI) / 14),
    )
    extrusion(
      13,
      14,
      [
        [-7.3, 8],
        [7.3, 8],
        [7.3, 22],
        [5, 25],
        [-6, 24],
        [-7.3, 22],
        [-7.3, 8],
      ],
      0x373838,
    )
    extrusion(
      1,
      4,
      [
        [-6.5, 19],
        [6.5, 19],
        [6.5, 29],
        [4, 30],
        [-5, 30],
        [-6.5, 27],
        [-6.5, 19],
      ],
      trim,
    )
  }
}

export function readRake(g) {
  const { position: p, uv } = g.attributes
  const grid = []
  let width = 0
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i) / 10500
    if (u < 1.995) {
      if (grid.length) break
      continue
    }
    if (u === 2) grid.push([])
    const row = grid[grid.length - 1]
    row.push([p.getX(i) / 24800, p.getY(i) / 31200 + 0.985, p.getZ(i) / 12000])
    if (u === 3) width = row.length
  }
  if (grid.length !== 18 || !width || grid.some((r) => r.length !== width))
    throw Error('Missing wiper chart ' + grid.length + ' by ' + width)
  return survey(grid)
}

export function travelTable(bed, delta, cosine, sine) {
  let lo = 0
  const ux = bed.up[1],
    uz = bed.up[2]
  for (let s = 0; s < 2; s++) {
    const foot = bed.feet[s]
    for (let k = 0; k <= steps; k++) {
      const r = (k * bed.lengths[s]) / steps
      const x = foot - r * cosine,
        y = bed.grade + r * sine
      const u = foot - r * cos(home),
        v = bed.grade + r * sin(home)
      const h = bed.lift(x, y) - bed.lift(u, v)
      delta[lo++] = x - u
      delta[lo++] = (y - v) * ux - h * uz
      delta[lo++] = (y - v) * uz + h * ux
    }
  }
}
// The player shares the cabin motor across the camera cut. Traffic
// machines have individual cycle offsets and only run while occupied.
export function fitRack(U, state) {
  const orient = U.coachArm.value
  const range = U.coachPath.value
  const angle = U.coachPhase.value
  range.w = 0
  orient.set(1, 0, 0, 0)
  U.coachRail.value = none
  if (state.wiperModel == null || state.wheels.z < -0.5 || !state.glass) return
  const rain = U.rainLevel.value * (1 - U.snowfall.value)
  const player = state.wiperPhase !== undefined
  if (player ? !(state.wiperRate > 0 || state.wiperPhase > 0) : rain <= 0.064) return
  const id = state.wiperModel
  const bed = (list[id] ||= readRake(state.glass.geometry))
  const f = player ? state.wiperRate : min(6.83, 3.35 + 2.98 * rain)
  const t = player ? state.wiperPhase : (f * U.clock.value + 0.011713 * (state.serial % 91231)) % tau
  const phi = home + trace(t)
  const c = cos(phi),
    s = sin(phi)
  orient.set(bed.up[1], bed.up[2], s - sin(home), c - cos(home))
  range.set(dot(bed.base, bed.up) + bed.grade, bed.feet[0], bed.feet[1], bed.lengths[0])
  angle.set(bed.lengths[1], t, f, phi - home)
  if (!state.lipMotion) state.lipMotion = new Float32Array(none.length)
  if (state.lipSample !== t || state.lipModel !== id) {
    state.lipSample = t
    state.lipModel = id
    travelTable(bed, state.lipMotion, c, s)
  }
  U.coachRail.value = state.lipMotion
}

// Back shell, pivot, lead and frit on the cabin mirror. The housing
// faces the driver and the mount beds into the measured front pane.
export function insideReturn(B, pane, high, lux) {
  // Curved steel button and the circuit cover share a common footprint.
  const disc = (u, v, h = 0) => {
    const corner = 0.062 * (1 - Math.pow((u - 0.5) * 2, 6))
    const y = 0.814 + 0.151 * v + (0.063 - corner) * (1 - v)
    const width = 0.069 + 0.029 * v
    return pane(0.508 + width * (u - 0.5), y, h)
  }
  B.patch(14, 8, (u, v) => disc(u, v, -0.00041), 0x101214)
  for (let edge of [0, 1]) {
    B.patch(12, 2, (u, v) => disc(u, edge, -0.019 * v), trim)
    B.patch(8, 2, (u, v) => disc(edge, u, -0.019 * v), trim)
  }
  B.patch(10, 3, (u, v) => disc(u, v, -0.01892), trim)
  const toe = disc(0.57, 0.38, -0.017)
  const pivot = [toe[0] + 0.047, toe[1] - 0.046, toe[2] - 0.054]
  const origin = [pivot[0] + 0.026, pivot[1] - 0.015, pivot[2] - 0.052]
  B.rod(toe, pivot, 0.0087, 0x1b1c1d, 60, 10)
  B.oval(...pivot, 0.0111, 0.0121, 0.0147, 0x1f2124, 60, 10, 6)
  B.rod(pivot, origin, 0.0098, 0x2b2d2f, 60, 10)
  const half = lux ? 0.108 : 0.104,
    ht = high ? 0.034 : 0.031
  const caseAt = (x, y, z) => [
    origin[0] + x * 0.987 + z * 0.161,
    origin[1] + y * 0.993 - z * 0.117,
    origin[2] + z * 0.981 - x * 0.161 + y * 0.117,
  ]
  const caseProfile = [
    [0.999, -0.009],
    [1, 0.003],
    [0.983, 0.009],
    [0.933, 0.016],
    [0.86, 0.021],
    [0.689, 0.024],
    [0.36, 0.027],
    [0.061, 0.028],
  ]
  const edge = (t, m, h) => {
    const q = t * tau
    const x = cos(q),
      y = sin(q)
    return caseAt(
      Math.sign(x) * half * m * Math.abs(x) ** 0.46,
      ht * m * Math.sign(y) * Math.abs(y) ** 0.62,
      h,
    )
  }
  B.patch(
    36,
    caseProfile.map((_, i) => i),
    (t, j) => edge(t, ...caseProfile[j]),
    0x252627,
    60,
    true,
  )
  B.patch(12, 3, (u, v) => caseAt(half * 0.16 * (u - 0.5), ht * 0.16 * (v - 0.5), 0.028), trim)
  B.patch(36, 1, (t, v) => edge(t, 1.003, v * 0.0029), 0x181a1d, 60, true)
  B.patch(36, 6, (t, v) => edge(t, 0.981 * (1 - 0.994 * v), -0.0085), 0x8f9599, 121, true)
  for (let i = 0; i < 4; i++) {
    B.patch(
      1,
      4,
      (u, v) =>
        caseAt(i * 0.006 - 0.044 + 0.0026 * u, 0.021 * v - 0.009, 0.0266 - 0.0024 * (2 * v - 1) ** 2),
      0x131518,
    )
  }
}
