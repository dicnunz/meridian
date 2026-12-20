import { skylights } from './deckhouse.js'
import { helms } from './helm.js'
import { salon, soles } from './saloon.js'
// Electric double-ender. The hull is lofted on the same dock as
// the other craft. Upperworks repeat at either wheelhouse. +X is
// the shore face on both lines, so only one pair of gates can move.
import { hull } from './crossing.js'
import { dryDock, rail, banister, black, chrome, brass, halo, lifering, rope } from './shipwright.js'
import { amber, slate, iron, oiled, gilt, pale } from './joiner.js'
import { panel } from './placards.js'
import { strip } from './diagram.js'
import { transit } from './passage.js'
const { sin, cos, PI } = Math
export const finish = 0xf8efda,
  gloss = 0x142f39,
  bronze = 0xce984f,
  port = 0xc13a27,
  trim = 0xa7572c,
  cabin = 0xe3c180
const top = 4.197,
  rise = 3.868,
  sill = 2.426,
  length = 5.197,
  width = 2.662
function jet(f, u, v, sign) {
  const old = f.pivot(u, -0.962, v, sign > 0 ? 0 : PI)
  f.tube(0, -0.546, 0, 0.152, 0.79, iron, 1, 10)
  f.arc(0, -0.394, -0.336, 0.342, 0.342, 0.073, 0.672, slate, 1, f.near ? 32 : 16, 0, 2 * PI)
  for (let i = 0; i < 5; i++) {
    const a = (i * PI * 2) / 5
    f.beam([0, -0.394, 0.271], [0.384 * cos(a), -0.394 + 0.384 * sin(a), 0.319], 0.062, iron, 1)
    f.quad(
      [0, -0.394, 0.111],
      [0.319 * cos(a), -0.394 + 0.319 * sin(a), 0.113],
      [0.304 * cos(a + 0.351), -0.394 + 0.304 * sin(a + 0.351), -0.059],
      [0, -0.394, -0.13],
      bronze,
      84,
      0.37,
      0.343,
    )
  }
  f.origin(...old)
}
function waterworks(f) {
  dryDock(f, hull)
  for (let s of [-1, 1]) {
    for (let d of [-1, 1]) {
      let start = s > 0 ? 0.139 : 0
      banister(f, hull, s, d * start, d, f.detail ? 12 : f.mid ? 7 : 3, 0.834)
      if (!f.mid) continue
      for (let a of [0.264, 0.499, 0.629, 0.716]) {
        const z = hull.l * d * a
        const [x, y] = rail(hull, s, d * a)
        let at = f.pivot(x - s * 0.017, 0, z, (s * PI) / 2)
        f.mould(0, y - 0.614, 0, 0.278, 0.692, 0.177, 0.079, black, 0, 2)
        for (let v of [-1, 1]) f.box(0, y - 0.617 + v * 0.149, 0, 0.281, 0.039, 0.185, 0x797267, 7)
        if (f.detail) f.cable([0, y - 0.322, 0.039], [0, y + 0.814, -0.171], 0.022, 0.027, rope, 2, 3)
        f.origin(...at)
      }
      f.tube(s * 1.712, hull.h, 7.877 * d, 0.104, 0.202, iron, 1, 8)
      f.tube(s * 1.712, hull.h + 0.183, 7.877 * d, 0.156, 0.058, chrome, 1, 9)
      f.box(s * 1.676, hull.h + 0.272, 7.868 * d, 0.092, 0.119, 0.531, iron, 1)
      if (f.detail) {
        for (let j = 0; j < 6; j++)
          f.tube(s * 1.71, hull.h + 0.038 + 0.033 * j, 7.877 * d, 0.141, 0.032, rope, 2, 12)
        f.cable([s * 1.571, 1.632, d * 7.877], [s * 1.081, 1.534, d * 8.272], 0.034, 0.049, rope, 2, 8)
        jet(f, s * 0.963, d * 6.763, d)
      }
    }
    let v = rail(hull, s, 1, 0.931)[0]
    for (let j = 0; j < (f.mid ? 3 : 1); j++)
      f.box(0, 2.314 - j * 0.272, hull.l * s, v * 2, 0.046, 0.049, chrome, 1)
    if (!f.mid) continue
    const old = f.pivot(0, 0, s * 9.242, s > 0 ? 0 : PI)
    f.box(0, 1.241, 0.028, 2.206, 0.311, 0.093, gloss, 7)
    f.wall(0, 1.109, 0.082, 2.109, 0.263, 0xffffff, -56, 1, 1)
    f.origin(...old)
  }
}
function floorboards(f) {
  f.box(0, soles - 0.048, 0, 5.353, 0.096, 10.411, trim, 54)
  for (let s of [-1, 1]) {
    f.box(0, soles - 0.039, s * 6.089, 4.053, 0.078, 1.807, oiled, 54)
    f.patch(0, soles + 0.005, s * 5.72, 2.086, 2.419, 0x443d38, 78)
  }
  if (f.mid) {
    f.patch(0, soles + 0.008, 0, 5.214, 10.347, 0xbd8051, 54, 10.34, 5.21)
    for (let s of [-1, 1]) {
      f.patch(s * 0.944, soles + 0.012, 0, 0.072, 9.298, brass, 84)
      f.patch(s * 0.858, soles + 0.012, 0, 0.032, 9.298, 0x7c402a, 54)
    }
    f.patch(1.493, soles + 0.013, 0, 2.352, 2.077, 0x414548, 78)
    f.box(2.863, soles - 0.016, 0, 0.642, 0.067, 2.118, chrome, 1)
    f.box(2.791, 1.448, 0, 0.621, 0.063, 2.049, 0xc0ada2, 89)
    for (let i = -6; i <= 6; i++) f.box(2.967, soles + 0.024, 0.143 * i, 0.34, 0.017, 0.048, 0x322c28, 78)
  }
  if (f.detail) {
    for (let j = -14; j <= 14; j++) f.patch(j * 0.179, soles + 0.009, 0, 0.009, 10.347, 0x5a3824, 54)
    f.patch(0, soles + 0.012, 3.31, 1.178, 0.558, 0x60371f, 54)
    f.patch(0, soles + 0.015, 3.31, 1.135, 0.516, 0xb0713c, 54)
    f.patch(0, soles + 0.018, 3.31, 0.141, 0.023, chrome, 1)
  }
}
function saloon(f, id) {
  for (let s of [-1, 1]) {
    const old = f.pivot(s * width, 0, 0, (s * PI) / 2)
    const n = s > 0 ? 1.167 : 0
    const len = length - n,
      w = len * 0.5 + n
    for (let d of [-1, 1]) {
      const x = d * w
      f.box(x, (sill + soles) * 0.5, 0, len, sill - soles, 0.148, finish, 50)
      f.box(x, (rise + top) * 0.5, 0, len, top - rise, 0.161, finish, 50)
      f.box(x, rise + 0.056, 0.087, len, 0.106, 0.048, 0xffffff, -50)
      f.box(x, sill - 0.024, 0.085, len, 0.093, 0.11, 0xffffff, -50)
      if (f.mid) {
        f.box(x, sill + 0.041, 0.014, len, 0.074, 0.314, trim, 54)
        f.box(x, soles + 0.133, 0.094, len, 0.148, 0.158, gloss, 7)
        f.box(x, soles + 0.291, 0.108, len, 0.049, 0.048, brass, 84)
        for (let v of [-1, 1]) {
          let a = x + v * 0.911
          f.box(a, (sill + soles) * 0.5, 0.091, 1.516, 0.349, 0.044, gloss, 7)
          panel(f, 64 + id, a, (sill + soles) * 0.5, 0.118, 1.428, 0.267)
        }
        f.box(x, sill - 0.477, -0.1, len, 0.718, 0.089, cabin, 54)
        f.box(x, sill - 0.165, -0.139, len, 0.084, 0.071, trim, 54)
        f.box(x, soles + 0.097, -0.146, len, 0.165, 0.06, trim, 54)
      }
      const count = s > 0 ? 4 : 5
      for (let j = 0; j <= count; j++) {
        if (!f.mid && j % 2 && j < count) continue
        let u = d * (n + 0.061 + ((len - 0.122) * j) / count)
        if (j === 0 && n === 0 && d < 0) continue
        f.box(u, (sill + rise) * 0.5, 0, 0.098, rise - sill, 0.12, finish, 50)
        if (f.detail) {
          f.box(u, (sill + rise) * 0.5, 0.056, 0.026, rise - sill, 0.022, brass, 84)
          f.box(u, (sill + rise) * 0.5, -0.063, 0.083, rise - sill, 0.048, trim, 54)
          f.box(u, sill + 0.123, 0, 0.168, 0.24, 0.155, trim, 54)
        }
      }
      if (!f.mid) f.box(x, (sill + rise) * 0.5, 0, len, rise - sill, 0.08, 0x385157, 55)
      else {
        f.box(x, rise - 0.222, 0, len, 0.041, 0.121, gilt, 84)
        f.box(x, rise - 0.109, 0, len, 0.188, 0.021, 0x80aeae, 61)
        f.box(x, rise - 0.019, -0.063, len, 0.078, 0.112, oiled, 54)
      }
    }
    if (n) {
      f.box(0, top - 0.16, 0, 2 * n, 0.324, 0.167, gloss, 7)
      f.box(0, top - 0.164, -0.097, 2.111, 0.322, 0.091, trim, 54)
      if (f.mid) {
        panel(f, 66, 0, top - 0.164, 0.093, 2.094, 0.259)
        const v = f.pivot(0, 0, 0, PI)
        strip(f, id, 0, top - 0.162, 0.151, 1.964)
        f.origin(...v)
      }
    }
    f.origin(...old)
  }
}
function wheelhouse(f, d, id) {
  const old = f.pivot(0, 0, 0, d > 0 ? 0 : PI)
  const end = 6.991,
    x = 1.914,
    y = 2.661,
    high = 4.044
  f.box(0, (soles + y) * 0.5, end, 2 * x, y - soles, 0.186, finish, 50)
  f.box(0, y - 0.169, end, 2 * x, 0.233, 0.238, 0xffffff, -50)
  f.box(0, 4.178, end, 2 * x, 0.373, 0.266, finish, 50)
  f.box(0, 4.311, end, 2 * x + 0.141, 0.078, 0.294, brass, 84)
  for (let s of [-1, 1]) {
    f.box(s * x, (y + high) * 0.5, end, 0.158, high - y, 0.192, finish, 50)
    if (f.mid) {
      f.box(s * 0.752, (y + high) * 0.5, end, 0.072, high - y, 0.104, trim, 54)
      f.box(s * x, y - 0.073, end, 0.217, 0.159, 0.29, gloss, 7)
    }
    const theta = Math.atan2(s * (end - length), width - x)
    const save = f.pivot(s * (width + x) * 0.5, 0, (length + end) * 0.5, theta)
    const span = Math.hypot(width - x, end - length)
    f.box(0, (soles + y) * 0.5, 0, span + 0.086, y - soles, 0.157, finish, 50)
    f.box(0, y - 0.169, 0, span + 0.1, 0.233, 0.197, 0xffffff, -50)
    f.box(0, 4.105, 0, span + 0.107, 0.373, 0.216, finish, 50)
    if (f.mid) {
      f.box(0, (y + high) * 0.5, 0, 0.094, high - y, 0.098, trim, 54)
      f.box(-s * span * 0.5, 3.255, 0, 0.159, 1.761, 0.193, finish, 50)
      f.box(0, y - 0.051, 0, span, 0.127, 0.22, bronze, 84)
      lifering(f, 0, 2.061, 0.161, 0.355)
    } else f.box(0, 3.233, 0, span, 1.296, 0.086, 0x345269, 55)
    f.origin(...save)
  }
  if (!f.mid) f.box(0, (y + high) * 0.5, end, 2 * x, high - y, 0.083, 0x284458, 55)
  else {
    f.box(0, 2.704, end, 2 * x, 0.133, 0.329, trim, 54)
    f.box(0, 4.053, end, 2 * x, 0.061, 0.293, gloss, 7)
    f.box(0, 4.167, end + 0.163, 2.211, 0.357, 0.146, gloss, 7)
    f.wall(0, 4.028, end + 0.249, 2.118, 0.284, 0xffffff, -56, 1, 1)
    f.box(0, 3.874, end, 2 * x, 0.026, 0.049, brass, 84)
    f.box(0, 3.929, end, 2 * x, 0.089, 0.044, 0xbf9c69, 61)
  }
  f.origin(...old)
}
function awning(f) {
  const w = width + 0.216
  f.box(0, top + 0.034, 0, 2 * w, 0.141, 10.73, finish, 50)
  f.box(0, top + 0.147, 0, 2 * w - 0.08, 0.128, 10.714, 0xffffff, -50)
  f.box(0, top + 0.218, 0, 2 * w - 0.34, 0.049, 10.51, pale, 50)
  for (let d of [-1, 1]) {
    const old = f.pivot(0, 0, 0, d > 0 ? 0 : PI)
    f.mould(0, top + 0.185, 5.961, 4.35, 0.208, 2.651, 0.087, finish, 50, 2)
    f.box(0, top + 0.081, 5.781, 4.726, 0.101, 1.041, finish, 50)
    f.box(0, top + 0.265, 6.851, 4.423, 0.092, 0.911, 0xffffff, -50)
    for (let s of [-1, 1]) {
      const v = f.pivot(s * 2.413, 0, 6.231, s * 1.202)
      f.box(0, top + 0.117, 0, 2.113, 0.209, 0.462, finish, 50)
      f.box(0, top + 0.216, 0.004, 2.137, 0.077, 0.508, 0xffffff, -50)
      f.origin(...v)
      if (f.mid) {
        halo(f, s * 2.011, top + 0.294, 6.733, 0.162, s > 0 ? 0xda311e : 0x43e695, gloss)
      }
    }
    f.origin(...old)
  }
}
function gates(f) {
  const old = f.pivot(2.816, 0, 0, PI / 2)
  for (let s of [-1, 1]) {
    let x = s * 0.582
    f.box(x, 1.924, 0, 1.153, 0.842, 0.068, finish, 90)
    f.box(x, 3.773, 0, 1.153, 0.312, 0.076, finish, 90)
    f.box(x, 2.341, 0, 1.153, 0.058, 0.093, port, 90)
    f.box(x, 3.728, 0.005, 1.153, 0.071, 0.088, gloss, 90)
    for (let d of [-1, 1]) {
      let u = x + d * 0.528
      f.box(u, 2.976, 0, 0.088, 1.336, 0.074, finish, 90)
      if (f.detail) {
        f.box(u - d * 0.041, 2.976, 0.002, 0.017, 1.334, 0.082, brass, 95)
        f.box(x, 1.934, d * 0.044, 0.927, 0.494, 0.024, cabin, 90)
        f.box(x, 1.934, d * 0.055, 0.866, 0.418, 0.019, trim, 90)
        f.box(s * 0.166, 2.686, d * 0.083, 0.047, 0.621, 0.039, gilt, 95)
        for (let t of [-1, 1])
          f.box(s * 0.166, 2.686 + t * 0.262, d * 0.053, 0.061, 0.05, 0.063, bronze, 95)
        f.box(x, 2.755, d * 0.063, 1.123, 0.032, 0.033, amber, 95)
      }
    }
  }
  f.box(0, 3.911, 0, 4.761, 0.092, 0.145, gloss, 7)
  f.box(0, 1.56, 0, 4.647, 0.051, 0.121, bronze, 84)
  f.origin(...old)
  if (!f.mid) return
  for (let s of [-1, 1]) {
    const save = f.pivot(0, 0, 0, s > 0 ? 0 : PI)
    f.box(0, 3.86, 7.056, 0.117, 0.082, 0.113, gloss, 7)
    f.beam([0, 3.854, 7.111], [-0.058, 3.191, 7.14], 0.029, black, 94)
    f.box(0, 3.168, 7.089, 0.041, 0.73, 0.047, black, 94)
    f.box(0, 3.168, 7.064, 0.033, 0.748, 0.027, iron, 94)
    f.origin(...save)
  }
}
function sheets(f) {
  for (let s of [-1, 1]) {
    const old = f.pivot(s * width, 0, 0, (s * PI) / 2)
    if (s > 0) {
      for (let d of [-1, 1]) {
        f.wall(d * 3.182, 2.448, 0, 4.003, 1.218, 0xffffff, 92, 3.584, 1)
        f.wall(d * 0.582, 2.332, 2.816 - width, 0.997, 1.338, 0xffffff, 91, 1, 1)
      }
    } else f.wall(0, 2.436, 0, 10.368, 1.221, 0xffffff, 92, 9.356, 1)
    f.origin(...old)
    const save = f.pivot(0, 0, 0, s === 1 ? 0 : PI)
    f.wall(0, 2.756, 7.032, 1.477, 1.126, 0xffffff, 93, 1, 1)
    for (let d of [-1, 1]) {
      f.wall(1.305 * d, 2.747, 7.031, 1.108, 1.137, 0xffffff, 92, 1, 1)
      const theta = Math.atan2(d * (6.991 - length), width - 1.914)
      const a = f.pivot(d * (width + 1.914) * 0.5, 0, (length + 6.991) * 0.5, theta)
      f.wall(0, 2.674, 0, 1.944, 1.296, 0xffffff, 92, 1.681, 1)
      f.origin(...a)
    }
    f.origin(...save)
  }
}
export function packets(add) {
  const bodies = []
  for (let [i, o] of transit.entries()) {
    const ship = { ...o, code: 40064 + i }
    add(
      'ferry' + i,
      (f) => {
        waterworks(f)
        floorboards(f)
        saloon(f, i)
        for (let d of [-1, 1]) wheelhouse(f, d, i)
        awning(f)
        gates(f)
        salon(f, i)
        helms(f, i)
        skylights(f)
      },
      [ship],
      [14, 55, 169, 1724],
      [5, 36, 119, 889],
      { active: true },
    )
    bodies.push(ship)
    add('saloon-glass' + i, sheets, [ship], [126], [67], {
      active: true,
      noCast: true,
      window: true,
      order: 1.203,
    })
  }
  return (boats) => {
    for (let o of boats) {
      let b = bodies[o.id]
      b.x = o.x
      b.z = o.z
      b.y = o.y
      b.roll = o.roll
      b.pitch = o.pitch
      b.phase = o.velocity
      b.flap = o.gate
    }
  }
}
