import { skySilk, proscenium } from './silk.js'
import { common, tent, dressing, tau } from './bearings.js'
import { ink as C, finish as M, radial, inc, along } from './iron.js'
import { trapeze, crown, pivot, cord, halfBar } from './trapeze.js'
import { tickets } from './press.js'
const { PI, sin, cos, abs, hypot } = Math
const red = 0x9e2028,
  ruby = 0xb82c34,
  burgundy = 0x6b1626,
  gold = C.gold,
  brass = C.brass,
  blue = 0x282042,
  purple = 0x372756,
  paint = 0x075a59
const b = M.brass,
  f = M.velvet
function arena(F) {
  const fine = F.joinery,
    mid = F.relief
  // Raised circular stage and border. A deep net below the bars
  // is pitched from ten poles with separate stay lines.
  F.tube(0, -0.205, 0, 12.538, 0.4, blue, M.wood, 80)
  const band = (left, right, h, c, m = f) =>
    F.ring([0, h, 0], left, right, c, m, fine ? 128 : 64, 0, tau, 'y')
  band(0.0, 12.07, 0.007, burgundy)
  band(0.0, 6.891, 0.017, paint)
  band(6.638, 6.781, 0.023, gold)
  band(6.296, 6.358, 0.023, gold)
  band(4.978, 5.826, 0.023, red)
  band(3.157, 3.324, 0.023, gold)
  if (mid)
    for (let j = 0; j < 28; j++) {
      let a = (j * tau) / 28,
        l = radial(1.533, a - 0.221, 0.031),
        r = radial(1.533, a + 0.221, 0.031)
      const p = radial(j % 2 ? 2.78 : 4.681, a, 0.031)
      F.quad(l, p, r, r, j % 2 ? red : 0xe4994b, f)
    }
  band(0, 1.373, 0.041, red)
  // Standing room and the central aisle.
  F.box(0, 0.015, 9.521, 2.56, 0.041, 6.355, ruby, f)
  for (let side of [-1, 1]) {
    F.box(side * 1.168, 0.037, 9.432, 0.09, 0.007, 6.409, gold, f)
    F.rod([side * 1.284, 1.024, 6.453], [side * 1.284, 1.024, 12.419], 0.043, brass, b, 9)
    F.rod([side * 1.284, 0.398, 6.453], [side * 1.284, 0.398, 12.419], 0.028, brass, b, 7)
    for (let j = 0; j < 5; j++) {
      const z = 6.453 + 1.483 * j
      F.tube(side * 1.284, 0.51, z, 0.042, 1.046, brass, b, 7)
      if (mid) {
        F.tube(side * 1.284, 0.117, z, 0.072, 0.214, C.oak, M.wood, 9)
        F.ellipsoid([side * 1.284, 1.109, z], 0.071, 0.086, 0.071, gold, b, 12, 6)
        F.bulb([side * 1.284, 1.206, z], 0.039, C.honey, 0, 0.417)
      }
    }
  }
  F.box(0, 0.814, 6.442, 2.541, 0.413, 0.041, blue, M.wood)
  F.board(0, 0.811, 6.466, 2.442, 0.374, tickets.strip(15), 1, M.backlit)
  F.rod([-1.31, 1.042, 6.45], [1.31, 1.042, 6.45], 0.042, brass, b, 12)
  // Each terrace rises 394 mm and carries a padded bench and a pair
  // of gilt rails. Avoid the centre aisle on the entrance side.
  for (let row = 0; row < 4; row++) {
    const r = 7.744 + 1.082 * row,
      y = 0.18 + 0.394 * row
    const gap = Math.asin(1.363 / r)
    const profile = [
      [0.01, r - 0.678],
      [y - 0.08, r - 0.678, blue, M.wood],
      [y, r - 0.678, brass, b],
      [y, r + 0.418, C.wood, M.wood],
      [0, r + 0.418, blue, M.wood],
    ]
    for (let [a, s] of [
      [-1.041, -gap],
      [gap, 1.041],
      [PI - 1.041, PI + 1.041],
    ]) {
      const n = Math.ceil((s - a) * (fine ? 23 : 12))
      F.spin([0, 0, 0], profile, C.oak, M.wood, n, a, s, 'y', false)
      F.spin(
        [0, 0, 0],
        [
          [y, r - 0.122],
          [y + 0.288, r - 0.122, blue, M.wood],
          [y + 0.292, r - 0.327, blue, M.wood],
          [y + 0.341, r - 0.327, gold, b],
          [y + 0.389, r - 0.306, ruby, f],
          [y + 0.406, r, red, f],
          [y + 0.392, r + 0.227, ruby, f],
          [y + 0.34, r + 0.24, ruby, f],
          [y + 0.319, r + 0.24, burgundy, f],
          [y, r + 0.11, blue, M.wood],
        ],
        blue,
        M.wood,
        n,
        a,
        s,
        'y',
        false,
      )
      F.spin(
        [0, 0, 0],
        [
          [y + 0.314, r + 0.222],
          [y + 0.781, r + 0.279],
          [y + 0.811, r + 0.246],
          [y + 0.802, r + 0.194],
          [y + 0.437, r + 0.161],
          [y + 0.332, r + 0.213],
        ],
        burgundy,
        f,
        n,
        a,
        s,
        'y',
        false,
      )
      if (!mid) continue
      F.rim([0, y + 0.822, 0], r + 0.241, 0.026, brass, b, n, 5, a, s, 'y')
      for (let k = 0; k < n; k += 3) {
        const az = a + (k / n) * (s - a)
        F.bulb(radial(r - 0.719, az, y - 0.061), 0.039, C.honey, 0, 0.367)
      }
    }
  }
  // Back-of-house velvet drapes, the plate of the show and a brass
  // escutcheon. The wall is lined independently of the weather canvas.
  for (let j = 0; j < 40; j++) {
    if (!j || j === 39) continue
    let n = fine ? 14 : mid ? 6 : 2
    const panel = j % 2 ? blue : purple
    function point(t, y) {
      return radial(12.231 + 0.081 * sin(6 * PI * t + y * 0.412), (tau * (t + j)) / 40, y)
    }
    for (let k = 0; k < n; k++) {
      const a = k / n,
        z = (k + 1) / n
      const p = point(a, 0.0),
        s = point(z, 0.0),
        u = point(z, 5.913),
        v = point(a, 5.913)
      F.quad(p, s, u, v, panel, f, 1.924 / n, 5.913)
      if (mid) {
        const bottom = (t) => radial(12.064, (tau * (t + j)) / 40, 4.437 - 0.447 * sin(PI * t))
        const c = bottom(a),
          d = bottom(z)
        F.quad(c, d, u, v, j % 2 ? red : burgundy, f)
        F.rod(c, d, 0.032, gold, b, 4, false)
        if (k % 2 === 0) F.bulb(inc(c, 0, -0.066, 0), 0.052, C.bulb, 3, 0.41, (j + a) / 8)
      }
    }
  }
  if (mid) {
    for (let v of [-1, 1]) {
      const a = PI * 0.5 * v
      F.origin(0, 0, 0, a)
      F.box(0, 3.299, 11.912, 5.016, 1.104, 0.17, blue)
      F.board(0, 3.298, 11.812, 4.876, 0.913, tickets.strip(12), -1, M.backlit)
      F.box(0, 2.403, 11.94, 4.38, 0.583, 0.158, red)
      F.board(0, 2.396, 11.846, 4.227, 0.591, tickets.strip(14), -1, M.backlit)
      F.bulbs([-2.437, 3.79, 11.774], [2.437, 3.79, 11.774], 23, 0.061, C.bulb)
      F.bulbs([-2.437, 2.806, 11.774], [2.437, 2.806, 11.774], 23, 0.048, C.bulb)
    }
    F.origin(0, 0, 0, 0)
  }
}
function grid(F) {
  const fine = F.joinery,
    mid = F.relief
  const m = 3.784,
    bar = 10.638
  for (let side of [-1, 1]) {
    let x = crown * side
    for (let v of [-1, 1]) {
      let z = m * v
      F.tube(x, 5.667, z, 0.089, 11.43, blue, M.steel, mid ? 12 : 6)
      for (let y of [0, 3.6, 7.532, 10.542]) {
        F.tube(x, y + 0.132, z, 0.117, 0.264, brass, b, 9)
        if (mid) F.tube(x, y + 0.202, z, 0.126, 0.052, C.steel, M.steel, 9)
      }
      if (mid) {
        F.rod([x, 10.89, z], [x * 1.43, 0, z * 1.32], 0.019, C.brass, b, 6)
        F.bulbs([x, 1.964, z], [x, 10.531, z], 21, 0.047, C.bulb, 2, 0.321, side * 0.331)
      }
    }
    // A Pratt truss crossing the ring, two fulcra and a sheave for
    // each winch. Nothing crosses the actual swing corridor.
    F.rod([x, bar, -m], [x, bar, m], 0.079, brass, b, 9)
    F.rod([x, bar + 0.521, -m], [x, bar + 0.521, m], 0.073, blue, M.steel, 7)
    if (mid)
      for (let j = 0; j < 16; j++) {
        const v = -m + (2 * m * j) / 16
        F.rod(
          [x, bar + (j % 2) * 0.521, v],
          [x, bar + (1 - (j % 2)) * 0.521, v + (2 * m) / 16],
          0.027,
          brass,
          b,
          6,
          false,
        )
      }
    for (let v of [-1, 1]) {
      const z = halfBar * v
      F.box(x, bar - 0.122, z, 0.134, 0.423, 0.103, blue, M.steel)
      F.rod([x, pivot, z - 0.135], [x, pivot, z + 0.135], 0.119, brass, b, mid ? 12 : 7)
      if (fine) {
        F.rod([x, pivot, z - 0.144], [x, pivot, z + 0.144], 0.049, gold, b, 12)
        F.rim([x, pivot, z + 0.13 * v], 0.091, 0.012, C.black, M.rubber, 20, 5)
      }
    }
    for (let v of [-1, 1]) {
      const x = side * crown
      let p = [x, bar - 0.344, v * m]
      if (mid) {
        const d = [x - 0.416 * side, bar - 0.71, v * (m - 0.529)]
        F.rod(p, d, 0.166, C.gun, M.steel, 9, true, 0.292)
        F.rod(d, inc(d, -0.031 * side, -0.029, -0.041 * v), 0.231, v < 0 ? 0xffb775 : 0x6fe3e4, M.lit, 14)
        F.bulb(inc(d, -0.092 * side, -0.069, -0.111 * v), 0.197, v < 0 ? 0xffc764 : 0x8cd5ff, 0, 1.51)
      }
    }
    // Star-like scallops over the four banks of seats.
    for (let j = 0; j < 10; j++) {
      const a = ((j + 0.5) * tau) / 10,
        r = 9.358
      const p = radial(r, a, 5.955),
        d = radial(r + 0.56, a, 6.059)
      if (side !== 1 || !mid) continue
      F.rod(p, d, 0.084, brass, b, 7)
      F.rod(d, radial(12.36, a, 5.54), 0.033, brass, b, 6, false)
      F.bulb(inc(p, 0, -0.096, 0), 0.104, j % 2 ? C.petrol : C.bulb, 2, 0.594, j * 0.1)
    }
  }
  if (mid) F.rim([0, 6.059, 0], 9.917, 0.044, brass, b, 66, 5, 0, tau, 'y')
  // Woven safety net. The catenary is shallow at the sides and sags
  // towards the centre, with each strand terminating at the hem.
  const width = 9.887,
    depth = 2.217
  function thread(x, z, h = 0) {
    return [
      x * width,
      1.911 + h - 0.883 * (1 - z * z) * (1 - 0.86 * x * x) - 0.234 * (1 - x * x),
      z * depth,
    ]
  }
  function sew(x0, z0, x1, z1, n, r, c, h = 0) {
    let prev = thread(x0, z0, h)
    for (let j = 1; j <= n; j++) {
      const a = j / n,
        v = thread(x0 + a * (x1 - x0), z0 + a * (z1 - z0), h)
      F.rod(prev, v, r, c, M.canvas, 4, false)
      prev = v
    }
  }
  const count = fine ? 61 : mid ? 33 : 12
  const across = fine ? 13 : mid ? 7 : 3
  for (let i = -count; i <= count; i++) {
    const end = i === -count || i === count
    sew(i / count, -1, i / count, 1, fine ? 9 : 4, end ? 0.027 : 0.0057, end ? C.gold : 0xd3c7a9)
  }
  for (let i = -across; i <= across; i++) {
    const end = abs(i) === across
    sew(-1, i / across, 1, i / across, fine ? 18 : 10, end ? 0.037 : 0.0064, end ? C.gold : C.ivory, 0.007)
  }
  for (let v of [-1, 1])
    for (let i = -2; i <= 2; i++) {
      let p = thread(i * 0.5, v)
      F.rod(p, [p[0], 0, p[2] + 0.326 * v], 0.054, brass, b, mid ? 8 : 5)
      F.rod(p, [p[0], 0, p[2] + 1.059 * v], 0.018, C.ivory, M.canvas, 4, false)
    }
}
function handBar(F) {
  const fine = F.joinery,
    n = fine ? 18 : 10
  F.rod([-halfBar - 0.071, -cord, 0], [halfBar + 0.071, -cord, 0], 0.026, brass, b, n)
  F.rod([-0.392, -cord, 0], [0.392, -cord, 0], 0.033, C.linen, M.canvas, n)
  for (let side of [-1, 1]) {
    const x = halfBar * side
    F.rod([x, 0, 0], [x, -cord, 0], 0.0173, C.cream, M.canvas, n)
    for (let h of [-0.129, -cord + 0.382]) {
      F.rod([x, h, 0], [x, h - 0.104, 0], 0.028, C.red, M.velvet, n)
      if (fine)
        for (let j = 0; j < 7; j++)
          F.rod([x, h - j * 0.016, 0], [x, h - j * 0.016 - 0.008, 0], 0.0297, C.gold, b, n)
    }
    F.rod([x - 0.061, -cord, 0], [x + 0.061, -cord, 0], 0.053, blue, M.steel, n)
    F.rod([x, -cord + 0.117, 0], [x, -cord, 0], 0.037, C.steel, M.steel, n)
    if (fine) {
      F.rod([x - 0.075, -cord, 0], [x + 0.075, -cord, 0], 0.043, gold, b, n)
      F.rod([x, -cord + 0.218, 0], [x, -cord + 0.101, 0], 0.025, C.brass, b, n)
    }
  }
}
export function bigTop(add) {
  const stand = { ...dressing(tent.x, tent.y, tent.z, PI / 2), flat: true }
  add('silk', skySilk, [stand], [39, 131, 1207], [20, 65, 737])
  add('proscenium', proscenium, [stand], [23, 61, 181], [12, 37, 85])
  const stage = { ...stand }
  add('seats', arena, [stage], [17, 32, 63], [9, 22, 41])
  add('crown', grid, [stage], [18, 32, 67], [10, 23, 41])
  const ropes = [-1, 1].map((k) => ({
    ...dressing(tent.x, tent.y + pivot, tent.z - k * crown),
    flat: true,
  }))
  add('trapeze', handBar, ropes, [18, 35, 64], [11, 23, 51])
  const q = {}
  return (time, eye) => {
    if (eye) {
      let x = eye.x - tent.x - common.x,
        z = eye.z - tent.z - common.z
      const visible = hypot(x, z) < 13.761 || (x > 9 && x < 43 && abs(z) < 13 && eye.y < 119)
      stage.hidden = !visible
      for (let o of ropes) o.hidden = !visible
      if (!visible) return
    }
    trapeze(time, q)
    ropes[0].tilt = q.left
    ropes[1].tilt = q.right
    return q
  }
}
