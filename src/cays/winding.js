// A rolled-steel double stringer, timber rail on brass shoes and
// an open, ventilated tread. The furthest model keeps a continuous
// rising ribbon. Close up every going is a distinct wedge.
import { beacon, tau } from './book.js'
import { pose } from './lots.js'
import {
  flights,
  flight,
  steps,
  twist,
  radius,
  tread,
  stairHeight,
  stair,
  polar,
  gallery,
  hole,
  edge,
} from './spiral.js'
import { iron, gilt, oiled, cedar } from './joiner.js'
import { ochre, green } from './keep.js'
const { PI, min } = Math
const brass = 0xc49748,
  azure = 0x244047,
  cable = 0x9b9c89
function treads(f, begin, end) {
  const n = f.detail ? 1 : f.mid ? 2 : 4
  function at(s, k, y) {
    return polar(s * twist, radius(s) + k, y)
  }
  for (let i = begin; i < end;) {
    const j = min(i + n, end)
    const h = tread(i),
      a = f.detail ? h : stairHeight(i),
      b = f.detail ? h : stairHeight(j)
    const raised = f.detail && i % flight < steps
    const go = (j - i) * twist * radius(i)
    const ax = at(i, -1.247, a),
      bx = at(i, 1.061, a)
    const cx = at(j, 1.061, b),
      dx = at(j, -1.247, b)
    f.quad(ax, bx, cx, dx, f.detail ? 0x566367 : 0x435457, 78, 2.31, go)
    if (f.detail) {
      f.quad(
        at(i, -1.247, a - 0.082),
        at(i, 1.061, a - 0.082),
        at(j, 1.061, b - 0.082),
        at(j, -1.247, b - 0.082),
        azure,
        7,
        2.31,
        go,
        0.679,
      )
      const dh = raised ? 0.21 : 0.091
      f.quad(at(i, -1.248, a - dh), at(i, 1.061, a - dh), bx, ax, green, 50, 2.31, dh)
      f.quad(
        at(i, -1.222, a + 0.009),
        at(i, 0.971, a + 0.009),
        at(i + 0.132, 0.971, a + 0.009),
        at(i + 0.132, -1.222, a + 0.009),
        raised ? ochre : brass,
        83,
        2.29,
        0.05,
      )
      f.quad(
        at(i - 0.013, -1.222, a - 0.041),
        at(i - 0.013, 0.971, a - 0.041),
        at(i - 0.013, 0.971, a + 0.009),
        at(i - 0.013, -1.222, a + 0.009),
        brass,
        83,
        2.29,
        0.05,
      )
      if (f.near && i % flight < steps) {
        for (let s of [-0.907, 0.844]) {
          const k = at(i + 0.62, s, a)
          f.tube(...k, 0.043, 0.014, brass, 1, 6)
        }
      }
    }
    const rail = f.detail ? 0.114 : 0.18
    for (let side of f.mid ? [1, -1] : [1]) {
      const k = side > 0 ? 1.055 : -1.227
      const h1 = stairHeight(i),
        h2 = stairHeight(j)
      f.quad(
        at(i, k, h1 - 0.259),
        at(j, k, h2 - 0.259),
        at(j, k, h2 + 0.221),
        at(i, k, h1 + 0.221),
        green,
        7,
        go,
        0.48,
      )
      if (f.mid) {
        for (let y of [-0.219, 0.189])
          f.beam(at(i, k, h1 + y), at(j, k, h2 + y), 0.069, side === 1 ? brass : iron, 1)
      }
      const r = side > 0 ? 0.974 : -1.096
      const endA = at(i, r, h1 + 1.165),
        endB = at(j, r, h2 + 1.165)
      f.beam(endA, endB, rail, f.mid ? oiled : iron, 54)
      if (f.mid) {
        f.beam(at(i, r, h1 + 0.607), at(j, r, h2 + 0.607), 0.048, green, 1)
        if (f.near) for (let y of [0.375, 0.84]) f.beam(at(i, r, h1 + y), at(j, r, h2 + y), 0.024, cable, 1)
      }
      if (f.detail || !((i - begin) % 4)) f.beam(at(i, r, h1), endA, f.detail ? 0.057 : 0.086, green, 1)
      if (f.detail && !(i % 4)) {
        const [x, y, z] = endA
        f.tube(x, h1 + 0.177, z, 0.073, 0.131, brass, 1, 8)
        f.tube(x, y - 0.137, z, 0.084, 0.135, brass, 1, 8)
        if (f.near) f.tube(x, y + 0.019, z, 0.069, 0.048, ochre, 1, 8)
      }
    }
    if (f.mid && i % 4 === 0) {
      const h = stairHeight(i)
      f.beam(at(i, 1.071, h - 0.144), at(i, -1.503, h - 0.144), 0.157, green, 7)
      f.beam(at(i, -1.496, h - 1.108), at(i, 0.937, h - 0.196), 0.119, green, 7)
      if (f.detail) {
        f.beam(at(i, -1.192, h - 0.148), at(i, -0.614, h - 0.767), 0.071, brass, 1)
        f.beam(at(i, -0.626, h - 0.767), at(i, -0.041, h - 0.148), 0.071, blue, 1)
        f.beam(at(i, -0.041, h - 0.148), at(i, 0.267, h - 0.449), 0.052, brass, 1)
      }
    }
    i = j
  }
}
const blue = 0x1c464f
function lantern(f) {
  f.tube(0, -0.086, 0, 0.081, 0.483, green, 7, 10)
  f.turned(
    0,
    0.316,
    0,
    [
      [0, 0.084],
      [0.115, 0.197, green, 7],
      [0.16, 0.219, brass, 1],
      [0.224, 0.207, green, 7],
      [0.71, 0.252, 0xffcd7d, 3],
      [0.759, 0.291, gilt, 1],
      [0.807, 0.287, green, 7],
      [0.93, 0.084, green, 7],
      [1.057, 0.031, gilt, 1],
    ],
    f.detail ? 16 : 8,
  )
  if (f.mid) {
    for (let j = 0; j < 8; j++) {
      const a = (j * tau) / 8
      f.beam(polar(a, 0.21, 0.524), polar(a, 0.253, 1.031), 0.031, green, 7)
    }
    f.tube(0, 1.308, 0, 0.076, 0.084, brass, 1, 8, 0.025)
  }
  f.light(0, 0.818, 0, 2.32, 0xffca7b)
}
function rim(f) {
  const p = polar,
    a = PI * 0.5
  const r0 = 3.227,
    r1 = 5.814,
    r2 = edge,
    h = gallery
  // An opening extends over the last 19 risers and final landing.
  // Make the upper rim continuous outside the slot, including above it.
  const n = f.mid ? 128 : 40
  const solid = n - 1
  for (let i = 0; i < n; i++) {
    const gap = i === solid
    const m = gap ? Math.ceil((hole * n) / tau) : 1
    for (let j = 0; j < m; j++) {
      const u = gap ? a - hole + (hole * j) / m : a + ((tau - hole) * i) / solid
      const v = gap ? u + hole / m : a + ((tau - hole) * (i + 1)) / solid
      const inside = gap ? r1 : r0
      const proj = (q, r, y) => p(q, r, h + y)
      f.quad(
        proj(u, inside, 0),
        proj(v, inside, 0),
        proj(v, r2, 0),
        proj(u, r2, 0),
        0xb77242,
        79,
        (u - v) * -r2,
        r2 - inside,
      )
      f.quad(
        proj(u, inside, -0.238),
        proj(v, inside, -0.238),
        proj(v, r2, -0.238),
        proj(u, r2, -0.238),
        green,
        7,
        (v - u) * r2,
        r2 - inside,
        0.81,
      )
      f.quad(
        proj(u, r2, -0.314),
        proj(v, r2, -0.314),
        proj(v, r2, 0.053),
        proj(u, r2, 0.053),
        green,
        7,
        (v - u) * r2,
        0.367,
      )
      if (gap) f.quad(proj(u, r1, -0.244), proj(v, r1, -0.244), proj(v, r1, 0), proj(u, r1, 0), green, 7)
      if (f.mid) {
        f.beam(proj(u, r2, -0.279), proj(v, r2, -0.279), 0.083, brass, 1)
        f.beam(proj(u, r2, 0.044), proj(v, r2, 0.044), 0.072, brass, 1)
        f.beam(proj(u, r2 - 0.192, 0.571), proj(v, r2 - 0.192, 0.571), 0.052, green, 7)
      }
      f.beam(proj(u, r2 - 0.192, 1.147), proj(v, r2 - 0.192, 1.147), 0.097, f.detail ? cedar : green, 54)
      if (gap || i % 2 === 0)
        f.beam(proj(u, r2 - 0.192, 0.011), proj(u, r2 - 0.192, 1.154), 0.071, green, 7)
      if (f.detail) {
        for (let y of [0.241, 0.397, 0.831])
          f.beam(proj(u, r2 - 0.192, y), proj(v, r2 - 0.192, y), 0.026, brass, 1)
        if (i % 2 === 0 && !gap) f.tube(...proj(u, r2 - 0.192, 0.018), 0.096, 0.144, brass, 1, 10)
        f.beam(proj(u, r2 - 0.462, 0.012), proj(v, r2 - 0.462, 0.012), 0.023, gilt, 1)
      }
      if (gap || Math.abs(a + ((tau - hole) * i) / solid - a) > tau - hole - 0.491) continue
      if (!f.mid || i % 6 !== 0) continue
      // Radial ribs meet the solid barrel beneath the deck. Solid
      // supports stop before the last flight's headroom envelope.
      f.beam(proj(u, 3.083, -3.147), proj(u, r2 - 0.43, -0.214), 0.18, blue, 7)
      f.beam(proj(u, 3.11, -0.341), proj(u, r2 - 0.396, -0.341), 0.219, green, 7)
      if (f.detail)
        for (let k = 0; k < 4; k++) {
          const s = 3.53 + 0.774 * k
          f.beam(proj(u, s, -0.347), proj(u, s + 0.356, -2.644 + 0.497 * k), 0.073, brass, 1)
          f.beam(proj(u, s + 0.356, -2.644 + 0.497 * k), proj(u, s + 0.774, -0.347), 0.073, green, 7)
        }
    }
  }
  // Guard the edges of the opening, with an exit at its east end.
  for (let i = 0; i < 20; i++) {
    const u = a - (hole * (i + 1)) / 20,
      v = a - (hole * i) / 20
    for (let y of [0.079, 0.612, 1.098])
      f.beam(p(u, r1, h + y), p(v, r1, h + y), y > 0.92 ? 0.116 : 0.064, y > 0.92 ? cedar : green, 7)
    if (i % 2 === 0) f.beam(p(v, r1, h), p(v, r1, h + 1.096), 0.067, green, 1)
  }
  f.quad(
    p(a - hole, r0, h - 0.25),
    p(a - hole, r1, h - 0.25),
    p(a - hole, r1, h),
    p(a - hole, r0, h),
    iron,
    7,
  )
  for (let y of [0.079, 0.612, 1.098])
    f.beam(p(a - hole, r0, h + y), p(a - hole, r1, h + y), 0.095, green, 7)
  for (let r of [3.417, 4.31, 5.087, r1])
    f.beam(p(a - hole, r, h), p(a - hole, r, h + 1.074), 0.069, green, 1)
}
export function ironSteps(add) {
  let lamps = []
  const pin = [pose(beacon.x, beacon.foot, beacon.z)]
  for (let j = 0; j < flights; j += 2) {
    const a = j * flight,
      b = a + 2 * flight
    add('wind' + j, (f) => treads(f, a, b), pin, [7, 35, 187, 1373], [2, 14, 97, 934])
  }
  add('lantern-deck', rim, pin, [24, 188, 2402], [9, 73, 1467])
  for (let j = 1; j <= 8; j++) {
    const s = j * flight - 2
    const [x, y, z] = stair(s, 0.974, 1.093)
    lamps.push(pose(beacon.x + x, beacon.foot + y, beacon.z + z, s * twist))
  }
  for (let j = 0; j < 12; j++) {
    const a = ((j + 0.5) * tau) / 12
    const [x, y, z] = polar(a, edge - 0.192, gallery + 1.152)
    lamps.push(pose(beacon.x + x, beacon.foot + y, beacon.z + z, a))
  }
  add('keepers-lamp', lantern, lamps, [21, 188, 562], [0, 58, 363])
}
