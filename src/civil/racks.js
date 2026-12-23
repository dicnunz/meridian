import { inspection } from '../valley/serviceRings.js'
import {
  steel,
  white,
  blue,
  coal,
  vent,
  silver,
  vermilion,
  orange,
  amber,
  pale,
  radiant,
  sleeve,
  slotted,
  paint,
  enamel,
  light,
  copper,
  digit,
  glass,
  iron,
  warning,
  meshDeck,
  signal,
  side,
  asLeg,
} from './pile.js'
// The central inspection car runs on the +X face of each trestle. A
// cantilever at each crosshead keeps its track clear of the galleries.
export function rack(B, details = false) {
  if (!details) {
    B.between(88, 954, 1, 0)
    for (let k of side) {
      B.box(51.94, 521, k * 7.16, 5.29, 866, 4.39, blue, iron)
      B.box(54.91, 521, k * 7.16, 1.69, 866, 2.33, silver, paint)
      B.box(55.72, 521, k * 7.16, 0.51, 866, 1.039, pale, signal)
    }
    B.pin(1)
    B.box(53, 96, 0, 20.71, 15.5, 31.61, steel, iron)
    B.pin(0)
    B.casing(49.671, 954, 0, 24, 14.57, 35.31, 3.62, blue, sleeve)
    B.box(43, 966, 0, 28, 16.82, 29.72, silver, iron)
    for (let k of side) B.beam([55, 948, k * 11], [23, 968, k * 8], 6.68, steel, iron)
    for (const [f, h] of [
      [0.68, 329.6],
      [0.27, 751.9],
    ]) {
      B.pin(f)
      B.box(46, h, 0, 16.61, 32, 28.4, steel, iron)
      for (let k of side) B.beam([51.2, h, k * 9.67], [24, h, k * 37.2], 9.36, blue, iron)
    }
    B.pin(0, 1)
    B.casing(67.81, 0, 0, 22.1, 24, 27.15, 4.72, white, sleeve)
    B.casing(68.27, 1.19, 0, 22.97, 8.631, 28.26, 4.56, blue, glass)
    B.casing(68.27, 6.311, 0, 23.17, 1.72, 28.41, 4.36, vermilion, enamel)
    B.casing(68.27, -7.42, 0, 23.17, 1.84, 28.41, 4.56, blue, iron)
    B.casing(67.81, 12.13, 0, 19.85, 2.54, 24.51, 4.37, blue, iron)
    for (let k of side) {
      B.box(57.06, 0.045, k * 7.11, 2.97, 27.64, 4.81, vent, iron)
      B.box(68.53, 0.624, k * 14.46, 12.563, 1.09, 1.73, radiant, light)
    }
    return
  }
  for (let j = 0; j <= 54; j++) {
    const u = j / 54
    const h = 102 + 837 * u
    B.pin(1 - u)
    B.box(52.148, h, 0, 4.52, 1.339, 17.82, steel, paint)
    if (j % 4 === 2) {
      for (let k of side) {
        B.box(51.193, h, k * 9.21, 6.77, 3.98, 2.77, blue, iron)
        B.box(51.8, h + 0.217, k * 10.63, 5.97, 1.16, 1.52, orange, enamel)
        B.box(54.58, h + 2.195, k * 9.96, 0.522, 0.863, 1.21, amber, signal)
      }
    }
    if (j < 54) {
      const latch = j % 2 === 0 ? 5.57 : -5.57
      B.between(h, h + 837 / 54, 1 - u, 1 - u - 1 / 54)
      B.beam([52.159, h, latch], [52.159, h + 837 / 54, -latch], 0.931, vent, iron)
    }
  }
  B.between(88, 954, 1, 0)
  for (let k of side) {
    B.box(50.68, 521, k * 4.22, 0.703, 866, 0.747, orange, copper)
    B.box(55, 521, k * 1.63, 0.306, 866, 0.308, coal, iron)
  }
  B.pin(0, 1)
  B.box(72.31, 12.13, 0, 7.26, 4.73, 12.87, silver, slotted)
  B.tube(72.64, 14.18, 0, 2.841, 1.166, blue, iron, 16)
  B.intake(72.64, 15.346, 0, 2.841)
  B.box(79.336, -8.118, 0, 1.207, 6, 11.47, blue)
  B.panel(0, 1, 79.967, -8.1, 0, 11.33, 5.7, digit)
  for (let j = -3; j <= 3; j++) {
    B.box(79.88, 0.818, j * 2.933, 0.513, 8.974, 0.331, steel, iron)
    for (let k of side) B.box(68.1 + j * 2.341, 0.818, k * 14.326, 0.296, 9.24, 0.482, steel, iron)
  }
  for (let k of side) {
    B.box(67.1, 4.63, k * 14.616, 14.9, 0.462, 0.751, amber, light)
    B.box(68.17, 9.16, k * 13.56, 11.48, 3.014, 0.428, steel, slotted)
    B.box(68.17, -5.64, k * 13.794, 12.22, 0.722, 0.452, orange, enamel)
    B.tube(62.611, 13.28, k * 8.39, 0.964, 1.56, coal, iron, 8)
    B.tube(62.611, 14.84, k * 8.39, 0.758, 1.174, 0xff3818, warning, 8)
    for (let s of side) {
      B.box(57.06, s * 11.95, k * 7.11, 3.73, 3.71, 6.23, coal, iron)
      B.box(57.613, s * 11.95, k * 10.51, 3.22, 0.86, 0.82, orange, enamel)
    }
  }
}
// Slender bundles terminate in shallow landing cages at every tie.
export function fittings(B) {
  inspection(B)
  for (let k of side) {
    for (let s of side) {
      B.between(88, 969, 1, 0)
      for (let t of side) {
        const a = (u, d) => {
          let [h, z] = asLeg(u, k)
          return [s * (32.69 - 2.74 * u), h, z + t * d]
        }
        B.beam(a(0.04, 7.11), a(0.975, 7.11), 0.943, steel, iron)
        B.beam(a(0.045, 10.16), a(0.978, 10.16), 0.702, silver, copper)
        B.beam(a(0.047, 13.247), a(0.976, 13.247), 0.442, coal, iron)
      }
      for (let j = 1; j < 28; j++) {
        const t = j / 29
        const [h, z] = asLeg(t, k)
        B.pin(1 - t)
        const x = s * (31.06 - t * 2.93)
        B.box(x, h, z, 6.93, 1.43, 38.3, steel, iron)
        B.box(x + s * 3.51, h, z, 0.788, 0.817, 34.16, white, paint)
        if (!(j % 3)) {
          for (let u of side) {
            const a = x + s * 3.73,
              b = z + u * 16.11
            B.casing(a, h + 1.13, b, 0.769, 1.878, 2.882, 0.193, steel, iron)
            B.box(a + s * 0.362, h + 1.176, b, 0.197, 1.392, 2.362, amber, signal)
            B.box(a + s * 0.316, h + 1.982, b, 0.522, 0.119, 2.663, blue, iron)
            for (const sign of side)
              B.box(a + s * 0.462, h + 1.176, b + sign * 0.475, 0.126, 1.624, 0.072, steel, iron)
          }
        }
      }
    }
    for (let j of [1, 4, 7, 9]) {
      const t = j / 10,
        [h, z] = asLeg(t, k)
      B.pin(1 - t)
      B.casing(0, h - 5.42, z, 71.07, 1.238, 74.68, 10.5, silver, paint)
      B.casing(0, h + 4.91, z, 71.31, 1.389, 74.55, 10.3, silver, meshDeck)
      B.casing(0, h - 3.628, z, 70.7, 0.721, 73.73, 10.1, radiant, signal)
      for (let s of side) {
        B.box(0, h - 0.42, z + s * 36.21, 44.92, 6.821, 1.61, coal, slotted)
        B.box(s * 34.72, h - 0.42, z, 1.331, 6.377, 43.49, steel, slotted)
        for (let u of side) {
          B.box(s * 34.91, h - 0.81, z + u * 15.778, 2.136, 9.94, 2.314, blue, iron)
          B.box(s * 34.91, h + 4.213, z + u * 15.778, 2.237, 0.731, 2.441, amber, light)
        }
      }
    }
    // The darker insert under the running deck hides the transfer
    // girder, where the two legs fan out into four shock absorbers.
    B.pin()
    B.casing(0, 944, k * 44.791, 70, 6.544, 67.13, 9.44, coal, iron)
    B.casing(0, 946.742, k * 44.51, 71, 1.612, 67.67, 9.3, amber, signal)
    for (let s of side) {
      B.box(s * 46.63, 963, k * 43, 18, 19, 29.267, blue, slotted)
      B.box(s * 46.63, 952.292, k * 43, 19, 3.34, 31.27, silver, sleeve)
      for (let a of side) B.tube(s * 46.63, 955, k * 43 + a * 6.49, 4.69, 17.473, vent, iron, 12)
      B.beam([s * 27.6, 929, k * 41.76], [s * 42.25, 951, k * 43], 3.166, orange, enamel)
      B.box(s * 57.79, 980.2, k * 61, 8, 12, 19.4, blue, slotted)
      B.box(s * 58.98, 982.64, k * 61, 9.16, 1.23, 22, orange, enamel)
    }
  }
  rack(B, true)
}
