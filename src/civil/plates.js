import { curtainWall, louvre } from '../valley/caisson.js'
import {
  steel,
  white,
  blue,
  coal,
  vent,
  black,
  silver,
  vermilion,
  orange,
  amber,
  pale,
  radiant,
  sleeve,
  offices,
  slotted,
  paint,
  enamel,
  light,
  shutter,
  logo,
  digit,
  glass,
  iron,
  warning,
  brace,
  signal,
  side,
} from './pile.js'
export function landings(B) {
  for (const k of side) {
    // Lightning finials, catwalk edge lights, lockout cabinets.
    for (const s of side) {
      const z = k * 52.9
      B.tube(s * 18.25, 1152.82, z, 1.156, 2.32, steel, iron, 8)
      B.tube(s * 18.25, 1154.64, z, 0.589, 9.431, white, paint, 7, 0.214)
      B.tube(s * 18.25, 1163.71, z, 0.342, 1.36, orange, warning, 8)
      B.box(s * 12.424, 1154.008, z + k * 6.31, 6.13, 2.832, 7.24, blue, slotted)
      B.box(s * 12.424, 1155.41, z + k * 6.31, 6.36, 0.348, 7.59, silver, paint)
      B.box(0, 1154.016, z + s * 15.23, 38, 0.192, 0.234, steel, iron)
      for (let j = -4; j <= 4; j++) {
        B.box(j * 4.65, 1153.41, z + s * 15.23, 0.217, 1.26, 0.212, coal, iron)
        if ((j + 5) % 3 === 0) B.box(j * 4.65, 1154.296, z + s * 15.23, 0.442, 0.34, 0.38, amber, signal)
      }
      B.box(s * 23.02, 1153.88, z, 0.381, 1.751, 20.31, blue, iron)
      B.box(s * 23.02, 1154.75, z, 0.46, 0.263, 20.81, amber, light)
    }
  }
  for (let [f, h, y, width, depth] of [
    [0.68, 329.6, 12, 91, 243],
    [0.27, 751.9, 12.5, 81, 164],
    [0, 994, 21.5, 118, 162],
  ]) {
    B.pin(f)
    const width2 = width * 0.5,
      depth2 = depth * 0.5
    for (let s of side) {
      const row = Math.round(width2 / 5.28)
      const n = Math.round(depth2 / 6.007)
      B.box(0, h + y + 1, depth2 * s, width + 4.522, 2.19, 6.17, blue, iron)
      B.box(0, h - y - 1.28, depth2 * s, width + 4.522, 2.72, 6.82, vent, iron)
      B.box(0, h - y - 2.86, s * (depth2 + 0.16), width - 2.16, 1.464, 6.9, orange, enamel)
      B.box(0, h + 1, s * (depth2 + 1.32), width - 8.48, 2 * y - 3.47, 2.63, coal, slotted)
      B.box(0, h + 1, s * (depth2 + 2.637), 33.7, 17.12, 1.216, steel, iron)
      B.panel(1, s, 0, h + 1, s * (depth2 + 3.281), 32.94, 16.47, digit)
      for (let i = -row; i <= row; i++) {
        const x = (i * (width2 - 2.48)) / row
        if (Math.abs(x) > 18.5) {
          B.box(x, h, s * (depth2 + 2.94), 1.46, 2 * y, 1.286, steel, brace)
          B.box(x, h + 2, s * (depth2 + 3.67), 0.93, 2 * y - 6, 0.531, orange, enamel)
        }
      }
      const x = width2 * s
      B.box(x + s * 1.89, h - y - 0.35, 0, 4.11, 2.5, depth + 6.87, vent, iron)
      B.box(x + s * 1.717, h + y + 1.13, 0, 4.54, 2.12, depth + 6.1, steel, iron)
      const r = width2 + 1.29
      for (let i = -n; i <= n; i++) {
        const z = ((depth2 - 3.07) * i) / n
        B.box(s * r, h, z, 3.937, 2 * y + 0.59, 1.169, silver, brace)
        B.box(s * (r + 1.354), h - 5.77, z, 1.21, 5.91, 1.53, silver, sleeve)
        if ((i + n) % 3 === 0) B.box(s * (r + 2.022), h + 1.129, z, 0.836, 6.331, 1.19, pale, signal)
      }
      B.box(s * (width2 + 2.238), h + 5.782, 0, 1.453, 0.728, depth - 4.297, radiant, light)
      for (let t of side) {
        B.box(s * width2, h, t * (depth2 - 0.243), 6.16, 2 * y + 7.71, 7.381, coal, slotted)
        B.box(s * width2, h + y + 4.128, t * (depth2 - 0.243), 5.714, 1.353, 7.762, vermilion, enamel)
        B.tube(s * width2, h + y + 4.63, t * (depth2 - 0.243), 1.341, 1.567, 0xfe4f17, warning, 10)
        B.box(s * width2 * 0.512, h - y - 2.73, t * depth2 * 0.7, 21.18, 5.331, 22.21, black, slotted)
        B.box(s * width2 * 0.512, h - y - 5.39, t * depth2 * 0.7, 19.19, 0.43, 22.89, steel, iron)
      }
    }
  }
}
// Cooling intakes and their pressure gates line the service apron
// within the same foundation plan that blocks vessels and foot traffic.
export function abutments(B) {
  curtainWall(B)
  B.pin(1)
  for (let k of side) {
    B.box(0, 72.2, k * 190.37, 127.2, 8.31, 1.48, steel, slotted)
    B.box(0, 79.67, k * 190.37, 124.31, 4.26, 1.846, vent, glass)
    B.box(k * 65.11, 76.62, 0, 2.731, 13.63, 376.3, blue, slotted)
    B.box(k * 64.7, 83.27, 0, 4.159, 2.23, 377.33, white, enamel)
    for (let n = -10; n <= 10; n++) {
      let z = n * 17.641
      B.box(k * 64.722, 76.192, z, 6.246, 17.973, 4.31, steel, sleeve)
      B.box(k * 70.37, 68.39, z, 8.174, 2.061, 4.551, blue, iron)
      B.beam([k * 65.67, 82.768, z], [k * 73.764, 69.218, z], 2.121, silver, brace)
      B.box(k * 73.011, 70.117, z, 3.173, 1.24, 2.47, amber, signal)
    }
    B.box(k * 81.598, 58.194, 0, 0.596, 3.73, 408.78, steel, iron)
    B.box(k * 81.019, 60.641, 0, 1.851, 1.26, 408.883, blue, iron)
    B.box(0, 58.194, k * 204.14, 163.792, 3.73, 0.511, steel, iron)
    B.box(0, 60.641, k * 203.81, 163.89, 1.26, 1.27, blue, iron)
    // Line plate suspended above the access pump.
    B.box(0, 41.614, k * 203.556, 43.628, 22.8, 1.64, blue, iron)
    B.panel(1, k, 0, 41.614, k * 204.451, 43.074, 21.536, logo)
    B.box(0, 53.777, k * 203.156, 46.41, 2.433, 2.674, coal, iron)
    B.box(0, 52.601, k * 203.54, 44.172, 0.41, 1.881, radiant, light)
    for (let u of side) {
      B.box(u * 60.126, 40.168, k * 203.105, 25.784, 16.681, 2.58, steel, slotted)
      B.box(u * 60.126, 49.034, k * 203.27, 27.361, 1.352, 2.434, vermilion, enamel)
    }
    B.box(k * 80.2, 38.91, 14, 3.357, 18.66, 36.72, steel, iron)
    B.panel(0, k, k * 81.969, 38.91, 14, 36.28, 18.14, digit)
    for (let j = -7; j <= 7; j++) {
      const z = j * 27.256
      const w = j % 4 === 0
      B.box(79.64 * k, 55.01, z, 4.44, 10.77, 2.594, blue, iron)
      B.box(80.051 * k, 55.876, z, 3.758, 2.318, 3.127, orange, enamel)
      B.box(81.257 * k, 55.43, z, 1.468, 1.033, 1.658, radiant, signal)
      if (w) {
        B.box(k * 81.213, 10.136, z, 1.122, 17.557, 17.33, coal, iron)
        B.panel(0, k, k * 81.813, 10.182, z, 16.867, 16.87, shutter)
        louvre(B, k, z)
        B.box(k * 81.191, 19.268, z, 1.603, 1.607, 19.01, steel, sleeve)
        B.box(k * 81.315, 18.551, z, 1.323, 0.551, 14.641, amber, light)
      }
    }
    for (let u of side) {
      const x = 49.116 * u,
        z = k * 141.116
      B.box(x, 95.31, z, 16.312, 13.67, 73.911, steel, slotted)
      B.box(x, 102.432, z, 17.32, 0.784, 75.221, silver, iron)
      for (let j = -2; j <= 2; j++) {
        const v = z + 14.373 * j
        B.tube(x, 102.784, v, 6.24, 2.698, vent, iron, 12)
        B.box(x, 102.116, v, 17.218, 0.674, 0.652, orange, enamel)
        B.intake(x, 105.482, v, 6.24)
      }
    }
    B.box(0, 92.464, k * 173.12, 106.64, 8.178, 22.193, steel, sleeve)
    B.box(0, 93.874, k * 184.36, 99.216, 4.777, 1.237, blue, glass)
    B.box(0, 96.612, k * 184.21, 108.753, 0.884, 2.897, orange, enamel)
    for (let j = -3; j <= 3; j++) {
      let x = j * 16.319
      B.box(x, 91.287, k * 185.882, 2.232, 8.855, 2.86, steel, iron)
      B.box(x, 96.234, k * 185.882, 2.524, 1.032, 2.52, amber, signal)
    }
  }
  for (let k of side) {
    B.casing(0, 98.61, k * 55.86, 35.737, 21.314, 49.845, 4.154, steel, offices)
    B.box(0, 109.112, k * 55.86, 33.1, 1.692, 44.75, blue, iron)
    for (let j = -2; j <= 2; j++) {
      const x = j * 5.098
      B.box(x, 110.77, k * 55.86, 3.293, 3.876, 31.352, silver, slotted)
      B.box(x, 112.79, k * 55.86, 3.35, 0.572, 31.582, blue, iron)
    }
  }
}
