// Seven different chromed orreries over dark ceramic basins. The
// guide ring, orb and small orbiting porcelain balls are separate
// instances. The eight jets follow the trajectory of a water particle.
import { streets } from './lots.js'
import { orbits } from './almanac.js'
import { stone, slate, cream, gilt, amber } from './joiner.js'
const { sin, cos, PI, hypot } = Math
const k = PI * 2
const china = 0x0e696e,
  jade = 0x226563,
  pearl = 0xffe7c1,
  brass = 0xba8349,
  white = 0xffffff
export function jet(t) {
  // The large nozzles at the foot of the lamp are pitched 19.02
  // degrees up. The end lies in the basin, 138 mm below the surface.
  return [1.333 + 2.135 * t, 3.156 + 0.736 * t - 3.417 * t * t]
}
function bowl(f) {
  const n = f.near ? 80 : f.detail ? 48 : f.mid ? 32 : 16
  f.turned(
    0,
    0,
    0,
    [
      [0, 4.68],
      [0.193, 4.661, stone, 17],
      [0.268, 4.451, pearl, 17],
      [0.373, 4.417, slate, 17],
      [0.715, 4.331, white, -69],
      [0.796, 4.446, cream, 0],
      [0.861, 4.407, stone],
      [0.902, 3.989, pearl],
      [0.836, 3.951, slate],
      [0.613, 3.933, china, 69],
      [0.613, 0.02, china, 70],
    ],
    n,
  )
  if (!f.mid) return
  f.turned(
    0,
    0,
    0,
    [
      [0.266, 4.517],
      [0.311, 4.511, gilt, 1],
      [0.349, 4.46, slate, 7],
      [0.411, 4.439, gilt, 1],
      [0.435, 4.452, jade, 7],
    ],
    n,
  )
  for (let s = 0; s < 32; s++) {
    const a = (s * k) / 32
    const o = f.pivot(0, 0, 0, a)
    if (f.detail) f.beam([0, 0.909, 4.439], [0, 0.908, 3.976], 0.021, brass, 1)
    if (s % 2 === 1) {
      f.box(0, 0.568, 4.39, 0.323, 0.221, 0.137, slate, 7)
      f.wall(0, 0.514, 4.463, 0.25, 0.113, s % 4 === 1 ? cream : gilt, 3)
      if (f.detail)
        f.turned(
          0,
          0.863,
          4.216,
          [
            [0.0, 0.163],
            [0.039, 0.157, brass, 1],
            [0.058, 0.077, white, -7],
            [0.067, 0, gilt, 1],
          ],
          f.near ? 16 : 8,
        )
      if (s % 4 === 1) f.light(0, 0.577, 4.532, 1.716)
    }
    f.origin(...o)
  }
}
function spindle(f) {
  const n = f.detail ? 32 : f.mid ? 18 : 9
  const outline = [
    [0.473, 1.17],
    [0.758, 1.176, slate, 7],
    [0.793, 1.061, pearl],
    [0.93, 0.847, brass, 1],
    [0.96, 0.86, china, 7],
    [1.186, 0.779, jade, 7],
    [1.224, 0.74, gilt, 1],
    [1.317, 0.744, brass, 1],
    [1.4, 0.517, pearl, 17],
    [2.13, 0.347, white, -1],
    [2.396, 0.453, chrome, 1],
    [2.46, 0.419, brass, 1],
    [2.5, 0.636, jade, 7],
    [2.586, 0.611, gilt, 1],
    [2.833, 1.124, jade, 7],
    [2.899, 1.216, brass, 1],
    [3.059, 1.279, white, -7],
    [3.116, 1.188, gilt, 1],
    [3.202, 0.814, china, 7],
    [3.271, 0.547, slate, 7],
    [3.328, 0.411, china, 7],
    [3.418, 0.328, gilt, 1],
    [3.873, 0.188, jade, 7],
    [3.919, 0.316, brass, 1],
    [4.128, 0.218, gilt, 1],
    [4.7, 0.18, white, -7],
  ]
  f.turned(
    0,
    0,
    0,
    f.mid ? outline : outline.filter((_, i) => [0, 1, 2, 4, 8, 9, 13, 16, 19, 21, 23, 26].includes(i)),
    n,
  )
  if (!f.mid) return
  for (let j = 0; j < 8; j++) {
    const k = f.pivot(0, 0, 0, (j * PI) / 4)
    f.box(0, 3.083, 1.216, 0.164, 0.23, 0.293, brass, 1)
    if (f.detail) {
      f.beam([0, 1.19, 0.72], [0, 2.211, 0.368], 0.071, brass, 1)
      f.beam([0, 2.631, 0.423], [0, 3.224, 1.277], 0.079, brass, 1)
      f.arc(0, 3.154, 1.351, 0.05, 0.05, 0.041, 0.049, gilt, 1, 10, 0, 2 * PI)
      f.box(0, 1.064, 1.052, 0.164, 0.206, 0.129, slate, 7)
      f.wall(0, 1.049, 1.123, 0.14, 0.122, pearl, 3)
      f.light(0, 1.121, 1.15, 1.239)
      f.dome(0, 3.195, 0.866, 0.13, 0.311, cream, 3, 9, 3)
      f.light(0, 3.445, 0.842, 1.759)
    }
    f.origin(...k)
  }
}
const chrome = 0xd5d8cc
function springs(f) {
  const n = f.near ? 34 : f.detail ? 23 : f.mid ? 12 : 7
  for (let j = 0; j < 8; j++) {
    const o = f.pivot(0, 0, 0, (j * PI) / 4)
    const point = (t, a) => {
      const [r, h] = jet(t),
        dh = 0.736 - 6.834 * t
      const w = (0.062 - t * 0.026) * (1 + 0.048 * sin(t * 42))
      const v = (w * sin(a)) / hypot(dh, 2.135)
      return [cos(a) * w, h + v * 2.135, r - v * dh]
    }
    const sides = f.near ? 8 : f.detail ? 6 : 3
    for (let i = 0; i < n; i++)
      for (let l = 0; l < sides; l++) {
        const a = (k * l) / sides,
          b = (k * (l + 1)) / sides
        const t = i / n,
          u = (i + 1) / n
        f.quad(point(t, a), point(t, b), point(u, b), point(u, a), 0x9cd2d5, 71, 0.12, 0.549)
      }
    if (f.mid) {
      for (let i = -2; i <= 2; i++) {
        const z = 3.437 + 0.056 * i
        f.dome(
          0.098 * sin(i * 1.6),
          0.612,
          z,
          0.157 - 0.023 * Math.abs(i),
          i === 0 ? 0.159 : 0.073,
          0xd2ecde,
          71,
          7,
          2,
        )
      }
      if (f.detail) {
        f.light(0, 0.701, 3.381, 1.567, 0xa3fff7)
        for (let i = 0; i < 3; i++) {
          const r = i * 0.173 + 0.201
          f.turned(
            0,
            0.622,
            3.426,
            [
              [0, r],
              [0.016, r + 0.024, 0x76c7b8, 71],
              [0.008, r + 0.05, 0x89cbba, 71],
            ],
            18,
          )
        }
      }
    }
    f.origin(...o)
  }
}
function orb(f, r = 1, style = -72) {
  const n = f.detail ? 42 : f.mid ? 24 : 12
  const lat = f.detail ? 28 : f.mid ? 12 : 7
  const profile = []
  for (let j = 0; j <= lat; j++) {
    const a = (j / lat - 0.5) * PI
    profile.push([r * sin(a), r * cos(a), white, style])
  }
  f.turned(0, 0, 0, profile, n)
}
function calendar(f) {
  const segments = f.detail ? 64 : f.mid ? 40 : 16
  for (let r of [1.761, 2.112, 2.463]) {
    f.turned(
      0,
      0,
      0,
      [
        [0.063, r - 0.044],
        [0.071, r + 0.045, gilt, 1],
        [-0.056, r + 0.047, brass, 1],
        [-0.057, r - 0.044, gilt, 1],
        [0.063, r - 0.044, brass, 1],
      ],
      segments,
    )
  }
  const n = f.detail ? 48 : f.mid ? 12 : 4
  for (let j = 0; j < n; j++) {
    const old = f.pivot(0, 0, 0, (j * k) / n)
    if (j % (n / 4) === 0) {
      f.box(0, 0, 1.828, 0.099, 0.134, 1.253, brass, 1)
      f.box(0, 0, 2.456, 0.173, 0.152, 0.201, jade, 7)
      if (f.detail) f.box(0, 0, 2.565, 0.126, 0.096, 0.051, cream, 3)
    } else if (f.mid) f.box(0, 0, 2.465, 0.023, 0.156, 0.147, cream, 1)
    f.origin(...old)
  }
  f.arc(0, 0, -0.069, 1.277, 1.277, 0.157, 0.141, gilt, 1, segments, 0, k)
  const s = f.pivot(0, 0, 0, 1.416)
  f.arc(0, 0, -0.047, 1.159, 1.159, 0.073, 0.085, brass, 1, segments, 0, k)
  f.origin(...s)
  f.turned(
    0,
    0,
    0,
    [
      [1.152, 0.104],
      [1.49, 0.093, brass, 1],
      [1.68, 0.142, white, -7],
      [1.887, 0, gilt, 1],
    ],
    f.detail ? 12 : 6,
  )
  f.dome(0, 1.783, 0, 0.147, 0.186, amber, 3, 9, 3)
  f.light(0, 1.854, 0, 2.45)
}
export function orrery(add) {
  const c = streets().gardens
  orbits(c, 0)
  add('tazza', bowl, c.basins, [7, 23, 87, 362], [0, 0, 31, 179])
  add('bronze-fountain', spindle, c.basins, [17, 91, 377], [0, 27, 179])
  add('fountain-jets', springs, c.basins, [5, 16, 37, 84], [0, 0, 9, 41], { noCast: true })
  add('axis', calendar, c.dials, [20, 76, 307], [0, 23, 156])
  add('lamp-globe', (f) => orb(f, 1.087), c.globes, [23, 69, 366], [0, 21, 161], { active: true })
  add('lamp-moons', (f) => orb(f, 1, 3), c.satellites, [0, 7, 108], [0, 0, 52], { active: true })
  return (t) => orbits(c, t)
}
