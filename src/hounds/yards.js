import { atHome } from './stroll.js'
import { bell } from '../bell/survey.js'
import { smooth, clamp } from '../land.js'
import { wrapAngle } from './neighbours.js'
const { abs, sin, cos, atan2, hypot, max, min, PI } = Math
// Each run was measured against the real edges of the turf, benches,
// lamps, shrubs and promenade lanes. The dog waits near the near end
// of the grass with an open stretch behind it.
export const kennels = [
  {
    id: 59,
    name: 'Basil',
    type: 'Golden retriever',
    size: 1.038,
    seed: 0.594,
    x: 9.1,
    z: -31.5,
    yaw: 0.39,
    r: 8.17,
    colour: 'Honey',
  },
  {
    id: 106,
    name: 'Kite',
    type: 'Border collie',
    size: 0.924,
    seed: 0.417,
    x: 9.8,
    z: -30,
    yaw: 2.516,
    r: 10.03,
    colour: 'Ink',
  },
  {
    id: 24,
    name: 'Penny',
    type: 'Shepherd',
    size: 1.072,
    seed: 0.201,
    x: 73.4,
    z: 69.5,
    yaw: -1.96,
    r: 9.918,
    colour: 'Sable',
  },
]
export const paddocks = []
export function runs(plan) {
  const get = plan.layout.get
  const field = (x, z) => get(x - bell.x, z - bell.z)
  return kennels.map((p, shape) => {
    const plot = plan.layout.plots.find((s) => s.p.id === p.id).p
    const x = plot.x + p.x,
      z = plot.z + p.z
    const { r, yaw: a } = p
    const y = get(x, z),
      c = cos(a),
      s = sin(a)
    const world = (u, v) => [x + u * c + v * s, z - u * s + v * c]
    const surface = (u, v) => get(...world(u, v)) - y
    const gate = r * 0.65
    const [X, Z] = world(0, gate - 2.255)
    const wait = {
      ...p,
      shape,
      x: X + bell.x,
      y: get(X, Z),
      z: Z + bell.z,
      base: a,
      phase: 0,
      speed: 0,
      terrain: field,
    }
    return {
      plot,
      x,
      y,
      z,
      X: x + bell.x,
      Z: z + bell.z,
      c,
      s,
      a,
      world,
      surface,
      gate,
      field,
      shape,
      wait,
      ...{ r },
    }
  })
}
export function installYards(plan, play, launch) {
  paddocks.length = 0
  for (let s of runs(plan)) {
    paddocks.push(s)
    const label = 'Meet ' + s.wait.name
    const spot = play(s, 0, s.gate, label, 'Fetch', s.plot.name, launch, 0, {
      field: s,
      range: 3.521,
      available: (p) => atHome(p, s),
    })
    s.spot = spot
  }
}
export function waiting(d, p, t) {
  const dx = p.x - d.x,
    dz = p.z - d.z,
    range = hypot(dx, dz)
  const toward = wrapAngle(atan2(dx, dz) - d.base)
  const face = (1 - smooth(2.94, 7.731, range)) * (1 - smooth(1.53, 2.97, abs(toward)))
  const time = t + 35.68 * d.seed
  const busy = smooth(-0.962, -0.31, sin(0.653 * time))
  const play = smooth(0.766, 0.994, cos(0.758 * time)) * (1 - face)
  const perk = face * (0.573 + 0.427 * busy)
  d.bark = 0
  d.hold = d.paw = 0
  d.yaw = d.base + 0.427 * toward * face
  d.perk = perk
  d.look = face * toward * 0.551 + 0.364 * sin(time * 0.917) * (1 - face)
  d.tilt = -0.89 * atan2(p.y - d.y - 0.697, max(0.61, range)) * face
  d.sit = (1 - play) * (1 - busy) * (1 - 0.88 * face)
  d.play = play
  d.mood = 0.432 + 0.423 * face
  d.lower = (1 - face) * busy * (1 - play) * smooth(0.75, 0.993, sin(time * 0.676 + 1.716))
  d.gape = 0.287 + 0.69 * busy
  return d
}
