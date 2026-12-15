import { print, page } from './press.js'
import {
  P,
  M,
  both,
  pi,
  hash,
  tint,
  disc,
  circle,
  jewel,
  pivot,
  lining,
  mask,
  turned,
  bevel,
  field,
  fleuron,
  ink,
  jet,
  bronze,
  gilt,
  brass,
  deep,
  cream,
  ivory,
  frost,
  bone,
  slate,
  milk,
  steel,
  brown,
} from './palette.js'
const { min, max, round, ceil } = Math

// The lever register and customer's display face opposite directions.
function register(B, x, y, z, c) {
  pivot(B, x, y, z, 0, () => {
    bevel(B, 0, 0.072, 0, 0.504, 0.132, 0.418, 0.018, c.metal, M.iron, { coarse: true })
    B.box(0, 0.137, 0, 0.519, 0.019, 0.426, bronze, M.brass)
    B.box(0, 0.153, 0.023, 0.461, 0.016, 0.389, steel, M.steel)
    B.box(0, 0.084, -0.213, 0.452, 0.092, 0.014, brass, M.brass)
    B.box(0, 0.079, -0.237, 0.129, 0.021, 0.048, slate, M.iron)
    B.box(0, 0.218, 0.109, 0.429, 0.11, 0.179, c.metal, M.iron)
    B.box(0, 0.286, 0.115, 0.373, 0.048, 0.154, ink, M.iron)
    B.box(0, 0.343, 0.128, 0.407, 0.074, 0.136, c.bronze, M.brass)
    B.box(0, 0.369, 0.121, 0.378, 0.086, 0.117, c.frame, M.paint)
    B.box(0, 0.418, 0.126, 0.392, 0.029, 0.134, c.bronze, M.brass)
    B.box(0, 0.506, 0.121, 0.367, 0.19, 0.117, c.metal, M.iron)
    B.box(0, 0.614, 0.121, 0.409, 0.036, 0.158, c.bronze, M.brass)
    B.box(0, 0.641, 0.121, 0.362, 0.027, 0.131, c.metal, M.iron)
    B.box(0, 0.657, 0.122, 0.301, 0.018, 0.121, c.bronze, M.brass)
    for (let s of both) {
      const q = s * 0.206
      B.box(q, 0.419, 0.119, 0.029, 0.358, 0.131, c.bronze, M.brass)
      B.box(q, 0.512, 0.181, 0.014, 0.179, 0.027, gilt, M.brass)
      jewel(B, q, 0.618, 0.118, 0.017, 0.034, gilt, M.brass, 8, 4)
    }
    lining(B, 0, 0.507, 0.183, 0.362, 0.14, 0.014, 0.012, 0.024, brass, M.brass)
    print(B, 0, 0.505, 0.189, 0.322, 0.109, 28, 1, 6)
    mask(B, 0, 0.243, 0.201, 0.256, 0.068, P.service)
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 4; j++) {
        const z = -0.158 + j * 0.046
        const u = (i - 2.5) * 0.059,
          h = 0.179 + j * 0.013
        B.tube(u, 0.13, z, 0.009, h - 0.139, brass, M.brass, 7)
        B.tube(u, h - 0.017, z, 0.022, 0.016, ink, M.iron, 9)
        B.tube(u, h - 0.008, z, 0.019, 0.011, i === 0 ? c.thread : ivory, M.ceramic, 9)
      }
    B.beam([0.151, 0.346, 0.122], [0.266, 0.346, 0.122], 0.021, c.bronze, M.brass)
    B.beam([0.266, 0.346, 0.122], [0.294, 0.447, -0.036], 0.021, gilt, M.brass)
    B.beam([0.27, 0.447, -0.036], [0.36, 0.447, -0.036], 0.037, ink, M.iron)
    B.box(-0.14, 0.278, -0.011, 0.121, 0.151, 0.019, bone, M.paper)
    for (let i = 0; i < 8; i++) B.box(-0.14, 0.239 + i * 0.014, -0.022, 0.086, 0.003, 0.003, slate, M.flat)
  })
}
function callBell(B, x, y, z, c) {
  turned(
    B,
    x,
    y,
    z,
    [
      [0.102, 0],
      [0.108, 0.016],
      [0.1, 0.031],
      [0.084, 0.046],
      [0.068, 0.051],
    ],
    ink,
    M.iron,
    16,
  )
  B.tube(x, y + 0.019, z, 0.107, 0.009, brass, M.brass, 16)
  turned(
    B,
    x,
    y + 0.046,
    z,
    [
      [0.098, 0.0],
      [0.101, 0.009],
      [0.091, 0.021],
      [0.086, 0.052],
      [0.065, 0.081],
      [0.04, 0.097],
      [0.009, 0.103],
    ],
    gilt,
    M.brass,
    19,
  )
  B.tube(x, y + 0.143, z, 0.009, 0.036, bronze, M.brass, 9)
  jewel(B, x, y + 0.178, z, 0.019, 0.013, gilt, M.brass, 12, 4)
}
function writing(B, x, y, z, c) {
  pivot(B, x, y, z, 0.104, () => {
    B.box(0, 0.012, 0, 0.481, 0.023, 0.311, c.thread, P.fabric)
    B.box(0, 0.038, 0, 0.458, 0.027, 0.303, ivory, M.paper)
    for (let s of both) {
      B.box(0.114 * s, 0.053, 0, 0.213, 0.009, 0.298, milk, M.paper)
      page(B, 0.114 * s, 0.0584, 0, 0.207, 0.286, s === 1 ? 31 : 60)
    }
    B.box(0, 0.041, 0, 0.013, 0.04, 0.317, c.trim, M.wood)
    B.beam([0.157, 0.066, -0.074], [0.08, 0.071, 0.067], 0.012, c.frame, M.iron)
    B.beam([0.161, 0.066, -0.085], [0.143, 0.069, -0.047], 0.015, gilt, M.brass)
  })
}
export function serviceDesk(B, r, c, load) {
  const a = r.service,
    sign = a.side
  const { w, d, h } = a,
    W = w * 0.5,
    D = d * 0.5
  pivot(B, a.x, 0, a.z, 0, () => {
    B.box(0, h * 0.49, 0, w - 0.082, h - 0.047, d - 0.088, c.cabinet, P.grain)
    B.box(0, 0.08, 0, w - 0.007, 0.159, d - 0.015, c.dark, P.grain)
    B.box(0, 0.153, 0, w + 0.013, 0.041, d + 0.014, brass, M.brass)
    const n = round(w / 0.621),
      space = (w - 0.171) / n
    for (let j = 0; j < n; j++) {
      const x = (0.5 + j - 0.5 * n) * space
      field(B, x, (h + 0.039) * 0.5, D - 0.042, space - 0.019, h - 0.359, 0.071, c.cabinet, P.grain, 0.033)
      if (c.rare || j % 2 === 0) fleuron(B, x, h * 0.541, D + 0.018, 0.045, c.bronze)
    }
    for (let i of both) {
      B.box(i * (W - 0.076), h * 0.5, D - 0.051, 0.091, h - 0.177, 0.113, c.dark, P.grain)
      B.box(i * (W - 0.076), h * 0.5, D + 0.013, 0.053, h - 0.257, 0.026, c.light, P.grain)
      B.box(i * (W - 0.076), h * 0.5, D + 0.029, 0.014, h - 0.327, 0.013, c.bronze, M.brass)
      for (let y of [0.176, h - 0.154])
        B.box(i * (W - 0.076), y, D - 0.042, 0.136, 0.047, 0.168, bronze, M.brass)
    }
    B.box(0, h - 0.161, 0, w, 0.116, d, c.trim, P.grain)
    B.box(0, h - 0.144, 0, w + 0.018, 0.023, d + 0.018, c.bronze, M.brass)
    B.box(0, h - 0.082, 0, w + 0.045, 0.049, d + 0.038, c.light, P.grain)
    bevel(B, 0, h - 0.034, 0, w + 0.12, 0.073, d + 0.103, 0.022, c.counter, c.bright ? M.marble : P.grain)
    const mark = min(1.349, w * 0.376)
    B.box(0, h * 0.544, D + 0.035, mark, 0.363, 0.059, c.frame, P.panel)
    lining(B, 0, h * 0.544, D + 0.073, mark - 0.013, 0.343, 0.018, 0.016, 0.036, gilt, M.brass)
    mask(B, 0, h * 0.544, D + 0.071, mark - 0.061, 0.286, P.trade)
    for (let s of both) {
      B.box(W * 0.684 * s, 0.201, D + 0.073, 0.051, 0.053, 0.193, c.bronze, M.brass)
      B.box(W * 0.684 * s, 0.201, D + 0.171, 0.061, 0.073, 0.042, gilt, M.brass)
    }
    B.beam([-W + 0.231, 0.195, D + 0.171], [W - 0.231, 0.195, D + 0.171], 0.034, c.bronze, M.brass)
    register(B, -sign * (W - 0.609), h + 0.006, 0.021, c)
    writing(B, 0.03, h + 0.008, -0.116, c)
    // The rear of the free wing belongs to the craftsperson. Leave
    // a forearm's width on both sides of the open order book.
    const rear = { name: 'counter', id: 0, side: sign }
    const upright = r.code === 9
    load({
      item: rear,
      x: sign * (W - 0.574),
      y: h + 0.005,
      z: -D + 0.244,
      w: min(0.821, 2 * (W - 0.946)),
      h: upright ? 0.627 : 0.548,
      d: 2 * D - 0.457,
      level: 0,
      seed: r.id * 641,
    })
    if (W > 1.568)
      load({
        item: rear,
        x: -sign * ((W - 0.729) * 0.5),
        y: h + 0.005,
        z: D - 0.183,
        w: min(0.46, W - 1.346),
        h: 0.259,
        d: 0.282,
        level: 1,
        seed: r.id * 749,
      })
    callBell(B, sign * (W - 0.369), h + 0.008, D - 0.153, c)
    pivot(B, sign * (W - 0.774), h + 0.008, D - 0.089, -0.118 * sign, () => {
      B.box(0, 0.016, 0, 0.437, 0.028, 0.142, c.bronze, M.brass)
      B.box(0, 0.098, 0, 0.418, 0.141, 0.043, c.frame, M.paint)
      lining(B, 0, 0.101, 0.023, 0.413, 0.132, 0.012, 0.011, 0.022, gilt, M.brass)
      mask(B, 0, 0.101, 0.028, 0.379, 0.101, P.desk)
    })
  })
}
function bookTable(B, c, item, load) {
  const { w, d, h, id } = item
  for (let s of both)
    for (let t of both) {
      let x = s * (w * 0.5 - 0.113),
        z = t * (d * 0.5 - 0.113)
      B.tube(x, 0.029, z, 0.043, h - 0.042, c.dark, M.wood, 8)
      B.tube(x, 0.041, z, 0.054, 0.069, c.bronze, M.brass, 8)
    }
  B.box(0, 0.216, 0, w - 0.068, 0.078, d - 0.066, c.cabinet, P.grain)
  B.box(0, h * 0.579, 0, w - 0.373, h - 0.562, d - 0.368, c.cabinet, P.fret)
  B.box(0, h - 0.124, 0, w - 0.176, 0.122, d - 0.169, c.dark, P.grain)
  B.box(0, h - 0.106, 0, w - 0.166, 0.024, d - 0.156, c.bronze, M.brass)
  bevel(B, 0, h - 0.048, 0, w, 0.096, d, 0.033, c.light, P.grain, { coarse: true })
  B.box(0, h + 0.009, 0, w - 0.147, 0.013, d - 0.138, c.thread, P.fabric)
  for (let s of both)
    pivot(B, 0, h * 0.509, s * (d * 0.5 - 0.179), s === 1 ? 0 : pi, () => {
      field(B, 0, 0, 0.014, w - 0.431, 0.272, 0.034, c.cabinet, P.grain)
      mask(B, 0, 0, 0.036, w * 0.457, 0.132, P.offer)
    })
  load({ item, x: 0, y: h + 0.017, z: 0, w: w - 0.182, d: d - 0.191, h: 0.589, level: -2, seed: id * 391 })
}
function coffeeTable(B, c, item, load) {
  const { w, d, h } = item
  const size = min(0.417, w * 0.25, d * 0.246)
  B.tube(0, 0, 0, 0.343, 0.043, c.metal, M.iron, 18, 0.269)
  B.tube(0, 0.032, 0, 0.094, h - 0.076, brass, M.brass, 12, 0.069)
  B.tube(0, h - 0.094, 0, size * 0.95, 0.076, c.bronze, M.brass, 24)
  B.tube(0, h - 0.052, 0, size, 0.052, c.counter, M.marble, 32)
  for (let s of both) {
    pivot(B, 0, 0, s * (d * 0.5 - 0.255), s > 0 ? 0 : pi, () => {
      for (let t of both)
        for (let u of both)
          B.beam([t * 0.18, 0.011, u * 0.18], [t * 0.127, 0.491, u * 0.128], 0.038, c.trim, M.wood)
      B.tube(0, 0.429, 0, 0.209, 0.049, c.trim, M.wood, 15)
      jewel(B, 0, 0.473, 0, 0.201, 0.044, c.thread, P.cloth, 14, 5)
      for (let t of both)
        B.beam([t * 0.159, 0.451, 0.155], [t * 0.139, 0.885, 0.209], 0.031, c.trim, M.wood)
      bevel(B, 0, 0.794, 0.194, 0.381, 0.177, 0.061, 0.028, c.trim, P.grain, { coarse: true })
    })
    const x = 0.149 * s
    B.tube(x, h, 0, 0.115, 0.014, milk, M.ceramic, 16)
    B.tube(x, h + 0.014, 0, 0.052, 0.094, bone, M.ceramic, 13, 0.069)
    B.tube(x, h + 0.102, 0, 0.064, 0.007, brown, M.drink, 13)
    circle(B, x + 0.068 * s, h + 0.073, 0, 0.03, 0.012, 0.011, bone, M.ceramic, 9)
  }
}
export function islands(B, r, c, load) {
  for (let item of r.islands) {
    pivot(B, item.x, 0, item.z, item.yaw, () =>
      (item.name === 'breakfast' ? coffeeTable : bookTable)(B, c, item, load),
    )
  }
}
