import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import { citizen } from '../src/figure.js'
import {
  greet,
  listen,
  inReach,
  speaker,
  remember,
  resetFocus,
  subjectKey,
  walkDelay,
} from '../src/neighbours.js'
import { acknowledge, wave } from '../src/hello.js'
import { pavement } from '../src/traffic.js'
import { wrap, X, Z, shift } from '../src/land.js'
globalThis.headData = fs.readFileSync('assets/heads.dat').toString('base64')
globalThis.wardrobeData = fs.readFileSync('assets/wardrobe.dat').toString('base64')
const tally = [0, 0, 0]
for (let i = 0; i < 24; i++) {
  let previous = 0
  for (let l = 0; l < 3; l++) {
    const mesh = citizen(i, l),
      a = mesh.attributes
    assert(mesh.index.count > previous)
    previous = mesh.index.count
    for (const j of mesh.index.array) assert(j < a.joint.count)
    for (const [key, attr] of Object.entries(a)) {
      assert.equal(attr.count, a.position.count)
      for (const x of attr.array) assert(Number.isFinite(x))
    }
    for (let j = 0; j < a.position.count; j++) {
      assert(a.joint.getX(j) < 15)
      const joint = a.alternate.getW(j)
      assert(joint >= 0 && joint < 15)
      assert(Math.abs(a.position.getX(j)) < 0.4)
      assert(Math.abs(a.position.getY(j)) < 1)
    }
    tally[l] += mesh.index.count / 3
  }
}
console.log('All 72 meshes valid. Triangles for all residents by distance', tally)
const joints = Array.from({ length: 15 }, () => new T.Matrix4())
const p1 = new T.Vector3(),
  p2 = new T.Vector3(),
  p3 = new T.Vector3(),
  last = new T.Vector3()
const mood = new T.Vector4(),
  look = new T.Vector4()
let max = 0
for (let id = 0; id < 24; id++) {
  for (let k = 0; k < 696; k++) {
    const s = k / 120
    joints[0].makeRotationX(0.042).setPosition(0, 0.9, 0.004)
    const v = p1.set(-0.19, 0.431, 0.008).applyMatrix4(joints[0])
    joints[9].makeRotationX(0.07).setPosition(v)
    joints[10].makeRotationX(-0.191).setPosition(p2.set(0, -0.303, 0).applyMatrix4(joints[9]))
    joints[11].makeRotationX(-0.073).setPosition(p3.set(0, -0.259, 0).applyMatrix4(joints[10]))
    acknowledge(joints, mood, look, id, {
      s,
      settle: 0.723,
      face: 0.42,
      tilt: 0.22,
      short: false,
      words: 'Good afternoon.',
    })
    p1.setFromMatrixPosition(joints[9])
    p2.setFromMatrixPosition(joints[10])
    p3.setFromMatrixPosition(joints[11])
    assert(Math.abs(p1.distanceTo(p2) - 0.303) < 1e-5)
    assert(Math.abs(p2.distanceTo(p3) - 0.259) < 1e-5)
    if (k > 0) max = Math.max(max, p3.distanceTo(last) * 120)
    last.copy(p3)
  }
}
console.log('16704 articulated poses. Maximum wrist speed', max)
assert(max < 4.25)
let t = 140,
  count = 0
const places = [{ name: 'Juniper Falls', x: 272, z: 863 }]
const p = { mode: 'walk', x: 103, z: -7102, yaw: 0, pitch: -0.04, now: t }
for (let axis = 0; axis <= 1; axis++)
  for (let k = 0; k < 12; k++)
    for (let side of [-1, 1]) {
      const args = [axis, -15, 19, side, k]
      let r
      for (let i = 0; i < 288; i++) {
        r = pavement(...args, t + i)
        if (r.pause) {
          t += i
          break
        }
      }
      assert(r.pause)
      p.now = t
      const pose = { seed: r.seed, walk: true, pause: r.pause }
      const n = subjectKey(r.id, pose)
      const hear = (p, dx = -0.05) => listen(p, n, r.id, dx, 1.68, -2.25, 0, pose, r.speed)
      resetFocus(p)
      hear(p, 2)
      assert(!inReach())
      hear(p)
      assert(inReach())
      const d = greet(p, places, 14, 1)
      assert.equal(d.key, n)
      const added = remember()
      assert.equal(added.name, 'Juniper Falls')
      let prev = t
      for (let frame = 0; frame < 27 * 100; frame++) {
        const now = t + frame * 0.01
        p.now = now
        const delay = walkDelay(r.seed, now)
        assert(delay.speed >= 0 && delay.speed < 1.38)
        const local = now - delay.lag
        const a = pavement(...args, local)
        assert(local >= prev - 0.0001)
        if (frame) assert(Math.abs((local - prev) * 100 - delay.speed) < 0.008)
        const diff = axis ? a.z - 19 * Z : a.x + 15 * X - shift(a.z)
        assert(Math.abs(diff) > 7)
        count++
        prev = local
        if (frame < 525) {
          resetFocus(p)
          const talk = hear(p)
          assert(speaker() === d && talk.s >= 0)
        }
      }
      assert.equal(walkDelay(r.seed, t + 27), null)
      t += 30
    }
console.log(count, 'footpath samples, all clear of intersections')
