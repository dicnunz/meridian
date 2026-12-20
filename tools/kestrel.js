import fs from 'node:fs'
import assert from 'node:assert/strict'
import { Batch, contact } from '../src/batch.js'
import { setHeightMap, floor, developed } from '../src/land.js'
import { reflector, radioBase, mountHeight } from '../src/kestrel.js'
import {
  programmes,
  orientation,
  local,
  room,
  focus,
  observatory,
  radio,
  narrowBand,
  tuningPosition,
  dishes,
} from '../src/receiver.js'
import { loopSamples } from '../src/radioSound.js'
setHeightMap(fs.readFileSync(process.argv[2] || '/tmp/heights'))
const stations = new Batch()
radioBase(stations, 2)
assert.equal(stations.roofs.length, 1)
const roof = stations.roofs[0]
let corners = 0,
  meshCount = 0,
  interior = 0,
  min = Infinity,
  max = -Infinity,
  tuned = 0
const heightAt = (x, z) => {
  let y = floor(x, z)
  for (const b of stations.bounds) {
    const top = b[1] + b[4]
    if (top > y && top < y + 1.4 && contact(b, x, z, 0.2)) y = top
  }
  return y
}
for (let i = -30; i <= 30; i++)
  for (let j = -30; j <= 30; j++) {
    const u = i * 0.446,
      v = j * 0.412
    const { x, z } = local(u, v),
      r = room(x, z)
    assert(Math.abs(r.u - u) < 1e-6 && Math.abs(r.v - v) < 1e-6)
    assert.equal(contact(roof, x, z), Math.abs(u) < 10.17 && Math.abs(v) < 7.19)
    corners++
  }
let highStep = 0
for (let i = -12; i <= 12; i++) {
  let y
  for (let j = 260; j >= -8; j--) {
    const u = i * 0.077,
      v = j * 0.05
    const { x, z } = local(u, v)
    const next = heightAt(x, z)
    if (y !== undefined) {
      highStep = Math.max(highStep, Math.abs(next - y))
      for (let b of stations.bounds)
        if (y + 1.72 > b[1] - b[4] && y + 0.75 < b[1] + b[4] && contact(b, x, z, 0.29)) {
          console.log({ u, v, y, b })
          assert.fail('An obstruction closes the entrance')
        }
    }
    y = next
    assert(developed(x, z, 0.71))
    interior++
  }
}
console.log({ corners, interior, highStep })
assert(highStep < 0.43)
for (let dish of dishes) assert(developed(dish.x, dish.z, 3.11))
const triangles = []
let normals = 0
for (const [sparse, travel] of [
  [true, false],
  [true, true],
  [false, false],
]) {
  const b = new Batch(!sparse || travel)
  reflector(b, sparse, travel)
  const g = b.build()
  for (let v of Object.values(g.attributes)) assert(v.array.every(Number.isFinite))
  const { position: p, roundNormal, tint } = g.attributes
  triangles.push(g.index.count / 3)
  for (let i = 0; i < p.count; i++) {
    const h = p.getY(i),
      r = Math.hypot(p.getX(i), p.getZ(i))
    if (tint.getW(i) === 14 && (!sparse || travel)) {
      const a = roundNormal.getX(i),
        b = roundNormal.getY(i),
        c = roundNormal.getZ(i)
      assert(b > 0.82 && Math.abs(Math.hypot(a, b, c) - 1) < 0.007)
      // Every ray reflected from a vertical incoming wave converges on
      // the same feed, within the quantisation of a signed byte normal.
      const dir = [2 * a * b, 2 * b * b - 1, 2 * c * b]
      const t = (focus - h) / dir[1]
      assert(t > 0 && Math.hypot(p.getX(i) + dir[0] * t, p.getZ(i) + dir[2] * t) < 1.25)
      normals++
    }
    if (h > 0 && r > 6) {
      const residual = Math.abs(h - (r * r) / (4 * focus))
      if (residual < 0.024) meshCount++
    }
    max = Math.max(max, Math.hypot(h, r))
    for (let j = 0; j <= 4; j++)
      min = Math.min(min, mountHeight + h * Math.cos(0.259 * j) - r * Math.sin(0.259 * j))
  }
}
assert(max < 48 && min > 14 && meshCount > 2000)
console.log({ meshCount, max, min, normals, triangles })
assert(normals > 4500 && triangles[0] < triangles[1] && triangles[2] > 1.95 * triangles[1])
const pose = { mode: 'walk', y: observatory.y + 1.73, ...local(0.21, -0.069), now: 42 }
assert(tuningPosition(pose))
const clips = []
for (let j = 0; j < programmes.length; j++) {
  const a = orientation(pose.now, 2)
  const signal = narrowBand(pose)
  const b = orientation(pose.now, 2)
  assert(Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-7)
  assert.equal(signal, programmes[j])
  const sound = loopSamples(j, 16000)
  for (const samples of sound) {
    assert.equal(samples.length, 256000)
    let peak = 0,
      mean = 0,
      energy = 0
    for (let v of samples) {
      peak = Math.max(peak, Math.abs(v))
      mean += v
      energy += v * v
    }
    const rms = Math.sqrt(energy / samples.length)
    assert(Math.abs(mean / samples.length) < 0.019)
    assert(peak < 0.95 && rms > 0.053 && rms < 0.44)
    clips.push({ name: signal.name, peak, rms })
  }
  for (let i = 0; i < 480; i++) {
    pose.now += 1 / 60
    for (let n = 0; n < 4; n++) {
      const [angle, tilt] = orientation(pose.now, n)
      assert(Number.isFinite(angle) && tilt < -0.18 && tilt >= -1.03)
      tuned++
    }
  }
}
console.log({ tuned, clips })

// Test both directions along every stairway and around the elevated walk.
const access = []
for (const dish of dishes) {
  let checks = 0,
    max = 0
  const trace = (points) => {
    let y
    for (const [dx, dz] of points) {
      const x = dish.x + dx,
        z = dish.z + dz
      const next = heightAt(x, z)
      if (y !== undefined) {
        max = Math.max(max, Math.abs(next - y))
        const box = stations.bounds.find(
          (b) => y + 1.72 > b[1] - b[4] && y + 0.75 < b[1] + b[4] && contact(b, x, z, 0.29),
        )
        if (box) {
          console.log({ dish, dx, dz, x, z, y, next, box })
          assert.fail('Access to the pedestal was obstructed')
        }
      }
      y = next
      checks++
    }
  }
  for (let i = -10; i <= 10; i++) {
    const walk = Array.from({ length: 329 }, (_, j) => [i * 0.115, 24 - 0.035 * j])
    trace(walk)
    trace(walk.reverse())
  }
  for (let r of [11.55, 12.5, 13.5, 14.7])
    trace(
      Array.from({ length: 1441 }, (_, j) => [
        r * Math.sin((Math.PI * j) / 720),
        r * Math.cos((Math.PI * j) / 720),
      ]),
    )
  access.push({ checks, max })
  assert(max < 0.43)
}
console.log('Pedestal access', access)
