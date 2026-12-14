// Local coordinates from each pontoon. A pilot at the controls looks
// along the length of the jetty towards open water.
import { piers, wrap, clamp, smooth } from './land.js'

export const eyeHeight = 2.258
export const ports = piers.map((d, index) => {
  const point = (forward, right) => ({
    x: d.x + forward * d.u - right * d.v,
    z: d.z + forward * d.v + right * d.u,
  })
  const position = point(41.63, 22.73)
  const field = index ? 'Aurora' : 'Haven'
  const entry = point(34.003, 19.128)
  const pin = {
    ...entry,
    yaw: d.yaw + 0.418,
    pitch: 0.003,
    name: field + ' Air Dock',
    kind: 'Floatplane',
    air: index,
  }
  return { index, d, field, ...position, pin, point, yaw: d.yaw }
})
export const airPins = ports.map((q) => q.pin)
export function atFloat(p) {
  if (
    p.mode !== 'walk' ||
    p.deck ||
    p.cafeSeat ||
    p.derby ||
    p.lift ||
    p.match ||
    p.bike ||
    p.pod ||
    p.wet ||
    p.y > 4
  )
    return null
  for (const q of ports) {
    const a = p.x - q.d.x,
      b = p.z - q.d.z
    const u = a * q.d.u + b * q.d.v,
      v = b * q.d.u - a * q.d.v
    if (u > 31.86 && u < 45.42 && v > 16.394 && v < 26.84) return q
  }
}
const { sin, cos, PI, atan2, hypot, tanh, sqrt, min, max } = Math
const tau = PI * 2
const courses = [
  { run: 5524, radius: 711, bend: -428, peak: 527, dir: 1, pace: 68 },
  { run: 4632, radius: 677, bend: 332, peak: 436, dir: -1, pace: 64 },
]
for (const f of courses) {
  // The 90 degree turn followed by 270 in the opposite direction
  // rolls out on the reciprocal of the takeoff heading.
  f.first = f.run + (f.radius * PI) / 2
  f.final = f.run + f.radius * tau
  f.end = 2 * f.run + f.radius * (tau + 2)
}
export function courseLength(port) {
  return courses[port].end
}
function path(port, t) {
  const { run, radius, peak, bend, dir, first, final, end } = courses[port]
  let s = t,
    w = 0
  if (t <= run) {
    const u = clamp((t - 748) / (run - 893))
    w = bend * sin(u * PI) ** 3
  } else if (t < first) {
    const a = (t - run) / radius
    s = run + radius * sin(a)
    w = dir * radius * (1 - cos(a))
  } else if (t < final) {
    const a = (t - first) / radius
    s = run + radius * (2 - cos(a))
    w = dir * radius * (1 + sin(a))
  } else s = end - t
  const dist = max(0, min(t - 157, end - t - 216))
  // Flatten the profile over the water at both ends and flatten again
  // near the summit so vertical velocity doesn't jump on the reversal.
  const climb = (dist * dist) / (dist + 148)
  const depth = peak * tanh(climb / (port ? 3470 : 4240))
  const rounding = smooth(run - 840, run + 100, min(t, end - t))
  const h = depth + (peak * 0.914 - depth) * rounding
  return { s, w, h }
}
function orientation(port, t) {
  const a = path(port, t - 0.47),
    b = path(port, t + 0.47)
  return atan2(b.w - a.w, b.s - a.s)
}
export function sampleAirway(port, t) {
  const course = courses[port],
    dock = ports[port]
  const { end, pace } = course
  t = clamp(t, 0, end)
  const p = path(port, t)
  const a = path(port, t - 0.21),
    b = path(port, t + 0.21)
  const heading = atan2(b.w - a.w, b.s - a.s)
  const length = hypot(b.w - a.w, b.s - a.s)
  const climb = (b.h - a.h) / length
  const metric = length / 0.42
  const remain = end - t
  const groundRun = sqrt(6.93 * t)
  const departure = 36.1 + (pace - 36.1) * smooth(137, 1257, t)
  const approach = 31.75 + (pace - 31.75) * smooth(237, 2169, remain)
  const v = min(groundRun, departure, approach, sqrt(5.01 * remain))
  const lead = 61.6
  const turn = orientation(port, t + lead) - orientation(port, t - lead)
  const curvature = atan2(sin(turn), cos(turn)) / (2 * lead * metric)
  const yaw = dock.yaw + heading
  const x = dock.x + dock.d.u * p.s - dock.d.v * p.w
  const z = dock.z + dock.d.v * p.s + dock.d.u * p.w
  const rise = smooth(16, 142, t) * (1 - smooth(254, 460, t))
  const flare = (1 - smooth(61, 324, remain)) * smooth(2, 94, remain)
  const pitch = Math.atan(climb) + 0.037 * smooth(1, 21, v) + rise * 0.088 + flare * 0.127
  const gravity = apparentGravity(v * sin(yaw), p.h)
  const roll = -Math.atan((v * v * curvature) / gravity)
  return {
    x: wrap(x),
    z,
    h: p.h,
    v,
    yaw,
    roll,
    pitch,
    climb: v * climb,
    metric,
    remain,
    power: clamp(
      0.849 -
        0.19 * smooth(287, 1153, t) -
        0.35 * (1 - smooth(240, 2437, remain)) -
        0.31 * (1 - smooth(67, 302, remain)),
    ),
  }
}
export function advanceCourse(port, t, dt) {
  // The first metres use a constant-acceleration solution from rest.
  // A midpoint integration carries speed through the lake detour.
  const end = courseLength(port)
  if (t < 83) return (sqrt((2 * t) / 3.465) + dt) ** 2 * 1.7325
  if (end - t < 93) return end - max(0, sqrt((2 * (end - t)) / 2.505) - dt) ** 2 * 1.2525
  const a = sampleAirway(port, t)
  const b = sampleAirway(port, t + (dt * 0.5 * a.v) / a.metric)
  return min(end, t + (dt * b.v) / b.metric)
}
// The apparent load at the wing varies with the aircraft's speed
// around the drum, as well as the distance from the axis.
export function apparentGravity(east, height) {
  const r = 15000 - height
  return (sqrt(9.81 / 15000) * r + east) ** 2 / r
}
// The numerical path parameter is close to, but a little shorter than,
// the travelled distance through bends. Integrate the same Jacobian used
// for flight speed and interpolate it for the chart and the HUD.
const odometers = []
export function distanceLeft(port, progress = 0) {
  const bins = 1024,
    end = courseLength(port),
    step = end / bins
  let values = odometers[port]
  if (!values) {
    values = odometers[port] = new Float64Array(bins + 1)
    for (let i = bins - 1; i >= 0; i--)
      values[i] = values[i + 1] + step * sampleAirway(port, step * (i + 0.5)).metric
  }
  const u = clamp(progress / step, 0, bins)
  const k = Math.min(bins - 1, Math.floor(u))
  return values[k] + (values[k + 1] - values[k]) * (u - k)
}
