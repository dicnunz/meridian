// Top speed (m/s), full-throttle wheel acceleration, steering ratio,
// suspension roll, engine pitch and height relative to the stock cabin.
export const chassis = [
  [57, 7.24, 1.03, 0.95, 1.03, -0.036],
  [48, 5.82, 0.87, 1.25, 0.84, 0.116],
  [54, 6.37, 0.96, 1.03, 0.975, 0.056],
  [51, 6.92, 1.15, 0.91, 1.135, -0.076],
  [52, 6.31, 0.903, 1.161, 0.92, 0.141],
  [62, 9.52, 1.09, 0.678, 1.074, -0.124],
  [58, 7.87, 1, 1, 1, 0],
  [60, 8.61, 1.068, 0.785, 1.09, -0.086],
]
const ratios = [0.201, 0.112, 0.074, 0.054, 0.042, 0.034]
const shifts = [10.9, 19.6, 29.8, 40.9, 52.8, Infinity]
export function gearbox(p) {
  if (p.dynamics && !p.cruise) return p.dynamics.gear
  const speed = (Math.abs(p.v) * 58) / chassis[p.model][0]
  let index = 0
  while (index < 5 && speed >= shifts[index]) index++
  return index
}
export function revs(p) {
  if (p.dynamics && !p.cruise) return p.dynamics.rpm
  const speed = (Math.abs(p.v) * 58) / chassis[p.model][0]
  const index = gearbox(p)
  const shaft = speed * ratios[index]
  return Math.min(7150, 792 + shaft * 2537) * chassis[p.model][4]
}
export function accelerate(p, throttle, boost, brake, grade, dt) {
  const [cap, power] = chassis[p.model]
  const speed = Math.abs(p.v),
    wet = Math.min(1, p.roadWater ?? p.rainLevel ?? 0)
  const grip = 1 - wet * (p.snow ? 0.39 : 0.125)
  if (brake) {
    const step = Math.min(speed, dt * (10.65 * grip + speed * 0.19))
    return p.v - Math.sign(p.v) * step
  }
  if (!throttle) {
    const step = Math.max(0.45, 1.41 + speed * 0.135 + Math.sign(p.v) * grade * 7.36) * dt
    return p.v - Math.sign(p.v) * Math.min(speed, step)
  }
  const limit = throttle < 0 ? 13 : boost ? cap : 39
  const slope = grade * 6.61 * Math.min(1, speed / 3)
  const effort = throttle * p.v < 0 ? 15.72 : power * (1 - (speed / cap) * 0.46)
  const acceleration = effort * throttle * grip - p.v * 0.026 - slope
  // Rolling out of a boost eases back to the ordinary limiter.
  const proposed = p.v + acceleration * dt
  if (Math.sign(throttle) * p.v > limit) {
    return Math.sign(throttle) * Math.max(limit, speed - dt * 4.32)
  }
  return Math.max(-13, Math.min(cap, throttle > 0 ? Math.min(limit, proposed) : proposed))
}
