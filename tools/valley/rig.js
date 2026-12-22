// Measure positions and projected tyre clearance through a real pull-away,
// a crest, an abrupt hairpin and a reverse into a confined parking space.
import assert from 'node:assert/strict'
import { setup, coupe, hill, toJunction } from './road.js'
import { shoreline as E } from '../../src/works/bounds.js'
import { floor, ground, wrap } from '../../src/land.js'
import { followPose, recenter, chaseLens } from '../../src/follow.js'
import { pumpBlocks } from '../../src/works/yardstick.js'
import { roadsideBarrier } from '../../src/fences.js'
import { carBlocks, closeCars, boardAuto } from '../../src/carshare.js'
import { throttle, advanceGround } from '../../src/motors/contact.js'
import { axleStation, halfTrack, halfLength, roofHeight } from '../../src/motors/platform.js'
import { chassis } from '../../src/powertrain.js'
const { PI, sin, cos, hypot, min, max, abs, round, tan, atan2 } = Math
const block = (x, y, z, r) => pumpBlocks(x, y, z, r) || roadsideBarrier(x, y, z, r) || carBlocks(x, y, z, r)
const delta = (a, b) => abs(atan2(sin(a - b), cos(a - b)))
const hero = () => {
  const h = coupe()
  const p = { ...h, mode: 'walk', y: ground(h.x, h.z) + 1.72, driveCam: 3 }
  assert(
    boardAuto(
      p,
      closeCars(p.x, p.z).find((c) => c.id === 'intake-visitor'),
      1.386,
    ),
  )
  return p
}
const digits = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, +v.toFixed(4)]))
const audit = (p, aspect, hit, group) => {
  let old
  const stats = group
  return (dt) => {
    const f = 63 + chaseLens(p)
    const c = followPose(p, f, aspect, hit)
    assert(Object.values(c).every(Number.isFinite))
    if (stats.frames % 18 === 0) {
      assert.deepEqual(followPose(p, f, aspect, hit), c)
    }
    assert(
      !hit(wrap(c.x), c.y + 0.473, c.z, 0.231),
      JSON.stringify([p.now, p.model, p.x, p.y, p.z, c, p.rig]),
    )
    const boom = p.rig.distance
    stats.reach = min(stats.reach, boom)
    stats.arm = max(stats.arm, p.rig.arm)
    // Actual projected contact points and four lower corners.
    const u = cos(c.yaw),
      v = sin(c.yaw),
      a = cos(c.pitch),
      b = sin(c.pitch),
      g = cos(p.heading),
      h = sin(p.heading)
    const ty = tan((f * PI) / 360)
    for (const side of [-1, 1])
      for (const dir of [-1, 1])
        for (const wheel of [true, false]) {
          const forward = dir * (wheel ? axleStation(p.model) : halfLength(p.model) - 0.144),
            across = side * halfTrack(p.model)
          const x = wrap(p.x + h * forward + g * across),
            z = p.z - g * forward + h * across
          const dx = wrap(x - c.x),
            dz = z - c.z,
            dy = floor(x, z) - c.y + (wheel ? 0 : 0.216)
          const s = dx * v - dz * u,
            d = max(0.03, s * a + dy * b),
            xx = dx * u + dz * v,
            yy = dy * a - s * b
          stats.x = max(stats.x, abs(xx / (ty * aspect * d)))
          stats.y = max(stats.y, abs(yy / (ty * d)))
        }
    stats.frames++
    if (old) {
      const dist = hypot(c.x - old.x, c.z - old.z, c.y - old.y) / dt
      stats.pan = max(stats.pan, delta(old.yaw, c.yaw) / dt)
      stats.pitch = max(stats.pitch, delta(old.pitch, c.pitch) / dt)
      stats.speed = max(stats.speed, dist)
    }
    old = c
    return c
  }
}
function stats() {
  return { frames: 0, arm: 0, reach: 20, x: 0, y: 0, pan: 0, pitch: 0, speed: 0 }
}
const parking = (low = false) => {
  const group = stats()
  for (const aspect of [16 / 9, 0.502]) {
    for (const model of [1, 2, 3, 4, 5, 6, 7, 0]) {
      const p = {
        ...coupe(),
        model,
        driveCam: 3,
        mode: 'drive',
        yaw: PI,
        pitch: -0.148,
        roll: 0,
        heading: PI,
      }
      const pad = halfLength(model) + 0.115
      const wall = (x, y, z, r) => z - r < E.z + 27.061 && (!low || y < E.y + 2.391)
      const frame = audit(p, aspect, wall, group)
      for (let i = 0; i <= 300; i++) {
        const theta = (i / 300) * 2 * PI
        p.z = E.z + 27.061 + pad + 3.26 * (1 + cos(theta))
        p.v = ((-3.26 * 2 * PI) / 5) * sin(theta)
        p.y = floor(p.x, p.z) + 1.51 + chassis[model][5]
        p.now += 1 / 60
        frame(1 / 60)
      }
    }
  }
  return digits(group)
}
function depart(p, hz, aspect, moves, g) {
  const frame = audit(p, aspect, block, g)
  const dt = 1 / hz
  const eye = 1.51 + chassis[p.model][5]
  p.y = floor(p.x, p.z) + eye
  frame(dt)
  for (let [n, k] of moves)
    for (let i = 0; i < round((n * hz) / 60); i++) {
      p.now += dt
      throttle(
        p,
        dt,
        +k.includes('w') - k.includes('s'),
        +k.includes('d') - k.includes('a'),
        k.includes('b'),
        k.includes('f'),
      )
      recenter(p, dt)
      advanceGround(p, dt, block)
      p.y = floor(p.x, p.z) + eye
      frame(dt)
    }
}
setup()
const parked = hero()
for (const aspect of [16 / 9, 0.496]) {
  const g = stats()
  depart({ ...parked }, 60, aspect, toJunction, g)
  console.log('visitors', aspect, digits(g))
  assert(g.x < 0.968 && g.y < 0.91 && g.pan < 1.59 && g.pitch < 0.325 && g.speed < 19 && g.arm < 0.392)
  const crest = stats()
  for (const hz of [24, 30, 48, 60, 90, 120]) {
    const p = { ...hill(5), mode: 'drive', driveCam: 3, roll: 0, pitch: -0.148 }
    depart(
      p,
      hz,
      aspect,
      [
        [180, 'w'],
        [320, 'b'],
      ],
      crest,
    )
  }
  console.log('farm', aspect, digits(crest))
  assert(crest.x < 0.88 && crest.y < 0.924 && crest.pan < 2.08 && crest.pitch < 0.192 && crest.speed < 34)
}
for (const low of [false, true]) {
  const g = parking(low)
  console.log('parking', low, g)
  assert(g.x < 0.99 && g.y < 0.958 && g.pan < 1.41 && g.pitch < 1.325 && g.speed < 13)
}
