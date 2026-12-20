// Low clearance beneath the Pilot Channel arches rules out a
// conventional tall radar mast. Two whistles, a lantern and the
// transponder are bolted to the crown of the main ventilator.
import { iron, slate, chalk, pale, gilt, cream, red } from './joiner.js'
import { halo, chrome, brass, black } from './shipwright.js'
import { gloss } from './saloon.js'
const { sin, cos, PI } = Math
const white = 0xffffff
const floor = 4.437
function whistle(f, x, y, z, r, length) {
  const n = f.detail ? 18 : 8
  const at = (i, t) => {
    const u = (i * 2 * PI) / n,
      v = r * (0.436 + 0.566 * t * t * t)
    return [x + v * cos(u), y + v * sin(u), z + t * length]
  }
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < n; i++) {
      f.quad(at(i, j / 4), at(i + 1, j / 4), at(i + 1, (j + 1) / 4), at(i, (j + 1) / 4), brass, 84, r, r)
    }
  f.arc(x, y, z + length, 0.965 * r, 0.965 * r, 0.019, 0.034, brass, 84, n, 0, 2 * PI)
  f.arc(x, y, z + length * 0.873, 0.0001, 0.0001, r * 0.823, 0.003, black, 1, n, 0, 2 * PI)
  f.beam([x, y - 0.227, z + 0.026], [x, y, z + 0.026], 0.051, brass, 1)
}
function pod(f, x, y, z) {
  // Two rubber sealing bands, orange service panel and a cradle.
  f.mould(x, y + 0.341, z, 0.751, 0.506, 1.531, 0.221, pale, 50, 3)
  f.box(x, y + 0.324, z, 0.77, 0.067, 1.533, slate, 1)
  for (let d of [-1, 1]) {
    const s = z + d * 0.488
    f.box(x, y + 0.168, s, 0.863, 0.13, 0.116, gloss, 7)
    f.box(x, y + 0.37, s, 0.769, 0.478, 0.089, 0x607174, 7)
    f.box(x, y + 0.103, s, 0.164, 0.207, 0.113, iron, 1)
    if (f.detail) f.box(x, y + 0.611, s, 0.159, 0.042, 0.161, iron, 1)
  }
  f.mould(x, y + 0.604, z, 0.359, 0.036, 0.451, 0.022, 0xd75819, 50, 1)
  if (f.detail) {
    f.patch(x, y + 0.627, z, 0.067, 0.293, chalk, 50)
    f.patch(x, y + 0.628, z, 0.227, 0.068, chalk, 50)
  }
}
export function skylights(f) {
  f.mould(0, floor + 0.137, 0, 1.967, 0.347, 8.593, 0.12, 0xdee1cd, 50, 2)
  f.box(0, floor + 0.3, 0, 2.011, 0.104, 8.631, gloss, 7)
  for (let sign of [-1, 1]) {
    const old = f.pivot(0, 0, 0, sign === 1 ? 0 : PI)
    f.box(0, floor + 0.42, 2.433, 1.744, 0.143, 3.474, 0x405752, 55)
    f.box(0, floor + 0.479, 2.433, 0.057, 0.052, 3.571, chrome, 1)
    for (let s of [-1, 1]) f.box(s * 0.867, floor + 0.444, 2.433, 0.069, 0.164, 3.576, brass, 1)
    for (let j = 0; j < 7; j++) {
      const z = 0.714 + j * 0.573
      f.box(0, floor + 0.501, z, 1.794, 0.06, 0.054, chrome, 1)
    }
    if (f.mid) {
      for (let d of [-1, 1]) pod(f, d * 1.677, floor, 2.716)
      f.turned(
        0,
        floor,
        4.737,
        [
          [0, 0.297],
          [0.109, 0.297, iron, 7],
          [0.177, 0.198, slate, 1],
          [0.511, 0.168, slate, 1],
          [0.573, 0.29, iron, 7],
          [0.669, 0.237, white, -50],
          [0.701, 0, white, -50],
        ],
        f.detail ? 14 : 8,
      )
      for (let s of [-1, 1]) {
        const x = s * 2.393
        f.box(x, floor + 0.064, 2.528, 0.056, 0.106, 5.056, pale, 50)
        if (f.detail) {
          for (let j = 0; j < 10; j++)
            f.box(s * 1.697, floor + 0.009, 0.193 + j * 0.517, 1.57, 0.018, 0.027, 0xe1c692, 7)
          f.box(s * 2.081, floor + 0.022, 2.589, 0.036, 0.052, 5.178, brass, 1)
          f.tube(s * 1.326, floor - 0.116, 4.239, 0.086, 0.434, iron, 1, 10, 0.068)
          halo(f, s * 1.326, floor + 0.297, 4.239, 0.149, cream, gloss)
        }
      }
    }
    const top = floor + 0.91
    f.mould(0, floor + 0.511, 0.295, 1.527, 0.391, 0.641, 0.072, pale, 50, 2)
    f.box(0, top, 0.306, 1.61, 0.093, 0.714, white, -50)
    if (f.mid) {
      for (let j = 0; j < 3; j++) f.box(0, floor + 0.409 + j * 0.077, 0.626, 1.365, 0.039, 0.033, slate, 1)
      whistle(f, 0.464, top + 0.219, 0.14, 0.123, 0.576)
    }
    f.origin(...old)
  }
  f.tube(0, floor + 0.892, 0, 0.107, 0.508, iron, 1, f.detail ? 16 : 6, 0.067)
  halo(f, 0, floor + 1.331, 0, 0.184, cream, gloss)
  if (f.detail) {
    f.box(0, floor + 1.213, 0, 1.519, 0.067, 0.066, gilt, 1)
    for (let s of [-1, 1]) {
      f.tube(s * 0.731, floor + 1.131, 0, 0.031, 0.581, gloss, 7, 8, 0.007)
      f.tube(s * 0.731, floor + 1.701, 0, 0.034, 0.058, red, 50, 8)
      f.cable([s * 0.731, floor + 1.164, 0], [0, floor + 0.921, 0.133], 0.098, 0.019, iron, 7, 8)
    }
  }
}
