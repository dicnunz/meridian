// Each quay has a fixed stone slip, a covered waiting platform,
// a jointed gangplate and a pair of sliding gates. Passenger signs
// use the same route names as the charts, deck and timetable.
import {
  lines,
  quayEdge as land,
  tideDeck as water,
  foot,
  pierEnd,
  swing,
  pierWidth,
  runway,
  platform,
} from './piers.js'
import { pose } from './lots.js'
import { boarding } from './crossing.js'
import { panel, postcodes } from './placards.js'
import { strip } from './diagram.js'
import { iron, gilt, cream, cedar, oiled, slate, chalk, pale } from './joiner.js'
import { halo, lifering } from './shipwright.js'
const { PI, sin, cos } = Math
const enamel = 0x103948,
  timber = 0x9c5a31,
  white = 0xffffff,
  flint = 0x786751,
  bar = 0xc39b62,
  quartz = 0xf9e8c5
const far = -pierEnd,
  back = -foot,
  mid = (far + back) * 0.5,
  depth = pierEnd - foot
function ramp(f) {
  const cuts = [
    [0, land],
    [-runway, land],
    [-foot, water],
  ]
  const a = swing
  const n = f.detail ? 9 : f.mid ? 4 : 2
  for (let i = 0; i < 2; i++) {
    const [u, h] = cuts[i],
      [v, k] = cuts[i + 1]
    const len = u - v
    f.quad([v, k, a], [u, h, a], [u, h, -a], [v, k, -a], 0xb5936d, 59, len, 2 * a)
    for (let sign of [-1, 1]) {
      const z = sign * a
      f.quad([u, -27, z], [v, -27, z], [v, k - 0.254, z], [u, h - 0.254, z], flint, 6, len, h + 27)
      f.quad([u, h - 0.255, z], [v, k - 0.255, z], [v, k, z], [u, h, z], pale, 17, len, 0.255)
      f.beam([u, h + 0.079, z], [v, k + 0.079, z], 0.152, enamel, 7)
      f.beam([u, h + 1.035, z], [v, k + 1.035, z], 0.076, timber, 54)
      if (f.mid) for (let d of [0.419, 0.696]) f.beam([u, h + d, z], [v, k + d, z], 0.032, bar, 1)
      const count = i === 0 ? 1 : n
      for (let j = 0; j <= count; j++) {
        if (i === 1 && j === 0) continue
        const x = u - (j * len) / count,
          y = platform(x)
        f.tube(x, y, z, 0.053, 1.048, enamel, 7, f.detail ? 10 : 4, 0.041)
        if (f.detail) {
          f.tube(x, y + 0.881, z, 0.071, 0.094, gilt, 84, 10)
          f.tube(x, y + 0.054, z, 0.094, 0.187, iron, 1, 8, 0.067)
        }
      }
      if (f.mid) {
        const outer = sign * (a - 0.254),
          inside = outer - sign * 0.097
        f.quad(
          [v, k + 0.008, outer],
          [u, h + 0.008, outer],
          [u, h + 0.008, inside],
          [v, k + 0.008, inside],
          0xfbd35e,
          50,
          len,
          0.097,
        )
      }
      if (f.detail)
        for (let j = 0; j < (i ? 32 : 4); j++) {
          const count = i ? 32 : 4,
            X = v + ((j + 0.5) * len) / count
          f.quad(
            [X - 0.023, platform(X - 0.023) + 0.007, sign * 1.245],
            [X + 0.023, platform(X + 0.023) + 0.007, sign * 1.245],
            [X + 0.023, platform(X + 0.023) + 0.007, 0],
            [X - 0.023, platform(X - 0.023) + 0.007, 0],
            0x715d48,
            78,
            0.046,
            1.245,
          )
        }
    }
  }
}
function masonry(f) {
  f.box(mid, water - 14.267, 0, depth - 0.025, 27.921, pierWidth * 2 - 0.217, 0x82755a, 6)
  f.box(mid, water - 0.263, 0, depth - 0.019, 0.233, pierWidth * 2 - 0.074, slate, 17)
  f.box(mid, water - 0.078, 0, depth, 0.156, pierWidth * 2, pale, 17, [0xc5b697, 59])
  if (f.mid) {
    f.box(far - 0.11, water - 0.816, 0, 0.235, 0.447, pierWidth * 2, iron, 1)
    for (let s of [-1, 1]) {
      for (let j = 0; j <= 4; j++) {
        let z = (1.586 + j * 1.557) * s
        f.mould(far - 0.147, water - 0.907, z, 0.239, 1.612, 0.364, 0.062, 0x201f23, 0, 2)
        if (f.detail)
          for (let y of [0.181, 1.105]) f.box(far - 0.153, water - y, z, 0.244, 0.132, 0.409, bar, 7)
      }
      f.box(far + 0.45, water + 0.009, s * 4.673, 0.32, 0.018, 6.976, 0xf1bd49, 50)
      f.box(far + 0.688, water + 0.008, s * 4.673, 0.047, 0.017, 6.976, 0x302c26, 50)
      f.patch(far + 0.482, water + 0.012, 0.543 * s, 0.454, 1.065, pale, 78)
    }
  }
  if (f.detail) {
    for (let i = 0; i < 13; i++) {
      const z = (i - 6) * 0.157
      f.patch(far + 0.531, water + 0.018, z, 0.359, 0.083, i % 2 ? bar : iron, 84)
    }
    for (let i = 0; i < 32; i++) {
      const z = (i - 15.5) * 0.501
      f.patch(mid, water + 0.006, z, depth - 0.112, 0.008, 0x785c49, 78)
    }
  }
}
function entrance(f, id) {
  const old = f.pivot(-0.418, land, 0, PI * 0.5)
  const g = swing
  for (let s of [-1, 1]) {
    let x = g * s
    f.tube(x, 0, 0, 0.1, 3.308, enamel, 7, f.detail ? 14 : 5)
    if (f.mid) {
      f.turned(
        x,
        0,
        0,
        [
          [0, 0.18],
          [0.12, 0.19, iron, 1],
          [0.193, 0.141, bar, 84],
          [0.527, 0.129, enamel, 7],
          [0.595, 0.096, bar, 84],
        ],
        f.detail ? 10 : 6,
      )
      halo(f, x, 3.258, 0, 0.157, quartz, enamel)
      f.beam([x, 2.278, 0], [s * 1.019, 3.027, 0], 0.073, enamel, 7)
      f.tube(x, 2.303, 0, 0.139, 0.114, gilt, 84, 9, 0.17)
      if (f.detail) {
        f.arc(s * 1.361, 2.857, 0, 0.137, 0.137, 0.033, 0.034, gilt, 84, 12, 0, 2 * PI)
        f.tube(x, 0.894, 0, 0.133, 0.037, bar, 84, 12)
      }
    }
  }
  f.mould(0, 3.067, 0, 3.075, 0.687, 0.18, 0.051, enamel, 7, 2)
  f.box(0, 3.413, 0, 3.182, 0.089, 0.337, bar, 84)
  if (f.mid) {
    panel(f, 64 + id, 0, 3.071, 0.097, 2.951, 0.588)
    const save = f.pivot(0, 0, 0, PI)
    panel(f, 64 + id, 0, 3.071, 0.097, 2.951, 0.588)
    f.origin(...save)
    f.arc(0, 3.421, -0.066, 1.483, 0.641, 0.079, 0.132, enamel, 7, f.detail ? 30 : 14)
    f.arc(0, 3.451, -0.071, 0.427, 0.241, 0.068, 0.161, gilt, 84, 12)
    for (let i = 1; i <= 9; i++) {
      const a = (i * PI) / 10
      f.beam(
        [0.463 * cos(a), 3.447 + 0.269 * sin(a), 0],
        [1.496 * cos(a), 3.424 + 0.661 * sin(a), 0],
        0.036,
        bar,
        84,
      )
    }
    const cap = f.pivot(0, 0, 0)
    f.box(0, 3.417, 0.283, 0.732, 0.269, 0.123, iron, 1)
    f.origin(...cap)
  }
  f.origin(...old)
}
function benchwork(f, s, id) {
  const old = f.pivot(-foot, water, 4.654 * s, -PI / 2)
  const len = 4.333
  f.box(0, 0.453, 0.643, len, 0.163, 0.671, timber, 54)
  f.box(0, 0.774, 0.357, len, 0.554, 0.115, cedar, 54)
  f.box(0, 1.041, 0.341, len, 0.083, 0.16, bar, 84)
  for (let i of [-1, 0, 1]) {
    const x = i * 1.81
    f.box(x, 0.201, 0.538, 0.097, 0.426, 0.381, iron, 7)
    if (f.detail) {
      f.box(x, 0.528, 0.711, 0.053, 0.448, 0.065, iron, 7)
      f.box(x, 0.748, 0.554, 0.073, 0.058, 0.492, timber, 54)
    }
  }
  if (f.detail) {
    for (let j = 0; j <= 3; j++)
      f.box(0, 0.547, 0.416 + j * 0.148, len - 0.04, 0.039, 0.121, j % 2 ? 0xb46d39 : 0xae5f2f, 54)
    for (let j = 0; j <= 3; j++)
      f.box(0, 0.622 + j * 0.117, 0.422, len - 0.04, 0.079, 0.031, j % 2 ? 0xbe7540 : 0xaa622d, 54)
    for (let j = -1; j <= 1; j++) f.box(j * 1.878, 0.758, 0.287, 0.06, 0.707, 0.072, enamel, 7)
    f.mould(0, 1.768, 0.211, 4.419, 0.973, 0.131, 0.058, enamel, 7, 2)
    strip(f, id, 0, 1.768, 0.287, 4.097)
    f.box(0, 2.279, 0.18, 4.412, 0.073, 0.647, bar, 84)
    f.box(0, 2.213, 0.397, 3.346, 0.057, 0.078, cream, 3)
  }
  f.origin(...old)
}
function roof(f, id) {
  const high = water + 3.178,
    size = 2.032
  for (let s of [-1, 1]) {
    for (let at of [2.011, 7.09]) {
      const z = at * s
      f.tube(back - 0.565, water, z, 0.09, 3.171, enamel, 7, f.detail ? 10 : 5, 0.079)
      f.beam([back - 0.565, high - 0.761, z], [far + 0.324, high + 0.248, z], 0.091, enamel, 7)
      f.beam([back - 0.565, high - 0.734, z], [back + 0.179, high + 0.27, z], 0.071, enamel, 7)
      if (f.mid) {
        f.tube(back - 0.565, water, z, 0.158, 0.238, bar, 1, 8, 0.119)
        f.tube(back - 0.565, water + 2.321, z, 0.143, 0.156, gilt, 84, 8)
        if (f.detail) {
          for (let j = 0; j < 3; j++) {
            f.arc(
              back - 1.031 - 0.711 * j,
              high - 0.315 + 0.216 * j,
              z - 0.034,
              0.206,
              0.206,
              0.035,
              0.068,
              bar,
              84,
              14,
              0,
              PI * 2,
            )
          }
        }
      }
    }
  }
  const n = f.detail ? 22 : f.mid ? 12 : 5
  let radius = 0.814
  const point = (i, z) => [mid + size * cos((i * PI) / n), high + radius * sin((i * PI) / n), z]
  for (let i = 0; i < n; i++) {
    const z = 8.522
    f.quad(point(i, z), point(i, -z), point(i + 1, -z), point(i + 1, z), 0xa9ced1, 61, 17.044, 7.362 / n)
  }
  for (let s of [-1, 1]) {
    f.box(mid + s * size, high, 0, 0.142, 0.239, 17.117, enamel, 7)
    f.box(mid + s * size, high + 0.147, 0, 0.194, 0.091, 17.13, bar, 84)
    if (f.mid) {
      f.box(mid + s * size, high - 0.15, 0, 0.16, 0.08, 17.058, white, -50)
      f.box(mid + s * size, high - 0.21, 0, 0.083, 0.061, 17.064, chalk, 50)
    }
  }
  if (!f.mid) return
  const count = f.detail ? 12 : 6
  for (let j = 0; j <= count; j++) {
    const z = 8.495 * ((2 * j) / count - 1)
    f.arc(
      mid,
      high,
      z - 0.032,
      size - 0.023,
      radius - 0.034,
      0.071,
      0.067,
      j === 0 || j === count ? bar : enamel,
      7,
      n,
    )
    if (j % 2 === 0 || j === count) {
      f.beam([mid - size, high, z], [mid + size, high, z], 0.067, enamel, 7)
      f.beam([mid, high, z], [mid, high + radius, z], 0.051, bar, 84)
    }
  }
  for (let s of [-1, 1]) {
    f.box(back - 0.193, water + 1.201, 4.651 * s, 0.09, 2.417, 4.863, enamel, 7)
    benchwork(f, s, id)
    for (let k of [2.83, 6.996]) {
      const x = mid - 0.43,
        z = s * k
      f.box(x, high - 0.17, z, 0.243, 0.31, 0.243, iron, 7)
      halo(f, x, high - 0.856, z, 0.299, cream, enamel)
    }
  }
  // The name blade hangs out over the last row of fenders.
  const save = f.pivot(far + 0.116, 0, 0, -PI / 2)
  f.mould(0, high - 0.309, 0.063, 3.806, 0.724, 0.157, 0.067, enamel, 7, 2)
  f.wall(0, high - 0.618, 0.152, 3.628, 0.617, white, -56, 1, 1)
  for (let s of [-1, 1]) {
    f.box(s * 1.423, high, 0.094, 0.057, 0.413, 0.057, gilt, 1)
    const x = s * 5.392
    f.box(x, high - 0.227, 0.055, 3.02, 0.571, 0.133, enamel, 7)
    panel(f, 64 + id, x, high - 0.227, 0.131, 2.884, 0.488)
  }
  f.origin(...save)
}
function rails(f) {
  for (let s of [-1, 1]) {
    const z = pierWidth * s
    for (let h of [0.26, 0.657, 1.044]) {
      const top = h > 1
      if (top || f.mid) {
        const d = top ? 0.071 : 0.041,
          c = top ? oiled : slate
        f.box(mid, water + h, z, depth, d, d, c, top ? 54 : 1)
        f.box(far + 0.077, water + h, s * 4.806, d, d, 6.864, c, top ? 54 : 1)
        f.box(back - 0.062, water + h, s * 4.918, d, d, 6.606, c, top ? 54 : 1)
      }
    }
    for (let i = 0; i <= 5; i++) {
      let v = s * (1.336 + i * 1.373)
      if (!f.mid && i && i < 5) continue
      f.tube(far + 0.077, water, v, 0.053, 1.084, enamel, 7, 6)
      if (f.mid) f.tube(far + 0.077, water + 1.051, v, 0.067, 0.099, gilt, 84, 6)
    }
    if (!f.mid) continue
    f.box(far + 0.154, water + 0.761, s * 1.328, 0.173, 1.428, 0.196, enamel, 7)
    f.box(far + 0.154, water + 1.502, s * 1.328, 0.205, 0.095, 0.214, gilt, 1)
    for (let i = 1; i < 3; i++) f.tube(mid + (i - 1.5) * 1.46, water, z, 0.047, 1.09, enamel, 7, 6)
    let old = f.pivot(far + 0.288, water, s * 6.591, PI / 2)
    lifering(f, 0, 0.555, 0, 0.377)
    f.origin(...old)
  }
}
function action(f) {
  const old = f.pivot(-0.418, land, 0, PI / 2)
  f.wall(0, 3.315, 0.358, 0.686, 0.198, white, 85, 1, 1)
  f.origin(...old)
  const u = far + 0.048
  for (let s of [-1, 1]) {
    const x = s * 0.642
    f.box(u, water + 0.584, x, 0.103, 0.689, 1.257, 0xf0c34b, 86)
    f.box(u, water + 1.004, x, 0.124, 0.084, 1.257, bar, 87)
    if (f.mid) {
      for (let j = -2; j <= 2; j++)
        f.box(u + 0.059, water + 0.58, x + j * 0.204, 0.013, 0.596, 0.061, iron, 86)
      f.box(u + 0.159, water + 1.682, s * 1.328, 0.14, 0.284, 0.147, white, 88)
      f.box(u + 0.159, water + 1.846, s * 1.328, 0.164, 0.068, 0.168, iron, 1)
    }
  }
}
export function terminals(add) {
  const gates = []
  for (let line of lines) {
    const actors = line.stops.map((o) => pose(o.x, 0, o.z, o.a, o.paint, postcodes.get(o.island)))
    add(
      'slip' + line.id,
      (f) => {
        ramp(f)
        masonry(f)
        entrance(f, line.id)
        roof(f, line.id)
        rails(f)
      },
      actors,
      [34, 128, 1266],
      [16, 73, 678],
    )
    for (let i = 0; i < actors.length; i++) gates.push({ ...actors[i], mark: line.stops[i] })
  }
  add('gate', action, gates, [34, 138], [16, 103], { active: true, envelope: 2.13 })
  return (t, boats) => {
    for (let g of gates) {
      const ship = boats[g.mark.id]
      g.flap = ship.port === g.mark ? ship.gate : 0
      g.phase = boarding(g.mark, t).wait
    }
  }
}
