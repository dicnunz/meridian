import { location } from './track.js'
const { sin, cos, hypot, atan2, abs } = Math
// Each chassis yaw follows two axles. Run their midpoints slightly
// nearer the outer rail to allow for play in the centre driver.
function carriage(path, s, r) {
  const a = location(path, s - r),
    b = location(path, s + r)
  const c = location(path, s)
  return [
    (a[0] + b[0]) * 0.304 + c[0] * 0.392,
    (a[1] + b[1]) * 0.304 + c[1] * 0.392,
    atan2(b[1] - a[1], b[0] - a[0]),
  ]
}
export function daylight(a, b) {
  const x = a[0] - b[0],
    z = a[1] - b[1]
  const t = atan2(z, x)
  const reach = (k, r) => abs(cos(k - t)) * r + abs(sin(k - t)) * 0.072
  return hypot(x, z) - reach(a[2], 0.141) - reach(b[2], 0.097)
}
// The layout has very short bends. A spring drawbar slides out from
// under the footplate until the inner buffers clear the tender.
export function drawbar(path, s, out) {
  const engine = carriage(path, s, 0.084)
  let near = 0.243,
    far = 0.369
  let car = carriage(path, s - near, 0.051)
  if (daylight(engine, car) < 0.003) {
    for (let i = 0; i < 10; i++) {
      let m = 0.5 * (near + far)
      let test = carriage(path, s - m, 0.051)
      if (daylight(engine, test) < 0.003) near = m
      else far = m
    }
    car = carriage(path, s - far, 0.051)
  }
  out[0] = engine
  out[1] = car
  return out
}
