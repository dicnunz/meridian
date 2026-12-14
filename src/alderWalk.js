import { Batch } from './batch.js'
import { ground } from './land.js'
import { overlook, paths } from './alder.js'
import { benches, junctions, markers, kiosk } from './wayfinding.js'

const cedar = 0x966640,
  cut = 0xb38259,
  bark = 0x6b472c,
  post = 0x805b38,
  shoe = 0x485355,
  iron = 0x273837,
  slate = 0x40504f,
  lead = 0x707978,
  brass = 0xd1ae74
const colours = paths.map((q) => parseInt(q.colour.substring(1), 16))

// Marking material uses a single page. CanvasTexture's y points up at
// render time. Keep a small gutter to avoid pulling in the next panel.
function print(P, a, b, c, d, row = -1) {
  const x = row < 0 ? 0 : (row % 2) * 1024,
    y = row < 0 ? 0 : 1024 + 170 * Math.floor(row / 2)
  const i = (x + 7) / 2048,
    j = 1 - (y + 7) / 2048
  const u = (x + (row < 0 ? 2041 : 1017)) / 2048,
    v = 1 - (y + (row < 0 ? 1017 : 163)) / 2048
  P.quad(a, b, c, d, 0xffffff)
  P.st.splice(-8, 8, i, v, u, v, u, j, i, j)
}

function pillar(B, x, z, h, w = 0.172, y = -0.357) {
  B.box(x, (y + h) * 0.5, z, w, h - y, w, post, 1)
  B.block(x, h * 0.5, z, w, h, w)
  B.box(x, 0.061, z, w + 0.017, 0.147, w + 0.017, shoe)
  B.box(x, 0.136, z, w + 0.026, 0.023, w + 0.026, iron)
  for (const s of [-1, 1]) B.box(x, 0.077, z + s * (w * 0.5 + 0.012), 0.035, 0.034, 0.014, lead)
}
function canopy(B, w, start, end, y, pitch, frames) {
  const length = end - start
  for (const sign of [-1, 1]) {
    const x = w * 0.5 * sign
    const a = [x, y, start],
      b = [x, y, end],
      c = [0, y + pitch, end],
      d = [0, y + pitch, start]
    B.quad(a, b, c, d, slate, 2, length, w * 0.5)
    const soffit = (q) => [q[0], q[1] - 0.078, q[2]]
    B.quad(soffit(b), soffit(a), soffit(d), soffit(c), bark, 1, length, w * 0.5)
    for (const [begin, finish] of [
      [a, b],
      [b, c],
      [d, a],
    ])
      B.beam(begin, finish, 0.121, iron)
    for (let n = 1; n < Math.ceil(length / 0.43); n++) {
      const z = start + (n * length) / Math.ceil(length / 0.43)
      B.beam([x, y + 0.034, z], [0, y + pitch + 0.034, z], 0.052, shoe)
    }
    for (const z of frames) {
      B.beam([x, y - 0.107, z], [0, y + pitch - 0.107, z], 0.129, cedar, 1)
      B.box(sign * w * 0.181, y + 0.246 * pitch - 0.159, z, 0.094, 0.325 * pitch, 0.103, cut, 1)
    }
  }
  B.box(0, y + pitch + 0.026, (start + end) * 0.5, 0.223, 0.105, length + 0.153, lead)
  for (const z of frames) B.box(0, y - 0.18, z, w - 0.35, 0.175, 0.12, bark, 1)
}
function booth(B, P) {
  const { x, z, angle } = kiosk,
    y = ground(x, z)
  B.origin(x, y, z, angle)
  P.origin(x, y, z, angle)
  const w = 2.86,
    h = 1.43,
    t = 1.451
  for (const s of [-1, 1]) {
    pillar(B, s * 1.578, 0, 2.441, 0.178)
    B.beam([s * 1.55, 2.12, 0.044], [s * 1.179, 2.434, 0.044], 0.103, cut, 1)
    for (const u of [-1, 1]) {
      B.beam([s * 1.579, 2.063, 0.02], [s * 1.579, 2.447, u * 0.417], 0.095, bark, 1)
      for (const b of [0.679, 2.215]) {
        B.box(s * 1.574, b, u * 0.094, 0.057, 0.054, 0.032, shoe)
        B.box(s * 1.574, b, u * 0.115, 0.027, 0.023, 0.013, brass)
      }
    }
  }
  canopy(B, 3.91, -0.481, 0.676, 2.552, 0.428, [-0.377, 0.012, 0.528])
  B.shelter(3.566, 2.569, 1.172)
  B.box(0, t, 0, 3.114, 1.597, 0.104, bark, 1)
  B.block(0, 1.42, 0, 3.084, 1.616, 0.19)
  for (const s of [-1, 1]) {
    B.box(0, t + s * (h * 0.5 + 0.045), 0.066, 2.96, 0.097, 0.122, cedar, 1)
    B.box(s * (w * 0.5 + 0.035), t, 0.066, 0.079, h, 0.086, cut, 1)
    B.box(s * (w * 0.5 + 0.007), t, 0.107, 0.014, h, 0.027, brass)
    B.box(0, t + s * (h * 0.5 + 0.004), 0.107, w, 0.014, 0.027, brass)
    B.box(0, t + s * 0.753, -0.089, 3.049, 0.084, 0.09, cedar, 1)
    B.beam([s * 1.357, t + 0.642, -0.085], [0, t - 0.678, -0.085], 0.094, cedar, 1)
  }
  B.box(0, 0.645, 0.136, 3.244, 0.075, 0.254, cut, 1)
  B.box(0, 2.315, 0.111, 1.571, 0.064, 0.113, shoe)
  B.box(0, 2.277, 0.12, 1.49, 0.028, 0.072, 0xffdfa1, 7)
  print(
    P,
    [-w / 2, t - h / 2, 0.075],
    [w / 2, t - h / 2, 0.075],
    [w / 2, t + h / 2, 0.075],
    [-w / 2, t + h / 2, 0.075],
  )
  for (const s of [-1, 1])
    for (let n = 0; n < 3; n++) {
      if (s > 0) B.origin(x, y, z, -1.598)
      const offset = s * (3.435 + n * 2.118)
      pillar(B, offset, -0.081, 0.861, 0.156)
      B.box(offset, 0.86, -0.081, 0.167, 0.037, 0.167, shoe)
      if (n)
        for (const u of [0.72, 0.351]) B.box(offset - s * 1.059, u, -0.057, 2.139, 0.108, 0.108, cedar, 1)
      if (n) B.block(offset - s * 1.059, 0.562, -0.057, 2.13, 0.55, 0.103)
    }
}
function pointers(B, P) {
  for (const q of junctions) {
    const { x, z } = q,
      y = ground(x, z)
    B.origin(x, y, z)
    pillar(B, 0, 0, 2.179, 0.158)
    B.box(0, 2.191, 0, 0.189, 0.051, 0.189, iron)
    B.box(0, 2.231, 0, 0.156, 0.027, 0.156, brass)
    for (const arm of q.arms) {
      const t = 1.95 - (arm.row % 3) * 0.317,
        h = 0.113
      const x0 = 0.138,
        x1 = 1.519
      B.origin(x, y, z, arm.angle)
      P.origin(x, y, z, arm.angle)
      B.box(0.783, t, 0, 1.482, 0.254, 0.073, bark, 1)
      const colour = colours[arm.type]
      for (const sign of [-1, 1]) {
        const face = sign * 0.052,
          a = sign > 0 ? x0 : x1,
          b = sign > 0 ? x1 : x0
        print(P, [a, t - h, face], [b, t - h, face], [b, t + h, face], [a, t + h, face], arm.row)
        const A = [1.519, t - 0.129, sign * 0.044],
          C = [1.519, t + 0.129, sign * 0.044],
          E = [1.719, t, sign * 0.044]
        B.quad(A, C, E, E, colour)
        B.box(0.097, t, sign * 0.041, 0.029, 0.029, 0.025, brass)
        B.box(0.666, t + sign * 0.089, 0, 0.12, 0.032, 0.081, iron)
      }
      for (const s of [-1, 1])
        B.quad(
          [x1, t + s * 0.129, -0.044],
          [x1, t + s * 0.129, 0.044],
          [1.72, t, 0.044],
          [1.72, t, -0.044],
          colour,
        )
    }
  }
}
function blazes(B) {
  for (const q of markers) {
    const { x, z } = q,
      y = ground(x, z)
    B.origin(x, y, z, q.angle)
    const colour = colours[q.type]
    B.box(0, 0.341, 0, 0.147, 1.399, 0.147, post, 1)
    B.box(0, 0.897, 0, 0.153, 0.196, 0.153, iron)
    B.box(0, 0.914, 0, 0.163, 0.109, 0.163, colour)
    B.box(0, 1.034, 0, 0.159, 0.042, 0.159, shoe)
    B.box(0, 0.145, 0, 0.161, 0.312, 0.163, bark)
    B.block(0, 0.546, 0, 0.147, 1.063, 0.147)
  }
}
function seat(B, q) {
  B.origin(q.x, q.y, q.z, q.angle)
  const depth = q.platform ? 0 : -0.231
  for (const x of [-0.809, 0.809]) {
    for (const z of [-0.163, 0.191]) {
      B.beam([x, depth, z], [x, 0.421, z * 0.817], 0.073, iron)
      B.box(x, 0.037, z, 0.172, 0.074, 0.146, shoe)
    }
    B.beam([x, 0.268, 0.018], [x, 0.904, -0.264], 0.074, iron)
    B.box(x, 0.39, 0.017, 0.096, 0.083, 0.533, shoe)
    B.beam([x, 0.601, 0.14], [x, 0.627, -0.182], 0.054, iron)
    B.beam([x, 0.624, 0.14], [x, 0.414, 0.167], 0.047, iron)
    B.box(x, 0.654, -0.037, 0.103, 0.052, 0.417, cut, 1)
  }
  for (let j = -2; j <= 2; j++)
    B.box(0, 0.451, 0.026 + 0.096 * j, 2.186, 0.057, 0.083, j % 2 ? cedar : cut, 1)
  for (let j = 0; j < 3; j++) {
    B.box(0, 0.58 + j * 0.123, -0.187 - j * 0.025, 2.206, 0.109, 0.052, j === 1 ? cedar : cut, 1)
    for (const s of [-1, 1])
      B.box(s * 0.81, 0.58 + j * 0.123, -0.158 - j * 0.025, 0.022, 0.021, 0.021, lead)
  }
  B.box(0, 0.813, -0.102, 0.329, 0.073, 0.018, brass)
  B.box(0, 0.813, -0.09, 0.237, 0.017, 0.009, bark)
  B.block(0, 0.47, -0.017, 2.132, 0.925, 0.488)
}

function landing(B) {
  const q = overlook
  B.origin(q.x, q.y, q.z, q.angle)
  function stretch(start, end, width, count) {
    const step = (end - start) / count
    for (let n = 0; n < count; n++) {
      const z = start + step * (n + 0.5)
      const col = [0xb08a69, 0xaa7f58, 0x986c45, 0xb28966, 0xa17854, 0xad865f, 0xa47451][n % 7]
      B.box(0, -0.053, z, width * 2, 0.106, step - 0.012, col, 1)
      for (const side of [-1, 1]) {
        B.box(side * (width - 0.327), 0.001, z, 0.027, 0.006, 0.026, lead)
      }
    }
    for (const x of [-0.83, 0, 0.83])
      B.box(width * x, -0.219, (start + end) * 0.5, 0.245, 0.252, end - start, bark, 1)
  }
  stretch(0, q.run, q.width, 112)
  stretch(q.run, q.end, q.half, 30)
  function balustrade(z, count, span, width, overWater) {
    for (const s of [1, -1]) {
      const x = s * (width - 0.092)
      for (let j = 0; j <= count; j++) {
        const a = z + j * span
        const full = overWater || j % 2 === 0
        const bottom = full ? -3.04 : -0.211
        B.box(x, (bottom + 1.018) * 0.5, a, 0.127, 1.018 - bottom, 0.127, post, 1)
        B.box(x, 0.97, a, 0.143, 0.106, 0.143, shoe)
        B.box(x, 1.042, a, 0.154, 0.046, 0.154, cut, 1)
        B.box(x, 0.257, a, 0.142, 0.088, 0.142, iron)
        if (j % 3 === 0) {
          B.box(x, 1.118, a, 0.079, 0.142, 0.081, 0xffdb98, 7)
          B.box(x, 1.19, a, 0.122, 0.036, 0.124, iron)
        }
        if (full) B.box(x, -0.247, a, 0.272, 0.368, 0.251, bark, 1)
        if (j === 0) continue
        const b = a - span * 0.5
        B.box(x, 0.961, b, 0.113, 0.114, span, cut, 1)
        B.box(x, 0.103, b, 0.084, 0.152, span, bark, 1)
        for (const h of [0.382, 0.637]) B.box(x, h, b, 0.024, 0.024, span, lead)
      }
      B.block(x, 0.635, z + span * count * 0.5, 0.153, 1.174, span * count + 0.127)
    }
  }
  balustrade(0.244, 16, (q.run - 0.244) / 16, q.width, false)
  balustrade(q.run + 0.082, 4, (q.end - q.run - 0.164) / 4, q.half, true)
  function across(x1, x2, z) {
    B.box((x1 + x2) * 0.5, 0.975, z, x2 - x1, 0.105, 0.118, cut, 1)
    B.box((x1 + x2) * 0.5, 0.086, z, x2 - x1, 0.104, 0.093, bark, 1)
    for (const h of [0.356, 0.651]) B.box((x1 + x2) * 0.5, h, z, x2 - x1, 0.023, 0.021, lead)
    B.block((x1 + x2) * 0.5, 0.574, z, x2 - x1, 1.027, 0.159)
  }
  across(-q.half, q.half, q.end - 0.082)
  for (let n = -1; n < 2; n++) {
    B.box(n * 2.064, -1.039, q.end - 0.082, 0.142, 4.089, 0.142, post, 1)
    B.box(n * 2.064, 0.948, q.end - 0.082, 0.157, 0.073, 0.17, iron)
  }
  across(-q.half, -q.width, q.run + 0.082)
  across(q.width, q.half, q.run + 0.082)
  for (const x of [-3.786, 3.786])
    for (const z of [27.63, 31.73]) {
      pillar(B, x, z, 2.949, 0.208)
      B.beam([x, 2.092, z], [x * 0.838, 2.871, z], 0.134, cedar, 1)
      B.beam([x, 2.092, z], [x, 2.871, z + (z < 29 ? 0.681 : -0.681)], 0.134, cedar, 1)
      B.box(x, 2.095, z, 0.226, 0.185, 0.226, shoe)
    }
  for (const s of [-1, 1]) {
    B.box(3.786 * s, 2.77, 29.68, 0.173, 0.165, 5.117, bark, 1)
    B.box(3.714 * s, 2.62, 29.68, 0.213, 0.085, 2.037, iron)
    B.box(3.714 * s, 2.551, 29.68, 0.164, 0.074, 1.826, 0xffd390, 7)
  }
  canopy(B, 8.858, 26.738, 32.613, 3.084, 1.473, [27.63, 29.68, 31.73])
  const [x, y, z] = B.point(0, 0, 29.68)
  B.origin(x, y, z, q.angle)
  B.shelter(8.669, 3.201, 5.831)
}
export function furniture() {
  const groups = []
  function add(fn) {
    const B = new Batch(),
      P = new Batch()
    fn(B, P)
    for (const [b, tag] of [
      [B, 'timber'],
      [P, 'trailInk'],
    ])
      if (b.i.length) groups.push([b.build(), null, tag])
  }
  add(booth)
  add(pointers)
  add(blazes)
  add(landing)
  for (const b of benches) add((B) => seat(B, b))
  return groups
}
