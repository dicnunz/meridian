import { Batch } from './objects.js'
const tau = Math.PI * 2
const dark = 0x1c2931,
  brass = 0xd2a862,
  white = 0xd2d1bf,
  blue = 0x61959e,
  lamp = 0xffdd96
export const centerHeight = 4.54
// Keplerian speed ordering, using compressed periods and radii for the model.
export function circle(B, r, h, thickness, paint, m = 4, n = 96) {
  let at = (i) => [r * Math.cos((i * tau) / n), h, r * Math.sin((i * tau) / n)]
  for (let j = 0; j < n; j++) B.beam(at(j), at(j + 1), thickness, paint, m)
}
function sphere(B, x, y, z, r, squash, n, color, m = 0) {
  let bands = [0xd8c8b3, 0x9eaeb4, 0xc0b190, 0xe9d292, 0xb9885a, 0xcc9f68, 0xf9e4aa, 0xcaaa80]
  let loc = (i, j) => {
    const a = (i * tau) / n,
      b = (j * tau) / n - Math.PI * 0.5
    return [
      x + r * Math.sin(a) * Math.cos(b),
      y + r * Math.sin(b) * squash,
      z + r * Math.cos(a) * Math.cos(b),
    ]
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n / 2; j++) {
      let tint = color || bands[Math.floor(Math.abs(n * 0.25 - j) * 0.46) % 8]
      const v = (i * tau) / n
      B.quad(
        loc(i, j),
        loc(i + 1, j),
        loc(i + 1, j + 1),
        loc(i, j + 1),
        tint,
        m,
        1,
        1,
        0.91 + 0.12 * Math.sin(v - 0.72) + 0.13 * Math.sin((j * tau) / n - 1.57),
      )
    }
}
export function dais(B, sign) {
  B.origin(0, 0, 10.6)
  B.tube(0, 0.0, 0, 3.71, 0.169, dark, 0, 80)
  B.tube(0, 0.169, 0, 3.67, 0.062, lamp, 3, 80)
  B.tube(0, 0.231, 0, 3.67, 0.31, 0x96704c, 6, 80, 3.25)
  B.tube(0, 0.54, 0, 3.33, 0.06, brass, 4, 80)
  B.tube(0, 0.601, 0, 3.26, 0.015, dark, 0, 80)
  for (let r of [1.2, 1.3, 1.46, 1.91, 2.61, 2.81, 3.15])
    circle(B, r, 0.625, 0.028, r < 1.5 ? lamp : brass, r < 1.5 ? 3 : 4)
  B.tube(0, 0.62, 0, 1.07, 0.366, brass, 4, 28, 0.61)
  B.tube(0, 0.985, 0, 0.52, 2.11, dark, 0, 20, 0.19)
  B.tube(0, 1.42, 0, 0.501, 0.081, lamp, 3, 16)
  for (let j = 0; j < 96; j++) {
    let a = (j * tau) / 96
    let at = (r, y) => [Math.cos(a) * r, y, Math.sin(a) * r]
    B.beam(at(j % 4 ? 2.97 : 2.84, 0.628), at(3.11, 0.628), j % 4 ? 0.018 : 0.034, brass, 4)
  }
  for (let a of [0, Math.PI]) {
    B.origin(0, 0, 10.6, a)
    B.box(0, 0.76, 3.32, 2.37, 0.47, 0.41, dark)
    sign(B, 0, 1.22, 3.61, 1.98, 6)
  }
  // Great circle in a polar plane with a larger index every fifteen degrees.
  B.origin(0, 0, 10.6, 0.56)
  const arc = (i, r) => [r * Math.cos((i * tau) / 120), centerHeight + r * Math.sin((i * tau) / 120), 0]
  for (let j = 0; j < 120; j++) {
    B.beam(arc(j, 3.87), arc(j + 1, 3.87), 0.116, brass, 4)
    B.beam(arc(j, 3.77), arc(j + 1, 3.77), 0.042, white)
    B.beam(
      arc(j, 3.79),
      arc(j, j % 5 ? 3.702 : 3.598),
      j % 5 ? 0.024 : 0.047,
      j % 5 ? white : lamp,
      j % 5 ? 0 : 3,
    )
  }
  B.origin(0, 0, 0)
}
function planet() {
  const b = new Batch()
  sphere(b, 0, 0, 0, 1.355, 0.91, 68, null, 8)
  for (let j = 0; j < 19; j++) {
    let r = 1.654 + j * 0.068
    if (j === 13 || j === 4 || j === 3) continue
    let tint = j % 7 === 0 ? lamp : j % 3 === 0 ? white : brass
    circle(b, r, 0, j === 18 ? 0.018 : 0.051, tint, j % 7 ? 4 : 3)
  }
  return b.build()
}
export function orrery(draw, mat) {
  const pieces = [draw(planet(), mat)]
  for (let i = 0; i < 3; i++) {
    let b = new Batch()
    const radius = 3.033 + i * 0.222
    const r = [0.122, 0.215, 0.162][i]
    circle(b, radius, 0, 0.019, brass)
    b.tube(radius, -0.136, 0, 0.041, 0.27, brass, 4, 10)
    sphere(b, radius, 0, 0, r, 1, 18, [white, 0xe7ad56, blue][i], 8)
    pieces.push(draw(b.build(), mat))
  }
  for (let obj of pieces) obj.position.set(0, centerHeight, 10.6)
  return (t, visible) => {
    for (let i = 0; i < pieces.length; i++) {
      pieces[i].visible = visible
      if (!visible) continue
      let rate = [0.079, 0.37, 0.212, 0.126][i]
      let pitch = [-0.26, 0.11, 0.517, -0.61][i]
      let tilt = [-0.427, -0.35, -0.56, 0.23][i]
      pieces[i].rotation.set(pitch, rate * t + 1.68 * i, tilt, 'ZXY')
    }
  }
}
