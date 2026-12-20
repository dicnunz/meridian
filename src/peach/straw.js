import { ground } from '../land.js'
import { common, tau, dressing } from './bearings.js'
import { picnic, towers } from './orchard.js'
import { post } from './booking.js'
import { item, lemon, twist } from './wares.js'
import { toField } from './sites.js'
import { ink as C, finish as M, radial, along, inc } from './iron.js'
const { PI, sin, cos, hypot } = Math
const paint = [0x176a77, 0xb52832, 0xf4b739, 0x126747, 0xb54521, 0x6b2450]
const blue = C.ocean,
  g = C.gold,
  b = C.brass,
  t = M.brass,
  oak = C.oak
const y = (x, z) => ground(common.x + x, common.z + z)
function outing(F) {
  const mid = F.relief,
    fine = F.joinery
  // A zinc cap and a separate framework carry a pleated garden shade
  // above two backless benches. Four half laps and the carriage bolts
  // holding it together are visible underneath.
  for (let s of [-1, 1]) {
    const x = 0.817 * s
    F.beam([x, -0.071, -0.886], [x, 0.726, -0.243], 0.106, blue, M.wood)
    F.beam([x, -0.071, 0.886], [x, 0.726, 0.243], 0.106, blue, M.wood)
    F.box(x, 0.292, 0, 0.107, 0.133, 1.995, blue, M.wood)
    F.box(x, 0.683, 0, 0.112, 0.076, 0.928, blue, M.wood)
    if (mid) {
      F.beam([x, 0.357, 0], [x * 0.43, 0.69, 0], 0.064, C.spruce, M.wood)
      for (let z of [-0.567, 0.567]) F.rod([x - 0.084, 0.291, z], [x + 0.084, 0.291, z], 0.024, b, t, 6)
    }
    F.box(0, 0.402, 0.798 * s, 2.186, 0.081, 0.356, oak, M.wood)
    if (fine) {
      for (let k of [-1, 1]) F.box(0, 0.441, 0.798 * s + 0.117 * k, 2.183, 0.005, 0.083, 0xaa622f, M.wood)
      for (let u of [-0.064, 0, 0.064]) F.box(0, 0.444, 0.798 * s + u, 2.183, 0.004, 0.007, C.wood, M.wood)
    }
  }
  for (let j = 0; j < (mid ? 7 : 1); j++) {
    const z = mid ? (j - 3) * 0.137 : 0
    F.box(0, 0.763, z, 2.245, 0.076, mid ? 0.132 : 0.965, j % 2 ? 0xb66d39 : oak, M.wood)
    if (fine) for (let x of [-0.819, 0.819]) F.tube(x, 0.803, z, 0.011, 0.004, C.gun, M.steel, 6)
  }
  F.tube(0, 1.389, 0, 0.036, 2.723, C.brass, t, mid ? 9 : 5)
  F.tube(0, 0.874, 0, 0.059, 0.161, C.steel, M.steel, 9)
  const n = 12
  const radius = 1.881
  const crown = 3.182
  for (let i = 0; i < n; i++) {
    const a = (tau * i) / n,
      v = (tau * (i + 1)) / n
    const cnt = fine ? 4 : mid ? 2 : 1
    const shade = i % 2 ? C.cream : 0xffffff,
      cloth = i % 2 ? M.canvasLit : M.canvasTint
    function at(s, l) {
      const q = along(radial(radius * s, a), radial(radius * s, v), l)
      q[1] = crown - 0.691 * s - 0.086 * s * sin(l * PI) - 0.144 * s * (1 - s)
      return q
    }
    if (mid) {
      F.rod([0, 2.313, 0], at(0.619, 0), 0.014, blue, 0, 5, false)
      F.rod([0, crown - 0.058, 0], at(1, 0), 0.018, b, t, 5, false)
      F.bulb(inc(at(1, 0), 0, -0.052, 0), 0.046, C.bulb)
    }
    for (let j = 0; j < cnt; j++) {
      const s = j / cnt,
        h = (j + 1) / cnt
      for (let k = 0; k < cnt; k++) {
        F.quad(
          at(k / cnt, s),
          at(k / cnt, h),
          at((k + 1) / cnt, h),
          at((k + 1) / cnt, s),
          shade,
          cloth,
          1 / cnt,
          2 / cnt,
        )
      }
      const left = at(1, s),
        right = at(1, h)
      const edge = (p, v) => inc(p, 0, -0.172 - 0.083 * sin(PI * v), 0)
      F.quad(left, right, edge(right, h), edge(left, s), shade, cloth)
      if (fine) F.rod(edge(left, s), edge(right, h), 0.011, g, t, 4, false)
    }
  }
  if (mid) {
    F.ellipsoid([0, crown + 0.016, 0], 0.116, 0.089, 0.116, g, t, 10, 5)
    F.rod([0, 2.537, 0], [0, 3.193, 0], 0.037, blue, M.steel)
    F.tube(0, 2.284, 0, 0.121, 0.059, blue, 0, 9)
    F.tube(0, 2.331, 0, 0.104, 0.126, C.cream, M.lit, 9)
    F.bulb([0, 2.277, 0.079], 0.063, C.honey)
  }
}
function crockery(F) {
  // The order is laid on butcher paper, with the two outer corners
  // turned up slightly. Leave a glass with its own striped straw.
  const paper = 0xf2e1bd
  F.box(0, 0.004, 0, 0.488, 0.007, 0.341, paper, M.cloud)
  if (!F.relief) return
  F.tube(0, 0.019, 0, 0.173, 0.021, C.ivory, M.cloud, F.joinery ? 28 : 12)
  F.spin(
    [0, 0, 0],
    [
      [0.024, 0.164],
      [0.039, 0.184],
      [0.045, 0.184],
      [0.033, 0.169],
      [0.031, 0.143],
    ],
    C.cream,
    M.cloud,
    F.joinery ? 28 : 12,
  )
  F.box(0.213, 0.013, 0, 0.013, 0.012, 0.231, C.nickel, M.steel)
  if (F.joinery) {
    for (let i = -1; i <= 2; i++)
      F.box(0.211 + 0.006 * i, 0.013, 0.123, 0.003, 0.004, 0.061, C.nickel, M.steel)
    F.box(-0.201, 0.012, 0, 0.037, 0.014, 0.233, C.red)
    F.quad(
      [-0.244, 0.007, -0.167],
      [-0.166, 0.009, -0.167],
      [-0.182, 0.01, -0.153],
      [-0.244, 0.043, -0.143],
      paper,
      M.cloud,
    )
    F.rim([0, 0.046, 0], 0.18, 0.004, blue, M.paint, 24, 4, 0, tau, 'y')
  }
}
function pier(F) {
  const fine = F.joinery,
    mid = F.relief
  post(F, 0, 0, 3.53, -0.104)
  // Two opaline globes in an ornamental lyre on top of a green post.
  for (let d of [-1, 1]) {
    let a = [0.073 * d, 2.881, 0],
      q = [0.813 * d, 3.227, 0]
    F.rod(a, q, 0.047, blue, 0, mid ? 8 : 4)
    F.rod(q, inc(q, 0, 0.186, 0), 0.046, C.brass, t, 7)
    F.tube(0.813 * d, 3.421, 0, 0.148, 0.083, blue, 0, 8, 0.161)
    F.ellipsoid([d * 0.813, 3.589, 0], 0.192, 0.223, 0.192, C.ivory, M.lit, fine ? 14 : 8, fine ? 8 : 4)
    F.bulb([d * 0.813, 3.575, 0.173], 0.176, C.bulb)
    F.bulb([d * 0.813, 3.575, -0.173], 0.176, C.bulb)
    if (mid) {
      const a = inc(q, 0, 0.572, 0)
      F.tube(a[0], a[1], 0, 0.109, 0.082, C.brass, t, 9, 0.041)
      F.rim([d * 0.48, 3.052, 0], 0.121, 0.022, g, t, fine ? 15 : 9, 5)
      F.rod([d * 0.117, 3.306, 0], inc(q, 0, 0.164, 0), 0.032, b, t, 6)
    }
  }
  if (mid) F.ellipsoid([0, 3.486, 0], 0.126, 0.159, 0.126, g, t, 12, 7)
}
function swags(F) {
  for (let i = 0; i < 12; i += 2) {
    const a = towers[i],
      d = towers[i + 1]
    const p = [a.x, y(a.x, a.z) + 3.419, a.z],
      q = [d.x, y(d.x, d.z) + 3.426, d.z]
    const point = (s) => inc(along(p, q, s), 0, -2.388 * s * (1 - s), 0)
    const n = F.joinery ? 24 : F.relief ? 16 : 8
    for (let j = 0; j < n; j++) {
      const u = point(j / n),
        v = point((j + 1) / n)
      F.rod(u, v, 0.014, C.black, 0, 4, false)
      F.bulb(
        inc(u, 0, -0.126, 0),
        0.071,
        j % 4 === 0 ? C.fire : j % 4 === 2 ? C.petrol : C.bulb,
        2,
        0.627,
        j / n + i * 0.026,
      )
      if (F.relief) F.rod(u, inc(u, 0, -0.092, 0), 0.023, C.gun, 0, 4, false)
      if (F.joinery) F.ellipsoid(inc(u, 0, -0.124, 0), 0.041, 0.05, 0.041, C.cream, M.lit, 6, 4)
    }
  }
}
function anchor({ x, z, a, i = 0 }) {
  return { ...dressing(x, y(x, z), z, a, paint[i % paint.length]), flat: true }
}
export function gardenPlan(add) {
  const seats = picnic.map(anchor)
  add('picnic', outing, seats, [12, 43, 227], [5.13, 19, 182])
  add('standard', pier, towers.map(anchor), [13, 39, 124], [6, 19, 83])
  add('swags', swags, [dressing(0, 0, 0)], [38, 79, 137], [28, 58, 106])
  const table = [],
    ice = [],
    bread = []
  for (let [i, q] of seats.entries()) {
    for (let s of [-1, 1]) {
      if ((i * 4 + s + 31) % 5 === 2) continue
      const x = s * 0.414 + 0.104 * sin(3.41 * i + s),
        z = s * 0.213
      table.push(item(q, x, 0.803, z, 0, 1, s * PI * 0.5))
      ice.push(item(q, x + 0.365 * s, 0.801, z + 0.043 * sin(i), 0, 0.587, cos(i + s)))
      const twistPose = item(q, x, 0.878, z, 0, 0.731, 0.621 * i + s * 2)
      twistPose.tilt = -0.5 * PI
      bread.push(twistPose)
    }
  }
  add('place', crockery, table, [4, 11, 21], [2.6, 6.833, 13.04])
  add('cooler', lemon, ice, [4, 13, 22], [3.173, 6.298, 16.135])
  add('pretzel', twist, bread, [5.031, 11, 0], [2.026, 8.216, 0])
}
let guests
export function lunchGuests(p, t, people, U) {
  const e = U.eye.value
  if (e.y > 137) return
  if (!guests) {
    guests = []
    for (let q of picnic) {
      if (q.i % 5 === 3 || q.i % 7 === 5) continue
      for (let side of [-1, 1]) {
        if ((q.i + 17 * side + 37) % 6 === 3) continue
        const id = 2 * q.i + (side + 1) * 0.5
        const [x, z] = toField(q, 0.297 * side + 0.119 * cos(id * 5.21), 0.789 * side)
        const pose = {
          actor: 6917145 + 71 * id,
          quiet: true,
          indoors: true,
          borough: true,
          fair: true,
          aboard: 'bench',
          role: side > 0 ? 'chat' : 'listen',
          base: y(q.x, q.z) - 0.016,
        }
        guests.push({
          x: common.x + x,
          z: common.z + z,
          pose,
          id,
          who: (id * 13 + q.i * 4) % 24,
          a: q.a + (side > 0 ? PI : 0),
          side,
        })
      }
    }
  }
  for (let q of guests) {
    if (hypot(q.x - e.x, q.z - e.z, e.y - 112) > (U.fast.value ? 26 : 43)) continue
    q.pose.look = 0.211 * q.side + 0.119 * sin(t * 0.971 + q.id)
    people.place(p, q.x, q.z, t + 0.471 * q.id, q.who, q.a, 0, q.pose)
  }
}
