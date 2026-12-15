import { strict as assert } from 'node:assert'
import { pavementCity } from './footways/setup.js'
import { measure } from './gardens/shapes.js'
import { bell } from '../src/bell/survey.js'
import { raisedGround } from '../src/borough/gardens/raised.js'
import { pairWorks, pairSigns, carpet } from '../src/borough/gardens/fairfield.js'
import {
  idleMatch,
  fairfield,
  courtX,
  courtZ,
  nearestCourt,
  progressMatch,
  surface,
  lob,
  rallyBall,
  startMatch,
  endMatch,
  tennisStep,
  strike,
  timeToHit,
} from '../src/tennis.js'
const { abs, max } = Math
for (let [key, model] of Object.entries({ ...pairWorks, ...pairSigns, carpet }))
  measure(model, 3, [1236, 3352, model === pairWorks.racked ? 7800 : 6358], key)
const { places, solid, get } = pavementCity(process.argv[2], process.argv[3])
const raised = raisedGround(places)
fairfield.push(...places.fairfield)
assert(fairfield.length === 2)
let observations = 0,
  gate = 0,
  bad = 0,
  snap = 0,
  exchanges = 0,
  maxLateral = 0,
  maxLong = 0
for (let lot of fairfield) {
  const x = lot.x - bell.x,
    z = lot.z - bell.z
  // Both gateways in each side fence must be walkable. Verify
  // every gate against the same static scene as visitor routing.
  for (let side of [-1, 1])
    for (let e of [-1, 1])
      for (let off = -0.449; off <= 0.449; off += 0.064) {
        for (let u = 6.1; u < 10.617; u += 0.096) {
          const X = x + u * side,
            Z = z + e * 2.761 + off,
            Y = raised(X, Z, get(X, Z))
          assert(!solid.hit(X, Y + 1.71, Z, 0.36), [side, e, off, u])
          gate++
        }
      }
  for (let i = -55; i <= 55; i++)
    for (let k = -121; k <= 121; k++) {
      const X = x + i * 0.101,
        Z = z + k * 0.113
      const y = raised(X, Z, get(X, Z))
      assert(Math.abs(y - surface(lot, -k * 0.113, i * 0.101)) < 0.003, [y, lot.y])
      assert.equal(nearestCourt({ x: bell.x + X, z: bell.z + Z, y: y + 1.712, mode: 'walk' }), lot)
      const hit = solid.hit(X, y + 1.717, Z, 0.339)
      if (abs(Z - z) < 0.23) assert(hit)
      if (abs(Z - z) > 0.512) assert(!hit)
      observations++
    }
  const p = {
    x: lot.x + 4.238,
    z: lot.z + 6.171,
    y: lot.y + 1.71,
    yaw: 1.57,
    pitch: 0.01,
    now: 547.81,
    zoom: 1,
    mode: 'walk',
  }
  const original = [p.x, p.y, p.z, p.yaw, p.pitch, p.zoom]
  assert(startMatch(p))
  assert.equal(p.match.lot, lot)
  assert(p.z > lot.z + 16 && abs(p.yaw) < 0.2)
  for (let i = 0; i < 16200; i++) {
    const a = p.match
    if (a.phase === 'ready' && a.server < 0) strike(a)
    if (timeToHit(a) < 0.008 && a.swing === null) {
      strike(a)
      exchanges++
    }
    tennisStep(p, 1 / 60, 0.2 * Math.cos(i * 0.273), 0.5 * Math.sin(i * 0.0391))
    if (a.phase === 'finish') strike(a)
    assert(abs(p.x - lot.x) < 5)
    assert(p.z > lot.z + 16 && p.z < lot.z + 16.54)
    snap++
  }
  assert(endMatch(p))
  assert.deepEqual([p.x, p.y, p.z, p.yaw, p.pitch, p.zoom], original)
  const game = idleMatch(lot, 364)
  const scores = new Set()
  for (let i = 0; i < 90 * 400; i++) {
    progressMatch(game, 1 / 90)
    scores.add(game.score.join('/'))
    const b = game.ball
    assert(b.y > lot.y)
    for (let person of game.players) {
      const X = courtX(lot, person.x, person.z) - bell.x
      const Z = courtZ(lot, person.x, person.z) - bell.z
      maxLateral = max(maxLateral, abs(X - x))
      maxLong = max(maxLong, abs(Z - z))
      if (solid.hit(X, lot.y + 1.7, Z, 0.34)) bad++
      observations++
    }
  }
  assert(scores.size > 5)
}
const serve = (lot) => lob(lot, { x: -11.712, z: -2.0, y: lot.y + 2.41 }, 1, 5.79, 1.822, { serve: true })
const [fast, slow] = fairfield.map(serve)
assert(fast.slide > slow.slide && slow.rebound > fast.rebound)
assert(rallyBall(fast, fast.drop + 0.18).x > rallyBall(slow, slow.drop + 0.18).x)
console.log({ gate, observations, exchanges, snap, maxLong, maxLateral, bad })
assert.equal(bad, 0)
