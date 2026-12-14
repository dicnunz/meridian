// Challenge the manual flight limits from both sides of the axis and
// from between the roads, running the real controls and clearance aid.
import { setHeightMap, wrap, ground, hash, lane, X, Z, shift, rng } from '../src/land.js'
import { ports } from '../src/airroute.js'
import { rings, supportX, pillar } from '../src/viaduct.js'
import { minimumHeight, boardFloat, flyFloat } from '../src/flying.js'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const [source = '/tmp/heights', option = ''] = process.argv.slice(2)
setHeightMap(readFileSync(source))
const { sin, cos, atan2, hypot, abs, max, min, PI } = Math
const seed = rng(2281)
const random = (lo, hi) => lo + (hi - lo) * seed()
const count = option === '--full' ? 600 : 72
const dt = 1 / 60
let frames = 0,
  positions = 0,
  km = 0
const scores = new Map()
let failures = 0
function scenario(name, location, seconds, controls) {
  const [x, z, yaw, v = 87, h = 679, bank = 0] = location
  const p = { x: wrap(x), z, yaw, pitch: 0, now: 0, dist: 0 }
  // Start above the tallest local obstacle, including the high ranges.
  const start = Math.max(h, ground(x, z) + 46, minimumHeight(x, z) + 19)
  boardFloat(p, ports[0], { heading: yaw, v, h: start, power: 1, trim: start, bank })
  p.vx = v * sin(yaw)
  p.vz = -v * cos(yaw)
  let last = yaw,
    level = p.plane.h,
    count = 0
  const stats = scores.get(name) || {
    trials: 0,
    wall: 1e6,
    support: 1e6,
    land: 1e6,
    climb: 0,
    turn: 0,
    speed: 0,
  }
  stats.trials++
  function fail(tag, n, amount) {
    if (!count++ && failures++ < 16)
      console.log(
        'Violation',
        name,
        tag,
        Math.round(amount * 10) / 10,
        'start',
        location.map((k) => +k.toFixed(3)),
        'after',
        Math.round(n * dt),
        'at',
        [p.x, p.z, p.plane.h, p.heading, p.v, p.plane.bank].map((k) => +k.toFixed(3)),
      )
  }
  for (let n = 0; n < seconds / dt; n++) {
    p.now += dt
    const [f, s, r, b] = controls(p, n)
    flyFloat(p, dt, f, s, r, b)
    const yawRate = abs(atan2(sin(p.heading - last), cos(p.heading - last))) / dt
    const climb = abs(p.plane.h - level) / dt
    if (!Number.isFinite(p.x * p.y * p.z * p.v) || p.plane.h < 0) throw new Error('Numerical failure')
    stats.turn = max(stats.turn, yawRate)
    stats.climb = max(stats.climb, climb)
    stats.speed = max(stats.speed, p.v)
    if (yawRate > 1.32) fail('turn', n, yawRate)
    if (p.v > 101) fail('speed', n, p.v)
    if (climb > 40) fail('height jump', n, climb)
    last = p.heading
    level = p.plane.h
    if (!(n % 3)) {
      const groundY = ground(p.x, p.z)
      const clearance = p.plane.h - groundY
      const border = 50000 - abs(p.z)
      stats.wall = min(stats.wall, border)
      if (border < 176) fail('end wall', n, border)
      if (groundY > 1.4) {
        stats.land = min(stats.land, clearance)
        if (clearance < 8.54) fail('terrain', n, clearance)
      }
      for (const ring of rings) {
        const along = max(0, abs(ring - p.z) - 204.5)
        const cross = max(0, abs(p.x - supportX(Math.round(0.5 * (p.x / X - 0.5)))) - 82)
        const d = hypot(along, cross)
        if (d < stats.support) stats.support = d
        if (d < 21) fail('tower', n, d)
      }
      if (pillar(p.x, p.z, 14)) fail('pillar', n, 0)
      positions++
    }
    frames++
  }
  scores.set(name, stats)
  km += p.dist / 1000
}
const boost = () => [1, 0, 0, 1]
// Two near-column cuts where a usual bank would leave insufficient room.
for (const setup of [
  [-14378.813, -10679.371, 2.07, 76.823, 157.894],
  [18493.504, 35239.324, -0.181, 60.025, 360.144],
]) {
  scenario('close', setup, 14, (p) => [1, 0.64 * sin(0.163 * p.now + setup[2]), -1, 1])
}
scenario('ridge', [41129.268, 33365.676, 2.715, 86.402, 515], 15, boost)
const steep = [-45177.398, 32359.353, -2.16, 77.121, 189.015]
scenario('hillside', steep, 23, (p) => [1, 0.64 * sin(0.163 * p.now + steep[2]), -1, 1])
for (let n = 0; n < count; n++) {
  const d = n & 1 ? 1 : -1
  const a = (n % 4 === 0 ? 0 : random(-1.04, 1.04)) + (d === 1 ? PI : 0)
  const h = random(179, 915),
    v = random(48, 92)
  scenario('walls', [random(-42400, 42400), d * random(46330, 47700), a, v, max(460, h)], 73.3, boost)
  const k = n % 4
  const ring = rings[k]
  const x = supportX((n % 30) - 15)
  const angle = random(-PI, PI)
  const lateral = n < 32 ? 0 : random(-245, 245)
  const depth = random(1480, 2020)
  const line = [
    x - sin(angle) * depth + cos(angle) * lateral,
    ring + cos(angle) * depth + sin(angle) * lateral,
    angle,
    v,
    max(515, h),
  ]
  scenario('towers', line, 52, boost)
  const z = random(-45000, 45000),
    u = random(-46600, 46600)
  const height = max(45, ground(u, z) + 61, minimumHeight(u, z) + 38)
  scenario('local', [u, z, angle, v, height], 72, (p, i) => [1, 0.64 * sin(0.163 * p.now + angle), -1, 1])
  if (n % 3 === 0)
    scenario('bank', [x - 1872, ring, PI / 2, 92, 720], 54, (p, i) => [
      1,
      p.now > 13 ? 0.32 * sin(p.now) : 0,
      0,
      1,
    ])
}
console.log(Object.fromEntries(scores), { failures, km, positions, frames })
assert.equal(failures, 0)
