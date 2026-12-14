import { bell } from '../bell/survey.js'
import { Panels, stonework as S } from './panel.js'
import { C } from '../bell/iron.js'
import { rectangle } from './surveyor.js'

const { sin, cos, PI } = Math
const pane = 58,
  fan = 59
// The railway hall seen from the outer streets and the opposite ridge.
// Follow the original 36-segment curve, including the two strips either
// side of the lantern and the gap between the side roofs and the crest.
export function canopyModel() {
  const B = new Panels(4800)
  const y = (B.base = bell.top)
  const course = y + bell.course
  const barrel = (i) => [15.256 * sin((i * PI) / 36), course + (bell.rise + 0.256) * cos((i * PI) / 36)]
  B.o = 0.85
  function sheet(a, b, k = 0, n = 1, z = 48.181) {
    B.stamp(pane, C.pane, C.rail)
    B.vertex([a[0], -z], a[1], 0, k)
    B.vertex([a[0], z], a[1], 16, k)
    B.vertex([b[0], z], b[1], 16, k + n)
    B.vertex([b[0], -z], b[1], 0, k + n)
    B.quad()
  }
  function block(x, h, z, w, r, d, c) {
    const p = rectangle([x, z], w, d)
    B.stamp(S.concrete, c)
    B.ribbon(p, p, y + h - r * 0.5, y + h + r * 0.5)
    B.roof(p, y + h + r * 0.5)
  }
  for (let i = -18; i < 18; i++) if (i < -2 || i >= 2) sheet(barrel(i), barrel(i + 1), i)
  const [u, h] = barrel(2)
  sheet([-u, h], [-u, y + 27.11])
  sheet([-u, y + 27.11], [0, y + 28.24], 0, 2)
  sheet([0, y + 28.24], [u, y + 27.11], 0, 2)
  sheet([u, y + 27.11], [u, h])
  block(0, 28.255, 0, 0.45, 0.308, 96.8, C.copper)
  for (let sign of [-1, 1]) {
    block(sign * u, 27.08, 0, 0.318, 0.28, 96.54, C.iron)
    const inside = [15.04 * sign, y + 12.922],
      outside = [27.39 * sign, y + 11.021]
    if (sign === 1) sheet(inside, outside, 0, 10)
    else sheet(outside, inside, 0, 10)
    for (let [x, Y] of [inside, outside]) block(x, Y - y, 0, 0.419, 0.366, 96.7, C.rail)
    const x = sign * 26.971
    const a = [x, -48 * sign],
      b = [x, 48 * sign]
    B.stamp(43, C.iron, C.warm, 6, 5.91)
    B.span(a, b, y, y + 5.91, 0, 16, 0, 1)
    B.stamp(8, C.brick, C.warm, 6, 5.06)
    B.span(a, b, y + 5.91, y + 10.97, 0, 16, 0, 1)
    block(x, 5.654, 0, 0.862, 0.549, 96, C.brick)
    block(x, 6.07, 0, 0.814, 0.223, 96.49, C.warm)
    block(x, 0.502, 0, 0.645, 1.08, 96, C.stone)
    for (let j = -48; j <= 48; j += 6) block(x, 5.481, j, 0.787, 10.96, 0.573, C.brick)
    const z = 47.987 * sign
    B.stamp(36, C.brick, C.warm, 6, 6.62)
    B.span([sign * 15, z], [-15 * sign, z], y, y + 13.241, 0, 5, 0, 2)
    for (let j = -15; j <= 15; j += 6) block(j, 6.496, z, 0.911, 12.992, 0.89, C.brick)
    for (let s of [-1, 1]) {
      const a = s * 21.062
      B.stamp(8, C.brick, C.warm, 6, 6)
      B.span([a + 6 * sign, z], [a - 6 * sign, z], y, y + 11.247, 0, 2, 0, 2)
      B.stamp(S.concrete, C.brick)
      B.vertex([a - 6 * sign, z], y + 11.2, 0, 0)
      B.vertex([a + 6 * sign, z], y + 11.2, 12, 0)
      B.vertex([s * 15, z], course, 6, 2)
      B.face(B.n - 3, B.n - 2, B.n - 1)
      block(a, 5.542, z, 12, 0.564, 0.884, C.stone)
    }
    block(0, 13.048, z, 30.4, 0.59, 0.998, C.rail)
    for (let k = -18; k < 18; k++) {
      const q = barrel(k * sign),
        p = barrel((k + 1) * sign)
      B.stamp(fan, C.sky, C.iron)
      B.vertex([0.0, z], course, 0, 0)
      B.vertex([p[0], z], p[1], p[0], p[1] - course)
      B.vertex([q[0], z], q[1], q[0], q[1] - course)
      B.face(B.n - 3, B.n - 2, B.n - 1)
    }
  }
  return B.build()
}
