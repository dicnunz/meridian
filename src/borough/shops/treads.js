import { placement } from '../placements.js'
import { M } from '../../bell/iron.js'
import { turned } from '../../craft.js'
import { position } from './approach.js'
import { L } from './coating.js'
const ivory = 0xfff7df,
  white = 0xffffff,
  steel = 0xb4aa98,
  iron = 0x2e3a3c,
  brass = 0xc68b42,
  gold = 0xebbd64

// A step is normalised in plan. Only the foundation stone scales in
// depth. The moulding and anti-slip inserts have constant thickness.
export function slab(B, k) {
  B.box(0, -0.5, 0, 0.991, 1, 1, white, L.foundation)
  if (!k) return
  B.box(0, -0.024, 0.021, 1, 0.054, 1.029, ivory, L.tread)
  B.box(0, -0.018, 0.54, 0.998, 0.035, 0.023, white, L.tread)
  if (k === 2) {
    B.box(0, -0.059, 0.509, 0.999, 0.016, 0.046, steel, L.tread)
    B.box(0, -0.045, 0.545, 0.989, 0.009, 0.027, white, L.tread)
    for (let t of [0.258, 0.32, 0.382]) {
      B.box(0, 0.005, t, 0.923, 0.0038, 0.014, 0x554937, M.iron)
    }
    B.box(0, 0.004, 0.215, 0.922, 0.0029, 0.019, brass, M.brass)
    for (let s of [-1, 1]) {
      B.box(0.461 * s, 0.005, 0.303, 0.006, 0.004, 0.209, brass, M.brass)
    }
  }
}
export function baluster(B, k) {
  if (!k) {
    B.box(0, 0.441, 0, 0.044, 0.89, 0.044, iron, M.iron)
    return
  }
  B.box(0, 0.037, 0, 0.114, 0.066, 0.127, iron, M.iron)
  B.box(0, 0.419, 0, 0.043, 0.841, 0.043, iron, M.iron)
  B.tube(0, 0.767, 0, 0.038, 0.094, brass, M.brass, k === 2 ? 12 : 7, 0.021)
  if (k === 2) {
    turned(
      B,
      0,
      0.044,
      0,
      [
        [0.06, 0],
        [0.063, 0.021],
        [0.042, 0.041],
        [0.046, 0.081],
        [0.034, 0.097],
        [0.028, 0.113],
      ],
      iron,
      M.iron,
      12,
    )
    for (let y of [0.127, 0.261, 0.587, 0.753]) {
      B.box(0, y, 0, 0.059, 0.039, 0.059, iron, M.iron)
      B.box(0, y + 0.018, 0, 0.06, 0.007, 0.06, gold, M.brass)
    }
    for (let s of [-1, 1]) B.tube(s * 0.039, 0.059, 0.037 * s, 0.011, 0.013, brass, M.brass, 6)
    B.box(0, 0.017, 0, 0.124, 0.025, 0.133, brass, M.brass)
  }
}
export function rail(B, k) {
  B.box(0, 0.895, 0.5, 0.063, 0.052, 1.036, iron, M.iron)
  if (!k) return
  B.box(0, 0.896, 0.5, 0.052, 0.072, 1.021, iron, M.iron)
  B.box(0, 0.94, 0.5, 0.068, 0.026, 1.048, brass, M.brass)
  B.box(0, 0.332, 0.5, 0.034, 0.031, 1.003, iron, M.iron)
  if (k === 2) {
    B.box(0, 0.93, 0.5, 0.074, 0.006, 1.047, gold, M.brass)
    B.box(0, 0.968, 0.5, 0.062, 0.033, 1.039, 0x995d35, M.wood)
    B.box(0, 0.988, 0.5, 0.043, 0.009, 1.039, 0xa26946, M.wood)
    for (let x of [-1, 1]) B.box(x * 0.019, 0.344, 0.5, 0.007, 0.009, 1.019, brass, M.brass)
  }
}
// Set the run along +z. The metal bars are sheared to follow the
// slope, keeping a post plumb on every second tread.
export function assembleSteps(records, solid) {
  const rows = { slab: [], baluster: [], rail: [] }
  for (let e of records) {
    const a = e.stair
    for (let p of a.pads) {
      rows.slab.push(
        placement(p.p[0], p.y, p.p[1], p.yaw, -31, e.id, 0, e.stone, e.mood, p.w, p.depth, p.len),
      )
    }
    if (!a.rail) continue
    const offset = 0.082
    function segment(start, end, angle, y, fall = 0) {
      const run = Math.hypot(end[0] - start[0], end[1] - start[1])
      if (run < 0.039) return
      const mid = [(start[0] + end[0]) * 0.5, (start[1] + end[1]) * 0.5]
      rows.rail.push(
        placement(start[0], y, start[1], angle, -100 - fall, e.id, 0, e.paint, e.mood, 1, 1, run),
      )
      solid?.block(mid, y - fall - 0.162, 0.072, fall + 1.191, run, angle)
    }
    function pin(p, y) {
      rows.baluster.push(placement(p[0], y, p[1], e.yaw, 0, e.id, 0, e.paint, e.mood))
    }
    const entrance = (u, t) => position(e, u, t)
    for (let s of [-1, 1]) {
      if (a.turn === s) continue
      const u = s * (a.aw * 0.5 - offset)
      let root = entrance(u, 0.18),
        nose = entrance(u, a.depth - offset)
      segment(root, nose, e.yaw, e.y)
      pin(root, e.y)
      pin(nose, e.y)
    }
    if (a.turn) {
      let s = a.turn
      let p = entrance(-s * (a.aw * 0.5 - offset), a.depth - offset)
      let q = entrance(s * (a.aw * 0.5 - offset), a.depth - offset)
      segment(p, q, a.angle, e.y)
      pin(q, e.y)
    }
    for (let s of [-1, 1]) {
      const u = s * (a.width * 0.5 - offset)
      const start = a.at(u, -offset),
        end = a.at(u, a.length - offset)
      segment(start, end, a.angle, e.y, (a.count - 1) * a.rise)
      if (a.turn && s === a.turn) pin(start, e.y)
      for (let j = 1; j < a.count; j++) {
        if (!a.turn && j < a.count - 1 && j % 2 === 1) continue
        pin(a.at(u, j * a.tread - offset), e.y - j * a.rise)
      }
    }
  }
  return rows
}
