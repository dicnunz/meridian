import { panorama } from './cabinet.js'
import { Batch, solid } from './objects.js'
import { mesh } from './render.js'
import { info, decks } from './decks.js'
const bronze = 0xb37a53,
  cream = 0xd3d0c3,
  black = 0x27333b,
  light = 0xffdaa3,
  guide = 0x8ce1e2
export function elevator() {
  const mat = solid(),
    B = new Batch(true)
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
    car.visible = !!p.deck && p.deck.id !== 'helios' && !p.deck.observatory && !p.deck.suite
    if (!car.visible) return details(car, p)
    let a = info(p.deck)
    car.position.set(a.x, p.lift ? p.y - 1.72 : a.top, a.z)
    car.rotation.y = -p.deck.angle
    car.scale.z = p.deck.id === 'cassini' || p.deck.id === 'south' ? 15000 / (15000 - car.position.y) : 1
    details(car, p, p.deck, a)
  }
}
