import { acrobatView, angles, recital, replay, trapeze } from './trapeze.js'
import { common, roundabout, tau, wheel, cabinAt, cabinPoint, byGate } from './bearings.js'
const { min, max, exp, sin, cos, PI, hypot, tan, atan, atan2, round, floor } = Math
const clamp = (u, a, b) => min(b, max(a, u))
export const cabViews = ['Cabin', 'Window', 'Chase', 'Orbit', 'Overview']
export const ponyViews = ['Saddle', 'Sidecar', 'Centre', 'Canopy', 'Orbit']
const allRates = [[1, 3, 6], [1, 0.45, 1.25], replay]
export function rideTime(p, t, index = 0) {
  const ride = p.pastime?.fair
  if (ride?.ride === index) return ride.clock
  return p.takeTime !== undefined ? t : t + (p.fairOffset?.[index] || 0)
}
export function saveDial(p, c) {
  const offsets = (p.fairOffset ??= [0, 0, 0])
  offsets[c.ride] = (c.clock - p.now) % c.period
}
export function horsePhase(j) {
  return ((j % 14) * tau) / 14 + (j >= 14 ? tau / 28 : 0)
}
export function horseAt(t, j, out = {}) {
  const phase = horsePhase(j)
  const a = (t * tau) / roundabout.period + phase
  const r = j < 14 ? 5.913 : 4.307
  out.x = roundabout.x + r * sin(a)
  out.z = roundabout.z + r * cos(a)
  out.y =
    roundabout.y + 0.296 + (j < 14 ? 0.11 : 0) + 0.173 * sin(t * 2.248 + phase * 3 + (j >= 14 ? PI : 0))
  out.c = cos(a)
  out.s = sin(a)
  out.a = a
  return out
}
export function rideState(index, time, reduced = false) {
  const act = index === 2
  const spin = act ? recital : index ? roundabout.period : wheel.period
  const interval = index ? spin / 14 : spin / wheel.cars
  // Pick the closest arriving seat. A short advance/back-step brings
  // its sill level with the access ramp exactly as the player boards.
  const foot = index ? PI * 1.393 : 0
  const offset = (foot / tau) * spin
  const loading = act ? 0 : offset + round((time - offset) / interval) * interval
  const slot = act ? 0 : index ? (14 + (round((offset - loading) / interval) % 14)) % 14 : byGate(loading)
  const self = {
    clock: act ? time : loading,
    slot,
    ride: index,
    period: spin,
    loading,
    elapsed: 0,
    rate: 0,
    pan: 0,
    rise: 0,
    magnification: 1,
    scale: 1,
    view: 0,
    manual: 0,
    paused: reduced,
    hidden: false,
    reduced,
    views: act ? angles : index ? ponyViews : cabViews,
    get factor() {
      return allRates[index][self.rate]
    },
    get progress() {
      const u = (self.clock - loading) / spin
      return u - floor(u)
    },
    get carriage() {
      return act ? trapeze(self.clock) : index ? horseAt(self.clock, self.slot) : cabinAt(self.clock, self.slot)
    },
    toggle() {
      self.paused = !self.paused
    },
    gear() {
      self.rate = (self.rate + 1) % allRates[index].length
      self.paused = false
    },
    advance(dir) {
      const divided = ((self.clock - loading) * 4) / spin
      const dest = dir > 0 ? floor(divided + 0.084) + 1 : Math.ceil(divided - 0.084) - 1
      self.clock = loading + dest * spin * 0.25
    },
    select(i) {
      self.view = (i + self.views.length) % self.views.length
      self.center()
    },
    center() {
      self.pan = self.rise = 0
      self.scale = self.magnification = 1
      self.manual = 0
    },
    focus(d) {
      self.scale = clamp(self.scale * exp(d), 0.76, 3.2)
    },
    look(dx, dy) {
      self.pan += dx / self.magnification
      self.rise = clamp(self.rise + dy / self.magnification, -1.48, 1.48)
      self.manual = 3
    },
    tick(dt) {
      self.elapsed += dt
      if (!self.paused) self.clock += dt * self.factor
      self.manual = max(0, self.manual - dt)
      self.magnification += (self.scale - self.magnification) * (1 - exp(-dt * 14))
    },
  }
  return self
}
function carriageView(c, q) {
  const view = c.view
  const a = q.angle
  // True seated eye height and an unobstructed fore window. At the
  // crest the fields below the car are the subject of the photograph.
  const t = c.reduced ? 0 : c.clock
  const front = PI + 0.051 + 0.211 * sin(a)
  const base = 0.021 - 0.068 * (1 - cos(a))
  const drop = -0.051 - 0.218 * (1 - cos(a))
  if (view === 0)
    return {
      eye: cabinPoint(q, 0.028 + 0.148 * sin(a), -1.494, 0.397),
      yaw: front,
      pitch: base,
      roll: c.reduced ? 0 : -q.roll,
      fov: 74,
    }
  if (view === 1)
    return {
      eye: cabinPoint(q, -0.09 - 0.38 * sin(a), -1.266, 1.175),
      yaw: PI + 0.244 * sin(a) - 0.077,
      pitch: drop,
      roll: c.reduced ? 0 : -q.roll,
      fov: 65,
    }
  if (view === 2) {
    // Stay beyond the A frame and drive housings as the car crosses
    // bottom dead centre. Raise the lens just above the station roof.
    const dx = 6.139 * cos(a) + 2.871 * sin(a)
    const y = max(117.872, q.y + 0.419 + 3.051 * sin(a))
    return { eye: { x: q.x + dx, y, z: q.z + 12.141 }, target: cabinPoint(q, 0, -1.61, 0), fov: 48 }
  }
  if (view === 3) {
    const pan = 0.647 + 0.292 * sin(t * 0.0416)
    return {
      eye: {
        x: wheel.x - 52.628 * cos(pan),
        y: wheel.y + 13.432 + 10.726 * sin(t * 0.049),
        z: wheel.z + 34.284 + 26.013 * sin(pan),
      },
      target: { x: wheel.x + (q.x - wheel.x) * 0.289, y: wheel.y + (q.y - wheel.y) * 0.34, z: wheel.z },
      fov: 59,
    }
  }
  return {
    eye: { x: wheel.x + 20.274, y: wheel.y + 47.84, z: wheel.z - 37.229 },
    target: { x: wheel.x + 7.779, y: wheel.y - 9.76, z: wheel.z + 15.569 },
    fov: 64,
  }
}
function ponyView(c, q) {
  const a = q.a,
    t = c.reduced ? 0 : c.clock
  const point = (u, y, v) => ({ x: q.x + u * q.c + v * q.s, y: q.y + y, z: q.z + v * q.c - u * q.s })
  if (c.view === 0) return { eye: point(-0.128, 1.892, 0.074), yaw: PI * 0.692 - a, pitch: -0.197, fov: 74 }
  if (c.view === 1) return { eye: point(3.28, 1.567, 3.39), target: point(0.06, 1.29, 0), fov: 49 }
  if (c.view === 2) return { eye: point(-0.137, 1.547, -3.442), target: point(0, 1.082, 0), fov: 58 }
  if (c.view === 3)
    return {
      eye: { x: roundabout.x + 8.04, y: 126.763, z: roundabout.z + 11.36 },
      target: { x: roundabout.x - 2, y: 113.411, z: roundabout.z - 2 },
      fov: 58,
    }
  const pan = t * 0.194 + 0.262
  return {
    eye: { x: roundabout.x + 13.5 * sin(pan), y: 114.638, z: roundabout.z + 13.5 * cos(pan) },
    target: { x: roundabout.x, y: 113.82, z: roundabout.z },
    fov: 62,
  }
}
export function rideView(c, aspect) {
  const q = c.carriage
  const {
    eye: y,
    target,
    roll = 0,
    yaw = 0,
    pitch = 0,
    fov,
  } = c.ride === 2 ? acrobatView(c, q) : c.ride ? ponyView(c, q) : carriageView(c, q)
  const eye = { x: common.x + y.x, y: y.y, z: common.z + y.z }
  let turn = yaw,
    angle = pitch
  if (target) {
    const t = (target.x - y.x) / 15000
    const dx = sin(t) * (15000 - target.y)
    const dy = target.y - y.y + (15000 - target.y) * (1 - cos(t))
    const dz = target.z - y.z
    turn = atan2(dx, -dz)
    angle = atan2(dy, hypot(dx, dz))
  }
  const w = tan((fov * PI) / 360)
  const width = Math.max(1, 0.812 / max(0.41, aspect))
  return {
    eye,
    roll,
    pitch: clamp(angle + c.rise, -1.556, 1.556),
    yaw: turn + c.pan,
    fov: clamp((atan((w * width) / c.magnification) * 360) / PI, 18, 114),
  }
}
export function rideAngle(shot, eye, camera) {
  const { x, y, z } = shot.eye
  eye.set(x, y, z)
  camera.rotation.set(shot.pitch, -shot.yaw, shot.roll, 'YXZ')
  camera.fov = shot.fov
  camera.updateProjectionMatrix()
}
