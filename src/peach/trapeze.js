// The Violet Comet. An overhead winch brakes the empty bar. On the
// loaded swing the energy integral fixes both the release velocity
// and the spacing of the two bars. Position and velocity agree at
// both hand-offs, even if the time step skips past a release.
import { tent, tau } from './bearings.js'
const { sin, cos, sqrt, min, max, floor, abs } = Math
export const pivot = 10.334,
  cord = 4.106,
  harness = 1.031,
  halfBar = 0.628
const g = 9.737,
  arc = 1.188,
  angle = 0.669,
  lag = 0.26
const lean = lag * angle
const launch = sqrt(((2 * g) / cord) * (cos(angle) - cos(arc)))
const vx = (cord * cos(angle) + lag * harness * cos(lean)) * launch
const vy = (cord * sin(angle) + lag * harness * sin(lean)) * launch
export const air = (2 * vy) / g
export const crown = cord * sin(angle) + harness * sin(lean) + vx * air * 0.5
const height = pivot - cord * cos(angle) - harness * cos(lean)
const top = height + vy * air * 0.25
const smooth = (t) => t * t * (3 - 2 * t)
const saturate = (t) => min(1, max(0, t))
const ease = (x, a, b) => smooth(saturate((x - a) / (b - a)))
// Solve from outside dead-centre towards the first release. Interpolate
// the short table so a reversal of time retraces exactly the same arc.
function integrate() {
  const dt = 1 / 1800,
    accel = (x) => -(g / cord) * sin(x)
  let x = arc,
    v = 0
  const t = [x]
  while (x > -angle) {
    v += 0.5 * dt * accel(x)
    x += v * dt
    v += 0.5 * dt * accel(x)
    t.push(x)
  }
  let n = t.length - 2
  const seconds = (n + (t[n] + angle) / (t[n] - t[n + 1])) * dt
  function at(s) {
    const j = min(seconds, abs(s)) / dt
    const i = floor(j)
    return t[i] + (j - i) * (t[i + 1] - t[i])
  }
  return { seconds, at }
}
const swing = integrate()
export const stride = 2 * swing.seconds + air
export const recital = stride * 4
export const stunts = ['Somersault', 'Pike', 'Star jump', 'Barrel roll']
const gear = (t) => {
  // Brake with increasing tension, clear the acrobat, and retrieve
  // to the opposite side. The approach runs the same cam in reverse.
  const fade = 0.144
  const f = saturate(t / fade)
  const r = angle + launch * fade * (f - 0.5 * f * f)
  const run = ease(t, 0.092, 1.587)
  return r + (-0.347 - r) * run
}
export function trapeze(clock, q = {}) {
  const phase = clock + 0.5 * air
  const n = floor(phase / stride)
  const k = ((n % 4) + 4) % 4,
    sign = k % 2 ? -1 : 1
  const t = phase - n * stride
  const flight = t <= air
  let swingAngle, far
  let x,
    y,
    a,
    b,
    turn = 0,
    twist = 0,
    tuck = 0,
    split = 0,
    spread = 0,
    point = 0,
    lift = 0,
    open = 0
  if (flight) {
    const u = t / air
    const frame = t - 0.5 * air
    x = sign * vx * frame
    y = top - 0.5 * g * frame * frame
    a = gear(t)
    b = -gear(air - t)
    const inv = 1 - u
    // Match the swing at each end. The turn accelerates as the limbs
    // draw in, then opens out again in time for the next bar.
    const total = k === 0 ? -tau : k === 1 ? tau : 0
    const step = sign * (2 * lean + total + lag * launch * air)
    turn =
      -sign * (lean + lag * launch * t) +
      step * (k < 2 ? 0.41 * smooth(u) + 0.59 * (u - sin(tau * u) / tau) : smooth(u))
    const form = ease(min(u, inv), 0.028, 0.364)
    spread = form
    if (k === 0) tuck = form
    if (k === 1) {
      tuck = form * 0.915
      point = ease(min(u, inv), 0.202, 0.457)
    }
    if (k === 2) {
      split = form
      twist = -0.25 * tau * form
    }
    if (k === 3) {
      twist = tau * smooth(u)
      lift = form
    }
    open = ease(min(u, inv), 0.003, 0.304)
  } else {
    const u = t - air - swing.seconds
    const theta = swing.at(u),
      phi = lag * theta
    x = sign * (crown + cord * sin(theta) + harness * sin(phi))
    y = pivot - cord * cos(theta) - harness * cos(phi)
    a = gear(min(t, stride + air - t))
    b = theta
    turn = -sign * phi
    // The outside bar carries the legs into a long hollow shape.
    lift = 0
    const s = u / swing.seconds
    far = sign * (0.241 + 0.165 * cos(s * 3.38))
    swingAngle = sign * theta
  }
  q.x = x
  q.y = y
  q.height = tent.y + y
  q.left = sign > 0 ? a : -b
  q.right = sign > 0 ? b : -a
  q.sign = sign
  q.number = k
  q.clock = clock
  q.n = n
  q.u = flight ? t / air : 0
  q.flight = flight
  q.rotation = turn
  q.twist = twist
  q.tuck = tuck
  q.split = split
  q.spread = spread
  q.pike = point
  q.turn = lift
  q.open = open
  q.hollow = (far || 0) * ease(min(t - air, stride - t), 0, 0.477)
  q.angle = swingAngle || 0
  return q
}
export function grab(q, side) {
  const a = side > 0 ? q.right : q.left
  return { x: side * crown + cord * sin(a), y: pivot - cord * cos(a) }
}
export function arena(x, y, z) {
  return { x: tent.x + z, y: tent.y + y, z: tent.z - x }
}
export const angles = ['Ringside', 'Follow', 'Overhead', 'Net', 'Box']
export const replay = [1, 0.5, 0.25, 0.125]
export function acrobatView(c, q) {
  const t = c.reduced ? 0 : c.clock
  const x = q.x,
    y = q.y
  // One box with a fixed proscenium for reduced motion. The other
  // angles follow the turn from the jib, the grid, and the safety net.
  if (c.view === 1)
    return { eye: arena(x * 0.874, y - 0.243, 3.331), target: arena(x, y + 0.065, 0), fov: 48 }
  if (c.view === 2) return { eye: arena(x * 0.778, 9.846, 1.742), target: arena(x * 0.996, y, 0), fov: 55 }
  if (c.view === 3)
    return {
      eye: arena(x * 0.711 + 1.168 * sin(t * 0.767), 2.88, 2.658),
      target: arena(x, y + 0.061, 0),
      fov: 44,
    }
  if (c.view === 4)
    return { eye: arena(-0.397 * x, 3.826, -9.406), target: arena(0.463 * x, 6.63, 0.1), fov: 56 }
  return {
    eye: arena(0, 3.212, 9.706),
    target: arena(c.reduced ? 0 : 0.531 * x, 6.694, 0.0),
    fov: c.reduced ? 62 : 51,
  }
}
