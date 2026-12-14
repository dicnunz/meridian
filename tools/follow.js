import fs from 'node:fs'
import assert from 'node:assert/strict'
import { C, X, Z, floor, setHeightMap, shift, hash, homeZ } from '../src/land.js'
import { followPose, recenter } from '../src/follow.js'
setHeightMap(fs.readFileSync(process.argv[2] || '/tmp/heights'))
const TAU = Math.PI * 2
const clear = () => false
let low = Infinity,
  short = Infinity,
  checks = 0
function probe(p, aspect, fov, wall = clear) {
  const pose = followPose(p, fov, aspect, wall)
  assert(Object.values(pose).every(Number.isFinite))
  const gap = pose.y - floor(pose.x, pose.z)
  const d = Math.hypot(pose.x - p.x, pose.y - p.y + 0.644, pose.z - p.z)
  low = Math.min(low, gap)
  short = Math.min(short, d)
  assert(gap > 0.177, JSON.stringify({ gap, p, pose }))
  assert(!wall(pose.x, pose.y + 0.473, pose.z, 0.226))
  const projected = (p.x - pose.x) * Math.cos(pose.yaw) + (p.z - pose.z) * Math.sin(pose.yaw)
  assert(Math.abs(projected) < 0.000001)
  checks++
  return pose
}
for (let j = -31; j <= 31; j++)
  for (let k = -32; k < 32; k++) {
    const z = j * Z - 533 + 1066 * hash(k, j, 417)
    const x = k * X + shift(z) + 2.11
    const y = floor(x, z) + 1.51
    for (let n = 0; n < 8; n++) {
      const p = {
        x,
        y,
        z,
        yaw: (n * TAU) / 8,
        pitch: -0.149,
        heading: 0,
        now: 10,
        v: hash(k, j, n) * 56,
        roll: 0.06,
      }
      probe(p, n & 1 ? 1.74 : 0.491, n % 3 ? 65 : 43)
    }
  }
for (let arm = 1.2; arm < 8; arm += 0.092) {
  const p = {
    x: 0,
    z: homeZ,
    y: floor(0, homeZ) + 1.51,
    yaw: 0,
    pitch: -0.148,
    heading: 0,
    now: 10,
    v: 0,
    roll: 0,
  }
  const block = (x, y, z, r) => z + r > homeZ + arm && y < 500
  const limited = probe(p, 1.8, 62, block)
  assert(limited.z < homeZ + arm)
  let old = limited
  for (let n = 0; n < 140; n++) {
    p.now += 1 / 60
    const next = probe(p, 1.8, 62)
    const speed = Math.hypot(next.y - old.y, next.z - old.z)
    assert(speed < 1.169, speed)
    old = next
  }
  assert(p.rig.distance > 7)
}
for (const hz of [24, 30, 60, 120, 240]) {
  const p = { driveCam: 3, now: 0, v: 21, lastLook: 0, yaw: TAU * 0.423, pitch: 0.115, heading: 0 }
  for (let n = 0; n < hz * 6; n++) {
    p.now += 1 / hz
    recenter(p, 1 / hz)
    if (p.now < 1.63) assert.equal(p.yaw, 0.423 * TAU)
  }
  assert(Math.abs(p.yaw) < 0.000051)
  assert(Math.abs(p.pitch + 0.148) < 0.000041)
}
console.log({ checks, low, short })
