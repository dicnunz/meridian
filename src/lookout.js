import { panorama } from './cabinet.js'
import { Batch, solid } from './objects.js'
import { mesh } from './render.js'
import { info, decks } from './decks.js'
const bronze = 0xb37a53,
  cream = 0xd3d0c3,
  black = 0x27333b,
  light = 0xffdaa3,
  guide = 0x8ce1e2
// Both lifts face outwards. Their rails sit along the inboard opening so
// the city and sky are visible throughout a ride.
export function install(B, index) {
  const d = decks[index],
    a = info(d)
  const top = a.top - a.bottom,
    r = d.offset
  B.origin(a.x, a.bottom, a.z, -d.angle)
  B.box(0, -1, 0, 5.77, 2, 5.8, 0x575e5b)
  for (let k of [-1, 1]) {
    B.box(-1.62, top * 0.5, k * 2.21, 0.44, top + 10, 0.48, black, 15)
    B.box(-1.86, top * 0.5, k * 2.21, 0.13, top + 10, 0.38, bronze)
    B.box(-1.39, top * 0.5, k * 2.21, 0.062, top + 10, 0.092, guide, 7)
    B.box(-2.98, top - 0.62, k * 1.97, 3.51, 1.24, 0.18, cream)
    B.box(-2.98, top + 0.94, k * 1.97, 3.51, 0.107, 0.134, black)
    B.box(-3.67, top + 0.42, k * 1.97, 0.082, 1.04, 0.123, cream)
  }
  B.box(-3.02, top - 0.29, 0, 3.22, 0.58, 4.21, 0x63727c, 15)
  B.box(-1.7, top + 4.47, 0, 0.86, 1.09, 5.12, black)
  B.box(-1.71, top + 5.16, 0, 0.92, 0.37, 5.21, bronze)
  B.box(-1.75, 4.08, 0, 0.82, 1.17, 5.21, black)
  B.quad(
    [-1.33, 3.5, 2.21],
    [-1.33, 3.5, -2.21],
    [-1.33, 4.605, -2.21],
    [-1.33, 4.605, 2.21],
    0xffffff,
    index === 0 ? 23 : 27,
  )
  if (index === 0) {
    B.origin(d.origin, a.top, d.z, -d.angle)
    for (let j = 0; j < 72; j++) {
      let t = (j * Math.PI) / 36
      const point = (k, h, r = 36.73) => [r * Math.cos(k), h, r * Math.sin(k)]
      B.beam(point(t, 0.012, 36.88), point(t + Math.PI / 36, 0.012, 36.88), 0.19, cream)
      B.beam(point(t, -0.23, 37.09), point(t + Math.PI / 36, -0.23, 37.09), 0.11, guide, 7)
      if (j === 0 || j === 71) continue
      B.beam(point(t, 0.04), point(t, 1.13), 0.107, black)
      B.beam(point(t, 0.48), point(t + Math.PI / 36, 0.48), 0.032, black)
      B.beam(point(t, 1.14), point(t + Math.PI / 36, 1.14), 0.094, bronze)
      if (j % 3 === 0) {
        B.beam(point(t, 0.09, 33.48), point(t, 8.27, 33.48), 0.15, cream)
        B.beam(point(t, 4.54, 33.48), point(t, 4.54, 34.29), 0.11, light, 7)
      }
    }
    for (let side of [-1, 1]) {
      for (let h of [0.48, 1.14])
        B.beam(
          [36.59, h, side * 3.201],
          [36.59, h, side * 1.92],
          h === 0.48 ? 0.032 : 0.094,
          h === 0.48 ? black : bronze,
        )
      B.box(36.59, 0.61, 1.92 * side, 0.085, 1.16, 0.087, black)
    }
    for (let i = 0; i < 12; i++) {
      B.origin(d.origin, a.top, d.z, -(d.angle + (i * Math.PI) / 6))
      B.box(33.3, 1.79, 0, 0.17, 1.36, 3.17, black)
      B.quad(
        [33.42, 1.18, 1.43],
        [33.42, 1.18, -1.43],
        [33.42, 2.4, -1.43],
        [33.42, 2.4, 1.43],
        0xffffff,
        i % 3 ? 42 + (i % 5) : 23,
      )
      B.box(33.42, 2.55, 0, 0.41, 0.15, 3.28, bronze)
      B.box(33.59, 2.46, 0, 0.097, 0.053, 2.94, light, 7)
    }
  } else {
    B.origin(d.origin, a.top, d.z)
    for (let k of [-1, 1]) {
      for (let i = -4; i < 4; i++) {
        const x = i * 20 + 10
        if (k === 1) B.box(x, -0.116, 0, 20, 0.224, 16, 0x8c8981, 48)
        B.box(x, 0.009, k * 6.32, 20, 0.037, 0.085, bronze)
        B.box(x, 0.029, k * 1.63, 20, 0.042, 0.038, cream)
      }
      for (let n = -18; n <= 17; n++) {
        let x = n * 4 + 2
        if (k === -1 && Math.abs(x + 61) < 3) continue
        B.box(x, 0.079, k * 7.69, 4, 0.133, 0.26, black)
        B.box(x, 0.191, k * 7.69, 4, 0.061, 0.115, light, 7)
        B.box(x, 1.11, k * 7.69, 4, 0.098, 0.141, bronze)
        B.box(x, 0.64, k * 7.69, 4, 0.043, 0.046, black)
        B.box(x - 2, 0.55, k * 7.69, 0.091, 1.12, 0.099, cream)
        if (n % 5 === 0 && Math.abs(x) < 57) {
          B.box(x, 2.08, k * 7.69, 0.126, 4.22, 0.133, black)
          B.box(x, 4.18, k * 7.19, 0.133, 0.136, 1.08, black)
          B.box(x, 4.12, k * 6.75, 0.64, 0.116, 0.48, light, 7)
        }
      }
      B.box(70.44 * k, 0.61, 0, 0.18, 1.22, 15.6, black)
      B.box(70.44 * k, 1.27, 0, 0.23, 0.12, 15.6, bronze)
      B.box(70.56 * k, 2.9, 0, 0.38, 1.91, 7.77, black)
      B.quad(
        [70.32 * k, 2.01, -3.51 * k],
        [70.32 * k, 2.01, 3.51 * k],
        [70.32 * k, 3.766, 3.51 * k],
        [70.32 * k, 3.766, -3.51 * k],
        0xffffff,
        27,
      )
    }
  }
}
export function elevator() {
  const mat = solid(),
    B = new Batch()
  B.box(0, -0.29, 0, 3.42, 0.54, 3.97, black)
  B.box(0, -0.044, 0, 3.31, 0.081, 3.86, 0x8a674b, 1)
  B.box(0, 3.32, 0, 3.5, 0.49, 4.14, black)
  B.box(0, 3.07, 0, 3.3, 0.08, 3.81, cream, 14)
  B.box(0, 3.011, 0, 1.87, 0.05, 2.26, light, 7)
  for (let k of [-1, 1]) {
    B.box(0, 0.192, k * 1.92, 3.48, 0.48, 0.11, black)
    B.box(0, 0.44, k * 1.89, 3.46, 0.053, 0.15, guide, 7)
    B.box(0, 1.032, k * 1.81, 3.32, 0.068, 0.083, bronze)
    for (let j of [-1, 1]) {
      B.box(1.65 * j, 1.51, k * 1.91, 0.13, 3.08, 0.14, black)
      B.box(1.583 * j, 1.53, k * 1.83, 0.044, 3.07, 0.038, bronze)
    }
  }
  B.box(1.662, 0.19, 0, 0.11, 0.41, 3.88, black)
  B.box(1.611, 1.032, 0, 0.082, 0.067, 3.68, bronze)
  B.box(1.64, 0.411, 0, 0.146, 0.074, 3.81, 0x8a6648, 1)
  B.box(-1.61, 2.94, 0, 0.17, 0.22, 3.95, bronze)
  const details = panorama(B)
  const car = mesh(B.build(), mat)
  car.userData.always = true
  car.visible = false
  return (p) => {
    car.visible = !!p.deck && p.deck.id !== 'helios'
    if (!car.visible) return details(car, p)
    let a = info(p.deck)
    car.position.set(a.x, p.lift ? p.y - 1.72 : a.top, a.z)
    car.rotation.y = -p.deck.angle
    car.scale.z = p.deck.id === 'cassini' || p.deck.id === 'south' ? 15000 / (15000 - car.position.y) : 1
    details(car, p, p.deck, a)
  }
}
