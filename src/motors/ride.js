// Suspension above the wheel plane. The floor and the dampers carry
// different parts of the car. High-frequency travel stays with the tyres,
// while long changes in grade and brake dive reach the driver's seat.
import { seatLoad } from './occupant.js'
const { abs, sin, cos, min, max, exp, ceil } = Math
const clamp = (v, a, b) => min(b, max(a, v))
const to = (x, y, w, dt) => x + (y - x) * (1 - exp(-w * dt))
export function ride(p, w, dt, softness) {
  const v = abs(p.v)
  const z = p.wheelTravel || 0
  const ground = w.rough
  const shaking = clamp(v * 0.21, 0, 1)
  const small = sin(z * 3.29 + 0.36 * sin(0.45 * z)) + 0.537 * cos(z * 5.153) + 0.254 * sin(z * 8.18)
  const shoulder = sin(z * 0.695 + sin(z * 0.321)) + 0.623 * sin(z * 1.174 - 0.328 * cos(z * 0.926))
  const bump = shaking * ((0.00094 + 0.0078 * ground) * small + 0.0167 * ground * shoulder)
  if (w.terrainY == null || abs(p.y - w.terrainY) > 1.86) {
    w.terrainY = p.y
    w.occupant.vy = w.occupant.lift = 0
    w.springSpeed = w.heave = 0
    w.bank = w.cross
    w.horizon = w.grade
    w.vertical = 0
  }
  const dy = p.y - w.terrainY
  w.terrainY = p.y
  const vertical = clamp(dy / max(dt, 0.0001), -21, 21)
  const target = bump - (0.013 * abs(w.ax * 0.058) * v) / (v + 3)
  // An integrator in the chassis rest frame avoids lagging a smooth
  // incline. Only the change in vertical speed excites the spring.
  const shove = clamp(w.vertical - vertical, -1.75, 1.75)
  w.vertical = vertical
  w.springSpeed += shove * 0.723
  const freq = 16.054 / softness
  const n = max(1, ceil(120 * dt - 0.000001)),
    h = dt / n
  for (let j = 0; j < n; j++) {
    w.springSpeed += (freq * freq * (target - w.heave) - 1.475 * freq * w.springSpeed) * h
    w.heave += h * w.springSpeed
    if (abs(w.heave) > 0.083) {
      w.heave = clamp(w.heave, -0.083, 0.083)
      w.springSpeed *= 0.41
    }
  }
  w.bank = to(w.bank, w.cross, 11.71 / softness, dt)
  w.horizon = to(w.horizon, w.grade, 13.77 / softness, dt)
  const pitch = clamp(w.pitch + 0.56 * (w.horizon - w.grade) + 0.168 * bump, -0.068, 0.067)
  const lean = clamp(w.lean + 0.56 * (w.bank - w.cross), -0.101, 0.101)
  // Keep the upper tread clear even under a combined turn and stop.
  const limit = min(1, 0.14 / (0.0001 + 1.38 * abs(pitch) + 0.8 * abs(lean) + max(0, -w.heave)))
  w.bodyPitch = pitch * limit
  w.bodyLean = lean * limit
  const last = w.heaveLoad || 0
  w.heaveLoad = w.heave * limit
  for (let j = 0; j < n; j++) seatLoad(w.occupant, last + ((j + 1) / n) * (w.heaveLoad - last), h)
}
