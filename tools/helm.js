import assert from 'node:assert/strict'
import * as T from 'three'
import { readFileSync } from 'node:fs'
import { streets } from '../src/roads/state.js'
import { metre } from '../src/roads/chain.js'
import { setHeightMap, ground, roadGap, piers, wrap } from '../src/land.js'
import {
  helmRadius,
  helmHub,
  helmTilt,
  steerAngle,
  deckRig,
  wheelPose,
  followSkiff,
} from '../src/helmPose.js'
import { launch, sail, openWater } from '../src/sailing.js'
import { wrist } from '../src/grip.js'
import { footAnchor, shinLength } from '../src/pedals.js'
import { waterContact } from '../src/contactTrail.js'
setHeightMap(readFileSync(process.argv[2] || '/tmp/heights'))
const rig = deckRig(),
  local = new T.Vector3(),
  joint = new T.Vector3()
let gap = 0,
  reach = 0,
  legs = 0,
  maxHand = 0,
  bridge = 0,
  calls = 0
for (let k = 0; k <= 2000; k++) {
  const steer = k / 1000 - 1
  wheelPose(rig, steer)
  for (let base of [0, 6]) {
    const side = base === 0 ? -1 : 1
    const a = steerAngle(steer) + side * 0.542
    local
      .set(side * helmRadius * Math.cos(a), side * helmRadius * Math.sin(a), 0)
      .applyAxisAngle(new T.Vector3(1, 0, 0), helmTilt)
      .add(new T.Vector3(...helmHub))
    joint.setFromMatrixPosition(rig[base])
    gap = Math.max(gap, joint.distanceTo(local))
    local.set(...wrist).applyMatrix4(rig[base])
    joint.set(0, -0.31, 0).applyMatrix4(rig[base + 2])
    maxHand = Math.max(maxHand, joint.distanceTo(local))
    joint.set(0, -0.319, 0).applyMatrix4(rig[base + 1])
    local.setFromMatrixPosition(rig[base + 2])
    reach = Math.max(reach, joint.distanceTo(local))
    local.set(...footAnchor).applyMatrix4(rig[base + 5])
    joint.set(0, -shinLength, 0).applyMatrix4(rig[base + 4])
    legs = Math.max(legs, joint.distanceTo(local))
  }
}
console.log({ gap, maxHand, reach, legs })
assert(Math.max(gap, maxHand, reach, legs) < 1e-7)
// Use actual crossings on the current chart. A point on a line
// of constant latitude can be far outside the curved carriageway.
const sampled = new Set()
const spans = streets().edges
for (let k = 0; k < spans.length; k++) {
  const edge = spans[k]
  const middle = Math.floor(edge.length / 64) * 32
  if (middle < 8) continue
  const { x, z } = metre(edge, middle)
  if (ground(x, z) > -2 || !openWater(x, z)) continue
  sampled.add(edge.basis)
  assert(roadGap(x, z) < 0.01)
  for (let a = 0; a < 37; a++)
    for (let aspect of [0.467, 1.6, 2.4]) {
      const p = { x, z, pitch: -1.26 + a * 0.04, yaw: a * 0.677, v: a * 0.662, roll: 0.1, bob: 0.11 }
      const view = followSkiff(p, aspect)
      assert(view.y < 2.16 && view.y > 0.36, JSON.stringify({ k, x, z, view, p, aspect }))
      assert(Number.isFinite(view.pitch) && Math.abs(view.pitch) < 1.55)
      calls++
    }
  bridge++
}
const p = { x: piers[0].x, z: piers[0].z, yaw: 0, now: 0 }
launch(p)
for (let i = 0; i < 453; i++) {
  p.now += 1 / 60
  sail(p, 1 / 60, 1, i > 320 ? 0.71 : 0, true, false)
}
const path = p.boat.path
assert(path.length === 106)
let span = 0
for (let i = 1; i < path.length; i++) {
  const cur = path[i],
    prev = path[i - 1]
  span += Math.hypot(wrap(cur.x - prev.x), cur.z - prev.z)
  assert(cur.t - prev.t >= 0.053 && cur.t - prev.t < 0.072)
  assert(Math.abs(cur.u * cur.u + cur.v * cur.v - 1) < 1e-9)
}
const angle = Math.abs(path[0].u - path.at(-1).u)
console.log({ sampled: [...sampled], bridge, calls, length: path.length, span, angle })
// Only the two principal route families cross deep water. The
// diagonal links join inland settlements.
assert(sampled.has(0) && sampled.has(1) && bridge > 200)
assert(calls > 1000 && span > 98 && angle > 0.19)
p.boat.started += 5.711
waterContact(p, p.boat, 0)
assert.equal(p.boat.path.length, 0)
