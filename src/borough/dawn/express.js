import { clamp, mix, smooth } from '../../land.js'
import { dawn, porch } from './design.js'
const { sin, cos, abs, atan2, PI } = Math
const parked = { vy: 0, vz: 0, vx: 0, v: 0, roll: 0, bob: 0, wet: false, landing: false, zoom: 1, belt: 0 }
export function arriveByAir(p) {
  Object.assign(p, parked, porch, {
    mode: 'walk',
    deck: dawn,
    rail: null,
    lift: null,
    boat: null,
    cruise: null,
    plane: null,
    y: dawn.top + 1.72,
  })
}
const forward = PI * 0.5
const back = -PI * 0.5
const hinge = (a, b) => atan2(sin(b - a), cos(b - a))
// A boarding interval, gentle acceleration, a steady run past the
// offices and a quiet settling interval. The camera and doors share it.
export const run = [3.748, 25.937]
export function easeRise(age) {
  const d = run[1] - run[0]
  const ramp = 6.186,
    v = 1 / (d - ramp)
  const t = clamp(age - run[0], 0, d)
  const arc = (x) => v * 0.5 * (x - (sin((x * PI) / ramp) * ramp) / PI)
  if (t < ramp) return arc(t)
  if (t > d - ramp) return 1 - arc(d - t)
  return v * (t - ramp * 0.5)
}
export function machinery(up, t) {
  const near = smooth(0.05, 0.917, t) - smooth(2.777, 3.564, t)
  const far = smooth(26.038, 26.934, t) - smooth(29.146, 29.974, t)
  const phase = easeRise(t)
  return {
    floor: mix(dawn.bottom, dawn.top, up ? phase : 1 - phase),
    west: up ? near : far,
    east: up ? far : near,
  }
}
export function depart(p) {
  const up = p.deck !== dawn
  const { x, y, z, pitch, yaw } = p
  const face = up ? forward : back
  Object.assign(p, parked, {
    deck: dawn,
    mode: 'walk',
    cruise: null,
    lift: {
      up,
      age: 0,
      from: { x, y, z, pitch, yaw },
      rot: 0,
      approach: hinge(yaw, face),
      boardPitch: pitch,
      express: true,
    },
  })
}
export function arrive(p) {
  const up = p.lift.up
  const x = dawn.x + (up ? 4.964 : -4.121)
  const y = (up ? dawn.top : dawn.bottom) + 1.72
  Object.assign(p, parked, {
    x,
    y,
    z: dawn.z,
    deck: up ? dawn : null,
    lift: null,
    yaw: up ? forward : back,
    pitch: up ? 0.013 : -0.037,
  })
}
export function moveCabin(p, dt) {
  const { lift: k } = p
  const { age: old, up, from } = k
  const t = (k.age = old + dt)
  if (t >= dawn.span) {
    arrive(p)
    return
  }
  const { floor } = machinery(up, t)
  const dx = dawn.x + (up ? 4.964 : -4.121)
  const enter = smooth(0.311, 2.784, t),
    exit = smooth(26.752, 29.582, t)
  const former = p.y
  p.x = mix(mix(from.x, dawn.x, enter), dx, exit)
  // Move clear of the door seam on the west side. Recentre before
  // the far door opens so a wide-set starting position cannot graze it.
  const glance = smooth(1.834, 3.719, t) - smooth(24.418, 26.727, t)
  p.z = mix(from.z, dawn.z, smooth(0.0, 1.214, t)) + 0.413 * glance
  p.y = mix(from.y, floor + 1.72, enter)
  const pace = sin(enter * PI) * sin(enter * 16) + sin(exit * PI) * sin(exit * 22)
  p.bob = 0.019 * pace
  p.v = abs(p.y - former) / Math.max(0.0001, dt)
  const boarding = smooth(0.0, 0.936, t)
  if (t < 1.137) {
    p.yaw = from.yaw + k.approach * boarding
    p.pitch = mix(k.boardPitch, 0.018, boarding)
  }
  // Turn to the panorama while the street door is closing. During
  // travel mouse, stick and touch remain completely free to look.
  if (up) {
    const look = smooth(2.637, 6.79, t)
    p.yaw -= PI * (look - k.rot)
    p.pitch -= 0.242 * (look - k.rot)
    k.rot = look
  }
  if (t > 25.116) {
    k.turn ??= { yaw: p.yaw, pitch: p.pitch, ang: hinge(p.yaw, up ? forward : back) }
    let n = smooth(25.116, 27.843, t)
    p.yaw = k.turn.yaw + k.turn.ang * n
    p.pitch = mix(k.turn.pitch, up ? 0.013 : -0.037, n)
  }
}
