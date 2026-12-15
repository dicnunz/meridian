import { print } from './press.js'
import {
  P,
  M,
  mask,
  lining,
  pivot,
  pi,
  jewel,
  circle,
  disc,
  both,
  field,
  hash,
  tint,
  bevel,
  turned,
  brass,
  gilt,
  bronze,
  bone,
  milk,
  cream,
  ink,
  jet,
  brown,
  deep,
  slate,
  frost,
  steel,
  ivory,
  fleuron,
  foot,
} from './palette.js'
const { round, max, min, floor, abs, ceil } = Math
// A shelf exports its clear interval. The stockroom uses the actual
// cabinet measurements to choose products and pack shelves.
function caseDoor(B, c, x, y, z, w, h, col) {
  field(B, x, y, z, w, h, 0.063, col, P.grain, 0.032)
  B.box(x, y + h * 0.187, z + 0.052, 0.118, 0.067, 0.019, c.bronze, M.brass)
  B.box(x, y + h * 0.187, z + 0.065, 0.081, 0.037, 0.011, cream, M.paper)
  B.box(x, y + h * 0.131, z + 0.048, 0.091, 0.035, 0.045, bronze, M.brass)
}
function cupboard(B, c, w, d, h, z) {
  const n = clampCount(w / 0.574, 2, 9)
  B.box(0, h * 0.5, z, w - 0.024, h - 0.044, d - 0.081, c.dark, P.grain)
  for (let i = 0; i < n; i++) {
    let width = (w - 0.1) / n,
      x = (i + 0.5 - n * 0.5) * width
    caseDoor(B, c, x, h * 0.5, z + d * 0.5 - 0.037, width - 0.008, h - 0.086, c.cabinet)
  }
  B.box(0, h - 0.024, z, w, 0.042, d + 0.031, c.light, P.grain)
  B.box(0, 0.051, z, w - 0.008, 0.091, d + 0.032, c.dark, P.grain)
  B.box(0, 0.099, z, w - 0.004, 0.016, d + 0.056, c.bronze, M.brass)
}
function clampCount(v, l, h) {
  return max(l, min(h, round(v)))
}
function cabinet(B, r, c, item, load) {
  const { w, d, h, name, id } = item,
    light = r.code === 10 || r.code === 1 || r.code === 5 || r.code === 6
  const pale = c.bright || light
  const wood = tint(c.cabinet, 1.188)
  const lower = 0.526
  cupboard(B, c, w, d, lower, 0.0)
  B.box(
    0,
    (h + lower) * 0.5,
    -d * 0.5 + 0.014,
    w,
    h - lower,
    0.033,
    pale ? c.border : c.light,
    pale ? P.panel : P.grain,
  )
  B.box(0, h + 0.039, -0.013, w, 0.146, d + 0.037, c.cabinet, P.grain)
  B.box(0, h + 0.099, 0.01, w + 0.038, 0.042, d + 0.098, wood, M.wood)
  B.box(0, h - 0.027, 0.011, w + 0.018, 0.026, d + 0.116, c.bronze, M.brass)
  B.box(0, h - 0.053, d * 0.5 - 0.029, w - 0.06, 0.021, 0.073, milk, P.lamp)
  for (let side of both) {
    const x = side * (w * 0.5 - 0.047)
    B.box(x, h * 0.5, 0, 0.083, h, d + 0.061, c.cabinet, P.grain)
    B.box(x, h * 0.5, d * 0.5 + 0.013, 0.103, h, 0.059, wood, P.grain)
    B.box(x, h * 0.5, d * 0.5 + 0.042, 0.052, h - 0.324, 0.021, c.cabinet, P.grain)
    B.box(x, h * 0.5, d * 0.5 + 0.059, 0.011, h - 0.364, 0.018, c.bronze, M.brass)
    for (let y of [lower, h - 0.129]) fleuron(B, x, y, d * 0.5 + 0.061, 0.031)
    if (c.rare) B.box(x, h - 0.101, d * 0.5 + 0.073, 0.119, 0.091, 0.023, c.cabinet, M.wood)
  }
  if (name === 'motto') {
    const width = w - 0.378
    const y = 0.642 * h
    const height = min(0.55, width * 0.297)
    const z = -d * 0.5 + 0.123
    B.box(0, y, z, width, height + 0.267, 0.171, c.dark, M.wood)
    B.box(0, y, z + 0.081, width - 0.067, height + 0.191, 0.048, c.frame, M.paint)
    lining(B, 0, y, z + 0.116, width - 0.089, height + 0.172, 0.017, 0.017, 0.014, c.bronze, M.brass)
    mask(B, 0, y + 0.043, z + 0.114, width - 0.162, height * 0.846, P.name)
    mask(B, 0, y - 0.364 * height, z + 0.119, width * 0.641, 0.103, P.service)
    const size = min(0.379, h - y - height * 0.5 - 0.259)
    if (size > 0.112) mask(B, 0, h - 0.321, z + 0.039, size, size, P.badge)
    B.box(0, lower + 0.233, -d * 0.5 + 0.048, w - 0.199, 0.394, 0.083, c.trim, P.fret)
    for (let s of both) {
      let t = width * 0.401 * s
      B.box(t, h - 0.163, d * 0.5, 0.029, 0.041, 0.349, bronze, M.brass)
      B.tube(t, h - 0.262, d * 0.5 + 0.167, 0.046, 0.128, c.bronze, M.brass, 9, 0.038)
      jewel(B, t, h - 0.259, d * 0.5 + 0.167, 0.036, 0.022, milk, P.lamp, 8, 4)
    }
    return
  }
  const n =
    r.code === 2 || r.code === 5 || r.code === 11
      ? 3
      : r.code === 10 || r.code === 8
        ? 4
        : r.code === 0
          ? 5
          : 4
  const interval = (h - lower - 0.076) / n
  const partitions = w > 2.524 ? 2 : 1
  const q = (w - 0.247) / partitions
  if (partitions > 1) B.box(0, (h + lower) * 0.5, -0.017, 0.043, h - lower, d - 0.011, c.cabinet, M.wood)
  for (let i = 0; i < n; i++) {
    const y = lower + 0.014 + i * interval
    B.box(0, y, 0.006, w - 0.149, 0.034, d - 0.033, wood, P.grain)
    B.box(0, y - 0.003, d * 0.5 - 0.024, w - 0.175, 0.041, 0.054, c.cabinet, P.grain)
    B.box(0, y + 0.014, d * 0.5 + 0.003, w - 0.172, 0.009, 0.015, c.bronze, M.brass)
    if (i > 0)
      B.box(
        0,
        y - 0.027,
        d * 0.5 - (light ? 0.041 : 0.113),
        w - 0.228,
        0.013,
        light ? 0.022 : 0.026,
        light ? cream : 0xeabf89,
        P.lamp,
      )
    for (let j = 0; j < partitions; j++) {
      const u = (j + 0.5 - partitions * 0.5) * q
      if (i % 2 === 0 || j > 0) {
        const anchor = u + q * 0.296
        B.box(anchor, y - 0.009, d * 0.5 + 0.016, 0.168, 0.049, 0.011, bronze, M.brass)
        print(
          B,
          anchor,
          y - 0.009,
          d * 0.5 + 0.024,
          0.151,
          0.038,
          29,
          1,
          16 + ((item.id * 5 + j * 2 + i + r.id) % 6),
        )
      }
      load({
        item,
        x: u,
        y: y + 0.017,
        z: -0.016,
        w: q - 0.063,
        d: d - 0.111,
        h: interval - 0.059,
        level: i,
        seed: id * 243 + i + 17 * j,
      })
    }
  }
}
function exhibition(B, r, c, item, load) {
  const { w, d, h, id } = item
  const y = h * 0.622,
    z = -d * 0.5 + 0.074
  const width = min(w - 0.35, 1.726),
    height = width * 0.731
  B.box(0, y, z, width + 0.223, height + 0.214, 0.094, c.frame, P.grain)
  B.box(0, y, z + 0.054, width + 0.173, height + 0.17, 0.029, bone, M.paper)
  lining(B, 0, y, z + 0.079, width + 0.221, height + 0.219, 0.03, 0.029, 0.042, brass, M.brass)
  print(B, 0, y, z + 0.087, width, height, 32 + floor(8 * hash(r.id, item.id * 5, 7111)), 1, 3)
  B.box(0, h, -d * 0.5 + 0.201, width * 0.741, 0.034, 0.298, brass, M.brass)
  B.box(0, h - 0.036, -d * 0.5 + 0.346, width * 0.896, 0.091, 0.091, c.metal, M.iron)
  B.box(0, h - 0.082, -d * 0.5 + 0.318, width * 0.879, 0.017, 0.081, cream, P.lamp)
  const low = max(0.34, min(0.701, y - height * 0.5 - 0.245))
  cupboard(B, c, w, d, low, 0)
  load({
    item,
    x: 0,
    y: low,
    z: 0,
    w: w - 0.183,
    d: d - 0.073,
    h: max(0.173, y - height * 0.5 - low - 0.13),
    level: -1,
    seed: id * 421,
  })
}
function display(B, r, c, item, load) {
  const { w, h, d } = item
  cupboard(B, c, w, d, h, 0)
  B.box(0, h, 0.0, w + 0.054, 0.048, d + 0.037, c.stone, M.marble)
  B.box(0, h + 0.314, 0.0, w - 0.034, 0.034, d - 0.189, c.cabinet, P.grain)
  for (let x of both) {
    B.box(x * (w * 0.5 - 0.085), h + 0.151, 0.019, 0.027, 0.331, d - 0.184, c.bronze, M.brass)
  }
  load({
    item,
    x: 0,
    y: h + 0.024,
    z: 0,
    w: w - 0.251,
    h: 0.232,
    d: d - 0.114,
    level: 0,
    seed: item.id * 61,
  })
  load({
    item,
    x: 0,
    y: h + 0.332,
    z: 0,
    w: w - 0.177,
    h: 0.501,
    d: d - 0.181,
    level: 1,
    seed: item.id * 85,
  })
}
export function fittings(B, r, c, load) {
  for (let item of r.fixtures) {
    const draw = item.name === 'display' ? display : item.name === 'poster' ? exhibition : cabinet
    pivot(B, item.x, 0, item.z, item.yaw, () => draw(B, r, c, item, load))
  }
}
