// The large shutters open onto the secondary streets. A narrow shop
// has a smaller service door. Sills take their levels from the paving.
import { set, course } from './materials.js'
import { panel } from '../counties/doors.js'
import { ground } from '../land.js'
const { floor, min, max } = Math
const side = [-1, 1]
const metal = 0x687579,
  zinc = 0xb3b9b2,
  tar = 0x2d3233,
  cream = 0xffeccf,
  brass = 0xa58357,
  brick = 0xaa6252,
  iron = 0x27373e,
  light = 0xffde9c
function backDoor(B, plan, x, y, wide, fine) {
  const { key, trim, sand } = plan
  const w = wide ? 3.697 : 1.147
  const h = wide ? 3.085 : 2.397
  const ceiling = y + h
  const colour = wide ? (key % 3 ? metal : trim) : trim
  if (!fine) {
    course(B, x, y + h * 0.5, 0.058, w + 0.354, h + 0.371, 0.064, tar)
    course(B, x, y + h * 0.5, 0.088, w, h, 0.036, colour, wide ? 14 : 51)
    course(B, x, y - 0.077, 0.242, w + 0.385, 0.214, 0.255, 0x918678, 61)
    for (let s of side) {
      course(B, x + s * (w * 0.5 + 0.076), y + h * 0.5, 0.137, 0.129, h + 0.139, 0.149, sand)
    }
    course(B, x, ceiling + 0.159, 0.224, w + 0.47, 0.219, 0.239, trim)
    course(B, x, ceiling + 0.337, 0.352, w + 0.639, 0.132, 0.361, iron)
    if (wide) course(B, x, y + 0.174, 0.138, w - 0.125, 0.331, 0.064, 0x3b4544)
    else course(B, x, y + 1.711, 0.141, w - 0.186, 0.718, 0.083, 0x1e2b2b, 12)
    return
  }
  if (wide) {
    for (let k = 0; k < 22; k++) {
      const a = y + 0.367 + k * 0.123
      course(B, x, a, 0.112, w, 0.027, 0.024, k % 5 ? metal : zinc, 14, false)
      course(B, x, a - 0.015, 0.108, w, 0.011, 0.022, iron, 14, false)
    }
    for (let s of side) {
      const t = x + s * 1.467
      B.box(t, y + 0.298, 0.145, 0.613, 0.067, 0.037, tar, 14)
      B.box(t, y + 0.285, 0.181, 0.411, 0.042, 0.124, zinc, 14)
      B.box(t, ceiling + 0.062, 0.381, 0.782, 0.112, 0.239, trim, 14)
      B.box(t, ceiling + 0.014, 0.421, 0.644, 0.047, 0.127, light, 68)
      for (let a of side)
        B.beam(
          [t + a * 0.194, ceiling + 0.12, 0.247],
          [t + a * 0.194, ceiling + 0.046, 0.382],
          0.041,
          metal,
          14,
        )
    }
  } else {
    for (let i = 0; i < 6; i++)
      B.box(x - 0.346 + i * 0.138, y + 0.758, 0.107, 0.116, 1.018, 0.052, trim, 51)
    B.box(x + 0.392, y + 1.053, 0.142, 0.136, 0.279, 0.061, iron, 14)
    B.box(x + 0.321, y + 1.037, 0.197, 0.212, 0.039, 0.096, brass, 14)
    for (let k = -1; k <= 1; k++) B.box(x + k * 0.247, y + 1.711, 0.166, 0.037, 0.795, 0.056, zinc, 14)
    panel(B, x - 0.067, y + 1.187, 0.142, 0.283, 0.136, cream, 563)
    B.box(x, ceiling + 0.253, 0.286, 0.462, 0.086, 0.264, trim, 14)
    B.box(x, ceiling + 0.191, 0.348, 0.296, 0.071, 0.084, light, 68)
  }
}
function bay(B, x, y, w, h, trim, sand, fine, key) {
  if (!fine) {
    course(B, x, y, 0.059, w + 0.141, h + 0.171, 0.062, trim)
    course(B, x, y, 0.103, w, h, 0.054, key % 5 ? 0x334447 : 0x4d524f, 12)
    course(B, x, y - h * 0.5 - 0.114, 0.261, w + 0.314, 0.165, 0.267, sand)
    course(B, x, y + h * 0.5 + 0.099, 0.197, w + 0.312, 0.169, 0.199, sand)
    course(B, x, y, 0.156, 0.053, h, 0.054, trim)
    course(B, x, y + h * 0.144, 0.157, w, 0.048, 0.062, trim)
  } else {
    for (let s of side) {
      course(B, x + s * w * 0.267, y, 0.138, 0.024, h, 0.047, trim)
      course(B, x + s * w * 0.451, y - h * 0.5 - 0.146, 0.173, 0.201, 0.307, 0.181, sand)
    }
    B.box(x, y + h * 0.41, 0.159, w, 0.029, 0.061, metal, 14)
    if (key % 4 === 1) {
      const frameY = y - h * 0.5 + 0.044
      B.box(x, frameY, 0.237, w, 0.256, 0.197, brick, 51)
      B.box(x, frameY + 0.144, 0.237, w + 0.073, 0.064, 0.226, sand, 61)
      B.box(x, frameY + 0.174, 0.238, w - 0.049, 0.047, 0.182, 0x3f5229, 8)
      for (let i = -4; i <= 4; i++) {
        const t = x + w * i * 0.104
        const u = frameY + 0.214 + 0.032 * Math.cos(key + i + 1)
        B.beam([t, frameY + 0.16, 0.188], [t + 0.036, u + 0.093, 0.276], 0.113, 0x4d6b34, 56)
        B.beam([t + 0.081, frameY + 0.16, 0.285], [t + 0.024, u + 0.033, 0.391], 0.092, 0x697e42, 56)
        if (i % 2) B.box(t, u + 0.122, 0.303, 0.077, 0.067, 0.064, i < 0 ? 0xedc970 : 0xbf5243, 56)
      }
    }
  }
}
export function receiving(B, p, fine) {
  const { x, y, z, a, b, w, d, h, short, key, trim, sand } = p
  B.x = x - b * d * 0.5
  B.z = z - a * d * 0.5
  B.y = y
  B.a = -a
  B.b = -b
  const level = (t) => ground(B.x + B.a * t, B.z - B.b * t) - B.y
  const s = key % 2 ? 1 : -1
  const base = min(0.836, level(0))
  if (!fine) {
    course(B, 0, base - 0.736, 0.064, w, 1.539, 0.083, 0x766e65, 58)
    course(B, 0, 3.941, 0.135, w + 0.116, 0.372, 0.148, trim)
    course(B, 0, 4.213, 0.232, w + 0.217, 0.147, 0.269, sand)
    for (let u of side) {
      course(B, u * (w * 0.5 - 0.272), h * 0.5 - 0.313, 0.12, 0.339, h + 0.673, 0.191, sand)
      const x0 = u * (w * 0.5 - 0.673)
      B.tube(x0, -0.918, 0.092, 0.066, h + 0.756, metal, 14, 6)
    }
  } else {
    for (let u of side) {
      const x0 = u * (w * 0.5 - 0.673)
      for (let k = 0.177; k < h - 0.369; k += 1.421) B.tube(x0, k, 0.092, 0.082, 0.049, zinc, 14, 7)
      for (let k = 0; k < 3; k++)
        course(B, u * (w * 0.5 - 0.264), 0.679 + k * 1.331, 0.151, 0.384, 0.071, 0.104, trim)
    }
    for (let e = 0, count = floor(w / 1.413); e < count; e++) {
      const t = w * ((e + 0.5) / count - 0.5)
      course(B, t, 4.114, 0.183, 0.311, 0.196, 0.113, sand)
    }
  }
  const main = short ? 1.436 * s : w * 0.219 * s
  backDoor(B, p, main, min(0.383, level(main) + 0.053), true, fine)
  const door = short ? -2.083 * s : -0.53 * s
  backDoor(B, p, door, min(0.742, level(door) + 0.067), false, fine)
  if (!short) {
    const t = -w * 0.284 * s,
      wide = w * 0.254
    bay(B, t, 2.38, wide, 1.263, trim, sand, fine, key)
    if (fine) {
      B.box(t, 1.073, 0.159, wide, 0.937, 0.143, tar, 14)
      for (let m = 0; m < 8; m++) course(B, t, 0.655 + m * 0.112, 0.256, wide - 0.051, 0.068, 0.121, metal)
    }
  }
  for (let v = 5.88, storey = 1; v < h; v += 3.43, storey++) {
    const n = short ? 3 : 5
    for (let k = 0; k < n; k++) {
      const t = ((k - (n - 1) * 0.5) * w * 0.873) / n
      bay(B, t, v, (w * 0.519) / n, 1.867, trim, sand, fine, key + 17 * k + storey)
    }
    if (!fine) course(B, 0, v - 1.061, 0.162, w, 0.093, 0.165, trim)
  }
  if (fine) {
    const t = short ? -3.764 * s : -w * 0.117 * s
    B.box(t, 1.516, 0.128, 0.512, 0.883, 0.261, metal, 14)
    B.box(t, 1.719, 0.268, 0.365, 0.228, 0.047, tar, 14)
    B.box(t, 1.719, 0.293, 0.268, 0.123, 0.021, 0xc1ccc1, 14)
    for (let u of side) {
      B.tube(t + 0.167 * u, -0.47, 0.067, 0.027, 1.586, metal, 14, 6)
      B.tube(t + 0.122 * u, 1.918, 0.049, 0.032, 1.851, metal, 14, 6)
    }
    B.box(t, 1.319, 0.279, 0.104, 0.177, 0.039, trim, 14)
    B.box(t, 1.34, 0.306, 0.053, 0.043, 0.018, brass, 14)
  }
  // Service ducts, louvres and short pipework on flat roofs.
  set(B, p)
  const u = s * w * 0.29
  if (!fine) {
    B.tube(u, h + 0.373, -1.884, 0.216, 0.936, zinc, 14, 9, 0.184)
    B.tube(u, h + 1.297, -1.884, 0.307, 0.186, metal, 14, 10, 0.242)
    B.box(u * 0.491, h + 0.496, -1.884, Math.abs(u), 0.391, 0.441, metal, 14)
    B.box(u, h + 0.467, -1.884, 0.468, 0.41, 0.444, metal, 14)
  } else {
    for (let k = -6; k <= 6; k++) B.box(k * 0.296, h + 0.887, -1.771, 0.144, 0.827, 0.091, tar, 14)
    for (let k = 1; k < 7; k++) B.box((u * k) / 7, h + 0.491, -1.884, 0.043, 0.452, 0.486, zinc, 14)
  }
}
