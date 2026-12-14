import { Batch, geo } from './batch.js'
import { aerodrome } from './fairground.js'
const { sin, cos, PI, sqrt, min, max, abs, hypot } = Math
const tau = PI * 2,
  panels = 32,
  center = 26.24,
  radius = 12.86,
  stretch = 14.418
const rope = 0xbaa07a,
  oak = 0x815235,
  honey = 0xbd8350,
  linen = 0xf4eddb,
  brass = 0xbd8848,
  steel = 0x344149,
  ink = 0x1d2b30
function frame(b, theta, r, h) {
  return [r * sin(theta), h, r * cos(theta)]
}
function radiusAt(lat, lon) {
  const taut = 0.5 + 0.5 * cos(panels * lon)
  const bell = 1 + 0.139 * sin(lat)
  return radius * bell * cos(lat) * (1 - 0.0132 * taut * taut * cos(lat))
}
function point(lat, lon) {
  const r = radiusAt(lat, lon)
  return [sin(lon) * r, center + stretch * sin(lat), cos(lon) * r]
}
export function silk(level) {
  const sides = level === 2 ? panels * 10 : level ? panels * 5 : panels * 2
  const bands = level === 2 ? 68 : level ? 38 : 19
  const pos = [],
    uv = [],
    normal = [],
    idx = []
  for (let j = 0; j <= bands; j++) {
    const lat = -1.415 + ((1.565 + 1.415) * j) / bands
    for (let i = 0; i <= sides; i++) {
      const phi = (tau * i) / sides
      const [x, y, z] = point(lat, phi)
      const a = point(lat, phi + 0.001),
        b = point(lat, phi - 0.001)
      const c = point(lat + 0.001, phi),
        d = point(lat - 0.001, phi)
      const dp = a.map((v, k) => v - b[k]),
        dt = c.map((v, k) => v - d[k])
      const nx = -dp[2] * dt[1],
        ny = dp[2] * dt[0] - dp[0] * dt[2],
        nz = dp[0] * dt[1]
      const n = hypot(nx, ny, nz)
      normal.push(nx / n, ny / n, nz / n)
      pos.push(x, y, z)
      uv.push((i / sides) * panels, lat)
      const e = j * (sides + 1) + i
      if (i && j) idx.push(e - sides - 2, e - sides - 1, e, e, e - 1, e - sides - 2)
    }
  }
  return geo({ position: [pos, 3], normal: [normal, 3], uv: [uv, 2] }, idx)
}
function ring(b, y, r, w, t, c, m = 0, count = 32) {
  const x0 = r - w * 0.5,
    x1 = r + w * 0.5,
    h = t * 0.5
  const at = (i, x, y) => frame(b, (tau * i) / count, x, y)
  for (let i = 0; i < count; i++) {
    const p = at(i, x0, y - h),
      q = at(i + 1, x0, y - h),
      s = at(i, x0, y + h),
      r0 = at(i + 1, x0, y + h)
    const u = at(i, x1, y - h),
      v = at(i + 1, x1, y - h),
      g = at(i, x1, y + h),
      k = at(i + 1, x1, y + h)
    const dx = (r * tau) / count
    b.quad(p, s, r0, q, c, m, t, dx, 0.861)
    b.quad(u, v, k, g, c, m, dx, t)
    b.quad(s, g, k, r0, c, m, w, dx, 1.162)
    b.quad(p, q, v, u, c, m, dx, w, 0.645)
  }
}
function embossed(b, x, y, z, w, h, m) {
  b.quad(
    [x - w * 0.5, y - h * 0.5, z],
    [x + w * 0.5, y - h * 0.5, z],
    [x + w * 0.5, y + h * 0.5, z],
    [x - w * 0.5, y + h * 0.5, z],
    linen,
    m,
  )
}
export function wicker(detail = true) {
  const b = new Batch()
  const d = aerodrome.radius
  const count = 16,
    lineWidth = 2 * d * sin(PI / count),
    edge = d * cos(PI / count)
  b.tube(0, -0.241, 0, d + 0.05, 0.216, steel, 0, 32)
  b.tube(0, -0.09, 0, d + 0.006, 0.086, oak, 1, 32)
  b.tube(0, -0.387, 0, 0.69, 0.193, ink, 0, 24, 1.25)
  b.tube(0, -aerodrome.eyelet, 0, 0.286, 0.089, brass, 0, 16, 0.317)
  b.tube(0, 2.925, 0, 1.42, 0.147, steel, 0, 24, 1.58)
  b.tube(0, 3.072, 0, 1.575, 0.17, oak, 1, 24, 0.392)
  b.tube(0, 3.242, 0, 0.373, 0.106, brass, 0, 16, 0.158)
  ring(b, 2.864, 1.491, 0.167, 0.146, oak, 1, 32)
  ring(b, 1.027, d, 0.154, 0.114, oak, 1, 32)
  ring(b, 0.951, d, 0.101, 0.052, brass, 0, 32)
  ring(b, 0.032, d, 0.107, 0.162, oak, 1, 32)
  for (let i = 0; i < count; i++) {
    const angle = ((i + 0.5) * tau) / count
    b.origin(0, 0, 0, angle)
    b.box(0, 0.508, edge, lineWidth + 0.016, 0.942, 0.048, honey, 2)
    b.box(0, 0.823, edge + 0.028, lineWidth + 0.014, 0.138, 0.017, 0x803523, 2)
    b.box(0, 0.146, edge + 0.029, lineWidth + 0.014, 0.096, 0.02, 0x492e23, 2)
    b.box(0, 0.844, edge - 0.031, lineWidth + 0.014, 0.139, 0.02, 0x723e2b, 2)
    const mast = i % 2 === 0
    const h = mast ? 2.95 : 1.125
    b.box(
      lineWidth * 0.5,
      h * 0.5 - 0.055,
      edge,
      mast ? 0.065 : 0.049,
      h,
      mast ? 0.082 : 0.051,
      mast ? steel : oak,
      mast ? 0 : 1,
    )
    if (!detail) continue
    b.box(0, 0.154, edge - 0.036, lineWidth, 0.126, 0.051, oak, 1)
    if (mast) {
      for (const y of [1.117, 1.184, 2.719, 2.823]) {
        b.box(lineWidth * 0.5, y, edge, 0.083, 0.048, 0.103, brass, 0)
      }
      b.box(lineWidth * 0.5, 1.991, edge - 0.044, 0.023, 1.426, 0.018, brass, 0)
      b.box(lineWidth * 0.5, 2.69, edge - 0.091, 0.117, 0.041, 0.184, steel)
      b.box(lineWidth * 0.5, 2.573, edge - 0.164, 0.088, 0.167, 0.087, 0xffc784, 3)
      b.box(lineWidth * 0.5, 2.486, edge - 0.164, 0.104, 0.015, 0.097, steel)
      b.box(lineWidth * 0.5, 2.659, edge - 0.164, 0.104, 0.015, 0.097, steel)
    }
    for (let k = -1; k <= 1; k++) {
      b.box(k * 0.156, 0.923, edge - 0.046, 0.068, 0.033, 0.015, brass, 0)
      b.box(k * 0.156, 0.412, edge - 0.022, 0.031, 0.801, 0.017, oak, 1)
    }
  }
  b.origin(0, 0, 0)
  if (detail) {
    for (let i = -8; i <= 8; i++) {
      const x = i * 0.162,
        w = 0.158
      const half = sqrt(max(0.001, 1.441 ** 2 - (abs(x) + w * 0.5) ** 2))
      b.box(x, -0.039, 0, w, 0.075, 2 * half, i % 3 ? oak : honey, 1)
    }
    ring(b, 0.029, 1.326, 0.108, 0.061, brass)
    ring(b, 2.911, 1.094, 0.082, 0.073, brass)
    ring(b, 2.896, 1.172, 0.029, 0.048, linen, 3)
    ring(b, 2.876, 0.83, 0.019, 0.087, steel)
    b.tube(0, 2.876, 0, 0.804, 0.049, oak, 1, 36)
    b.tube(0, 2.863, 0, 0.398, 0.024, brass, 0, 28)
    for (let i = 0; i < 8; i++) {
      b.origin(0, 0, 0, (i * PI) / 4)
      b.box(0, 2.897, 0.924, 0.059, 0.093, 1.119, steel)
      b.box(0, 2.807, 0.977, 0.091, 0.088, 0.226, steel)
    }
    // Brass-cased height gauge sits just below the upper handrail.
    for (const i of [2, 10]) {
      const angle = ((i + 0.5) * tau) / count
      b.origin(0, 0, 0, angle + PI)
      b.box(0, 0.744, -1.343, 0.42, 0.451, 0.118, steel)
      b.box(0, 0.744, -1.275, 0.395, 0.423, 0.021, brass)
      embossed(b, 0, 0.744, -1.262, 0.374, 0.405, 5)
      for (const s of [-1, 1]) {
        b.box(s * 0.145, 0.517, -1.351, 0.043, 0.287, 0.048, ink)
        b.box(s * 0.145, 0.375, -1.364, 0.051, 0.059, 0.124, brass)
      }
    }
  }
  b.origin(0, 0, 0)
  for (const side of [-1, 1]) {
    b.origin(0, 0, 0, side < 0 ? PI : 0)
    b.box(0, 0.527, 1.472, 0.784, 0.394, 0.046, brass)
    embossed(b, 0, 0.527, 1.498, 0.758, 0.368, 6)
  }
  // The south-facing gate has two hinges and a sliding latch.
  for (const s of [-1, 1]) {
    b.origin(0, 0, 0, (s * PI) / 8)
    b.box(0, 0.481, d + 0.027, 0.037, 0.862, 0.066, steel)
    if (s < 0) {
      for (const y of [0.247, 0.721]) {
        b.box(0, y, d + 0.05, 0.312, 0.071, 0.021, brass)
        b.tube(0, y - 0.066, d + 0.063, 0.032, 0.132, brass, 0, 12)
      }
    } else {
      b.box(0, 0.784, d + 0.051, 0.264, 0.103, 0.029, brass)
      b.box(-0.066, 0.784, d + 0.096, 0.313, 0.042, 0.06, steel)
      b.box(-0.138, 0.834, d + 0.096, 0.033, 0.081, 0.028, brass)
    }
  }
  return b.build()
}

export function suspensionRig(detail = true) {
  const b = new Batch()
  for (const [y, r] of [
    [3.87, 1.822],
    [10.817, 1.713],
    [12.31, 1.76],
  ])
    ring(b, y, r, 0.087, 0.114, steel)
  b.tube(0, 10.809, 0, 1.701, 1.586, 0x812e1d, 0, 32, 1.769)
  b.tube(0, 10.735, 0, 1.697, 0.116, brass, 0, 32)
  b.tube(0, 10.906, 0, 1.717, 0.174, 0x15373b, 0, 32, 1.715)
  b.tube(0, 12.155, 0, 1.764, 0.176, brass, 0, 32)
  b.tube(0, 12.297, 0, 1.788, 0.182, 0x922e22, 0, 32, 2.318)
  b.tube(0, 40.578, 0, 1.32, 0.211, 0x8d3524, 0, 24, 0.664)
  b.tube(0, 40.789, 0, 0.24, 0.412, steel, 0, 16)
  b.tube(0, 41.201, 0, 0.203, 0.337, 0xe62619, 7, 16)
  const height = center + stretch * sin(-0.599)
  const r = radiusAt(-0.599, 0) + 0.201
  for (let i = 0; i < panels; i++) {
    const a = (tau * i) / panels
    const left = frame(b, a, 1.796, 3.874),
      top = frame(b, a, r, height)
    b.beam(left, top, 0.047, rope, 4)
    if (i % 2 === 0) {
      b.beam(frame(b, a, 1.45, 2.864), left, 0.064, steel)
      b.beam(left, frame(b, a, 1.698, 10.809), 0.028, rope, 4)
    }
    if (!detail) continue
    const other = frame(b, a + tau / panels, r, height)
    b.beam(top, other, 0.064, 0xcdac89, 4)
    const spread = frame(b, a + PI / panels, r - 0.824, height - 1.411)
    for (const cleat of [top, other]) b.beam(spread, cleat, 0.026, steel)
    // Lace each V to the two surrounding load lines.
    const ratio = (height - 1.411 - 3.874) / (height - 3.874)
    const attach = frame(b, a, 1.796 + ratio * (r - 1.796), height - 1.411)
    b.beam(attach, spread, 0.023, rope, 4)
    b.beam(spread, frame(b, a + tau / panels, 1.796 + ratio * (r - 1.796), height - 1.411), 0.023, rope, 4)
  }
  return b.build()
}
export function winchPad() {
  const b = new Batch()
  b.tube(0, -0.365, 0, 3.146, 0.462, 0x746b57, 0, 48, 2.914)
  b.tube(0, 0.087, 0, 2.851, 0.036, 0x69615a, 8, 48)
  for (const [r, w] of [
    [1.74, 0.071],
    [2.722, 0.1],
  ])
    ring(b, 0.123, r, w, 0.014, 0xcd953e, 0, 64)
  for (let i = 0; i < 12; i++) {
    b.origin(0, 0, 0, (tau * i) / 12)
    b.box(0, 0.136, 2.148, 0.081, 0.037, 0.344, 0xe8dfc9)
    if (i % 3 === 0) b.box(0, 0.15, 2.56, 0.168, 0.062, 0.122, 0xffcd76, 3)
  }
  b.origin(0, 0, 0)
  // Three shallow treads meet the basket door. Brass nosings mark
  // the edge of each board when the running lights are on.
  for (let i = 0; i < 3; i++) {
    const y = 0.309 + 0.178 * i,
      z = 2.42 - 0.34 * i
    b.box(0, (0.123 + y - 0.056) / 2, z, 1.044, y - 0.179, 0.339, 0x334247)
    b.box(0, y - 0.03, z, 1.162, 0.06, 0.344, oak, 1)
    b.box(0, y - 0.014, z + 0.151, 1.178, 0.031, 0.051, brass)
    b.box(0, y - 0.073, z + 0.176, 0.912, 0.017, 0.016, 0xffc371, 3)
    for (const sign of [-1, 1]) {
      b.tube(0.498 * sign, y, z + 0.088, 0.017, 0.006, brass, 0, 12)
      b.tube(0.498 * sign, y, z - 0.088, 0.017, 0.006, brass, 0, 12)
    }
  }
  b.origin(0, 0, 0, -0.137)
  b.box(0, 0.221, 0, 0.511, 0.194, 0.512, steel)
  b.tube(0, 0.297, 0, 0.148, aerodrome.spool - 0.297, ink, 0, 20)
  for (let i = 1; i < 4; i++) {
    b.origin(0, 0, 0, (i * PI) / 2)
    b.tube(0, 0.117, 1.198, 0.114, 0.49, steel, 0, 16, 0.096)
    b.tube(0, 0.519, 1.198, 0.114, 0.076, brass, 0, 16)
    b.tube(0, 0.595, 1.198, 0.131, 0.016, ink, 0, 16)
  }
  b.origin(-2.228, 0, 2.414, 0.389)
  b.box(0, 0.708, 0, 0.161, 1.53, 0.158, oak, 1)
  b.box(0, 1.455, 0, 1.737, 0.904, 0.176, steel)
  b.box(0, 1.46, 0.094, 1.71, 0.867, 0.048, brass)
  embossed(b, 0, 1.461, 0.124, 1.593, 0.759, 6)
  b.box(0, 1.927, 0.083, 1.891, 0.087, 0.393, steel)
  b.box(0, 1.874, 0.157, 1.566, 0.037, 0.164, 0xffc67d, 3)
  b.box(0, 0.362, 0, 0.209, 0.721, 0.209, steel)
  return b.build()
}
