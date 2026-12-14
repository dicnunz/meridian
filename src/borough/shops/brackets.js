import { M, jewel, disc, spline } from '../../bell/iron.js'
import { turned } from '../../craft.js'
import { L } from './coating.js'
import { placement } from '../placements.js'
import { position } from './approach.js'
import { hash } from '../../land.js'
const brass = 0x996431,
  gold = 0xd9ae69,
  grey = 0x656461,
  dark = 0x262625,
  black = 0x161719,
  light = 0xffeabc,
  milk = 0xffefd9
const { PI, sin, cos, min, max } = Math
const both = [-1, 1]
function plate(B, k, h) {
  B.box(0, 0.017, 0.036, 0.133, h, 0.089, dark, M.iron)
  if (!k) return
  B.box(0, 0.018, 0.087, 0.106, h - 0.038, 0.023, brass, M.brass)
  if (k === 2)
    for (let s of both) {
      B.box(0, 0.017 + s * (h * 0.5 - 0.021), 0.029, 0.167, 0.052, 0.064, dark, M.iron)
      jewel(B, 0, 0.017 + s * (h * 0.5 - 0.039), 0.106, 0.014, 0.014, gold, M.brass, 8, 4)
      B.box(0.064 * s, 0.016, 0.088, 0.014, h - 0.011, 0.011, gold, M.brass)
    }
}
export function porchLamp(B, k) {
  const z = 0.338,
    n = k === 2 ? 16 : k ? 11 : 6
  plate(B, k, 0.384)
  if (k) {
    spline(
      B,
      [0, -0.08, 0.071],
      [0, -0.07, 0.192],
      [0, -0.31, 0.336],
      [0, -0.141, z],
      0.021,
      dark,
      M.iron,
      k === 2 ? 12 : 6,
      6,
    )
    B.tube(0, -0.211, z, 0.033, 0.069, brass, M.brass, 9)
  } else B.beam([0, -0.076, 0.077], [0, -0.187, z], 0.036, dark, M.iron)
  B.tube(0, -0.176, z, 0.081, 0.021, gold, M.brass, n)
  B.tube(0, -0.154, z, 0.092, 0.031, dark, M.iron, n, 0.118)
  B.tube(0, -0.126, z, 0.111, 0.268, light, L.amber, n, 0.143)
  B.tube(0, 0.136, z, 0.168, 0.032, dark, M.iron, n)
  if (!k) {
    B.tube(0, 0.168, z, 0.163, 0.094, dark, M.iron, n, 0.014)
    return
  }
  B.tube(0, 0.153, z, 0.166, 0.014, gold, M.brass, n)
  turned(
    B,
    0,
    0.162,
    z,
    [
      [0.161, 0],
      [0.097, 0.028],
      [0.066, 0.059],
      [0.044, 0.081],
      [0.026, 0.089],
      [0.009, 0.092],
    ],
    dark,
    M.iron,
    n,
  )
  jewel(B, 0, 0.269, z, 0.022, 0.036, brass, M.brass, 10, 4)
  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) * PI) / 3
    B.beam(
      [0.112 * cos(a), -0.131, z + 0.112 * sin(a)],
      [0.143 * cos(a), 0.138, z + 0.143 * sin(a)],
      0.014,
      dark,
      M.iron,
    )
  }
  if (k === 2) {
    for (let y of [0.113, -0.117]) B.tube(0, y, z, 0.131 + 0.117 * y, 0.009, brass, M.brass, 17)
    B.tube(0, -0.178, z, 0.085, 0.017, dark, M.iron, 13)
    B.tube(0, -0.239, z, 0.018, 0.044, gold, M.brass, 8)
    jewel(B, 0, -0.237, z, 0.028, 0.049, dark, M.iron, 10, 5)
  }
}
export function pillarLamp(B, k) {
  plate(B, k, 0.594)
  const n = k === 2 ? 16 : k ? 10 : 6
  B.tube(0, -0.246, 0.171, 0.092, 0.513, milk, L.amber, n)
  B.box(0, 0.003, 0.124, 0.043, 0.46, 0.076, dark, M.iron)
  for (let s of both) {
    B.tube(0, 0.01 + s * 0.268 - 0.032, 0.171, 0.101, 0.067, brass, M.brass, n)
    if (!k) continue
    B.box(0, 0.01 + s * 0.258, 0.131, 0.074, 0.074, 0.131, dark, M.iron)
    B.tube(0, 0.01 + s * 0.243 - 0.016, 0.171, 0.111, 0.021, dark, M.iron, n)
    B.tube(0, 0.01 + s * 0.302 - 0.016, 0.171, 0.072, 0.037, dark, M.iron, n)
    B.box(0.073 * s, 0.012, 0.233, 0.01, 0.484, 0.014, brass, M.brass)
    if (k === 2) {
      for (let j = 0; j < 3; j++) {
        B.tube(0, 0.006 + s * (0.159 + 0.021 * j), 0.171, 0.101, 0.009, gold, M.brass, n)
      }
      B.tube(0, 0.008 + s * 0.311 - 0.006, 0.171, 0.078, 0.013, gold, M.brass, n)
    }
  }
}
export function addLights(ground, field) {
  const rows = { pillarLamp: [], porchLamp: [] }
  for (let e of ground.doors.records) {
    if (e.type === 'freight') continue
    const v = ground.boxes.get(e.id),
      q = e.wall
    const qty = hash(e.id, 57129)
    const period = e.type === 'single' || q.door === 33 || q.door === 37 || q.door === 47 || q.door === 39
    if (qty > (v ? 0.703 : e.type === 'single' ? 0.941 : 0.777)) continue
    const width = q.shopWidth * 0.5 - e.width * 0.553
    if (width < 0.307) continue
    const pair = qty < 0.261 && width > 0.414
    const preferred = q.entrance > 0 ? 1 : -1
    for (let s of pair ? both : [preferred]) {
      let u = s * (q.shopWidth * 0.5 - min(width * 0.486, 0.359))
      const [x, z] = position(e, u, 0)
      const scale = min(1.076, 0.83 + 0.211 * hash(e.id, 147))
      const high = Math.max(2.226, Math.min(2.476, e.height - 0.102))
      const y = e.y + high
      const form = period ? 'porchLamp' : 'pillarLamp'
      if (v?.blade && Math.abs(e.u + u - v.blade.u) < 0.379 && v.blade.height - 0.728 < high + 0.311)
        continue
      rows[form].push(placement(x, y, z, e.yaw, 0, e.id, 0, e.paint, e.mood, scale, scale, scale))
      if (field) {
        const p = position(e, u, 0.359)
        field.shop(...p, 1.907, v ? 0.314 : 0.518)
      }
    }
  }
  return rows
}
