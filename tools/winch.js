import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { floor, ground, developed, setHeightMap, raw } from '../src/land.js'
import { surveyImage } from './encode.js'
import {
  coupling,
  balloonPin,
  aerodrome,
  basketPose,
  startBalloon,
  liftFlight,
  airCamera,
  winch,
  saveBalloon,
  balloonFence,
  atBalloon,
} from '../src/winch.js'
import { silk, winchPad, suspensionRig, wicker } from '../src/silk.js'
import { sampleAirway, courseLength } from '../src/airroute.js'
import { minimumHeight } from '../src/flying.js'
const { abs, sin, cos, hypot, PI, max, min } = Math
const a = aerodrome
setHeightMap(process.argv[2] ? readFileSync(process.argv[2]) : surveyImage().rgba)
assert(abs(raw(a.x, a.z) - a.grade) < 1e-6)
assert(balloonFence(a.x, a.grade + 1.72, a.z, 0.29))
assert(abs(a.spool + a.eyelet - a.base) < 1e-9)
let tread = 0
for (let i = 0; i < 5; i++) {
  const z = [3.1, 2.68, 2.43, 2.11, 1.91][i]
  const y = floor(a.x, a.z + z) - a.grade
  assert(abs(y - [0, 0.123, 0.309, 0.487, 0.665][i]) < 0.001)
  assert(y >= tread && y - tread < 0.19)
  tread = y
}
assert(a.base - tread < 0.19)
let flat = 0
for (let x = -6; x <= 6; x += 0.125)
  for (let z = -6; z <= 6; z += 0.125) {
    if (hypot(x, z) > 6) continue
    assert.equal(ground(a.x + x, a.z + z), a.grade)
    assert(developed(a.x + x, a.z + z))
    assert(minimumHeight(a.x + x, a.z + z) > a.grade + 50)
    flat++
  }
const triangleCounts = []
let normals = 0,
  vertices = 0,
  altitude = 0
for (let g of [
  silk(2),
  silk(1),
  silk(0),
  wicker(),
  wicker(false),
  suspensionRig(),
  suspensionRig(false),
  winchPad(),
]) {
  const pos = g.getAttribute('position')
  triangleCounts.push(g.index.count / 3)
  for (let i = 0; i < g.index.count; i++) assert(g.index.array[i] < pos.count)
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i)
    altitude = max(altitude, y)
    assert(hypot(x, y, z) < 43)
    vertices++
    const n = g.getAttribute('normal')
    if (n) {
      const nx = n.getX(i),
        ny = n.getY(i),
        nz = n.getZ(i)
      assert(abs(hypot(nx, ny, nz) - 1) < 1e-6)
      assert(x * nx + (y - 26.24) * ny + z * nz > 11.41)
      normals++
    }
  }
}
let approach = 1e6
for (let t = 0; t <= courseLength(0); t += 1) {
  const q = sampleAirway(0, t)
  approach = min(approach, hypot(q.x - a.x, q.z - a.z))
}
assert(approach > 240)
let flights = 0,
  frames = 0,
  highest = 0,
  peakError = 0,
  lowest = 1000,
  maxDisplacement = 0,
  maxRoll = 0,
  peak = 0,
  seconds = []
for (let storm of [0, 0.186, 0.772, 1])
  for (let fps of [18, 30, 60, 90, 120])
    for (let direction of [-1, 0, 1]) {
      const p = { mode: 'walk', ...balloonPin, y: a.grade + 1.72, storm }
      assert(atBalloon(p) && !balloonFence(p.x, p.y, p.z, 0.3))
      startBalloon(p)
      const q = p.aerostat,
        dt = 1 / fps
      let maxTime = 122,
        previous = basketPose(null)
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < maxTime * fps; i++) {
          const line = q.line
          liftFlight(p, dt, 0, direction, 0)
          const pos = q.pose
          const [anchorX, anchorY, anchorZ] = coupling(pos)
          const off = Math.sin(pos.roll) * a.eyelet
          const eyeX = pos.x + off * Math.cos(pos.turn),
            eyeZ = pos.z - off * Math.sin(pos.turn)
          const eyeY = pos.y - Math.cos(pos.roll) * a.eyelet
          const contact = hypot(
            eyeX - a.x - anchorX,
            eyeY - a.grade - a.spool - anchorY,
            eyeZ - a.z - anchorZ,
          )
          assert(contact < 1e-8)
          const chord = hypot(pos.dx, pos.dz, pos.height)
          assert(chord <= q.line + 1e-6)
          peakError = max(peakError, q.line - chord)
          assert(pos.height >= 0 && pos.height <= a.line)
          assert(pass ? q.line <= line : q.line >= line)
          assert(abs(q.rate) <= 9.68 && abs(q.walk) <= PI)
          const v = hypot(pos.x - previous.x, pos.y - previous.y, pos.z - previous.z) * fps
          peak = max(peak, v)
          maxRoll = max(abs(p.roll), maxRoll)
          maxDisplacement = max(hypot(pos.dx, pos.dz), maxDisplacement)
          assert(hypot(p.x - pos.x, p.z - pos.z) < 1.05 && abs(p.y - pos.y - 1.69) < 0.051)
          previous = pos
          highest = max(highest, pos.height)
          if (i % 9 === 0) {
            p.pitch = 1.34 * sin(i * 0.071)
            p.yaw = i * 0.297
            const cam = airCamera(p)
            lowest = min(lowest, cam.y - ground(cam.x, cam.z))
          }
          if (i % 101 === 0) {
            const clone = { yaw: p.yaw, pitch: p.pitch }
            startBalloon(clone, saveBalloon(p))
            assert.deepEqual(clone.aerostat.pose, pos)
            assert.deepEqual([p.x, p.y, p.z], [clone.x, clone.y, clone.z])
          }
          frames++
          if (!q.auto) break
        }
        if (!flights) seconds.push(q.age)
        assert.equal(q.arrival, pass ? 'ground' : 'top')
        assert.equal(q.line, pass ? 0 : a.line)
        assert.equal(q.rate, 0)
        if (!pass) assert.equal(winch(p), -1)
      }
      assert.equal(winch(p), 1)
      for (let t = 0; t < 12 * fps; t++) liftFlight(p, dt, 0, 0, 0)
      assert.equal(winch(p), 0)
      for (let t = 0; t < 5 * fps; t++) liftFlight(p, dt, 0, 0, 0)
      assert(q.line > 0 && q.rate === 0)
      for (let t = 0; t < 5 * fps; t++) liftFlight(p, dt, -1, 0, 0)
      assert(q.rate < 0 && q.auto === 0)
      for (let t = 0; t < 11 * fps; t++) liftFlight(p, dt, 0, 0, 1)
      assert(q.rate > 0 && q.resume === 1)
      flights++
    }
console.log({
  flat,
  triangleCounts,
  normals,
  vertices,
  altitude,
  approach,
  flights,
  frames,
  highest,
  peakError,
  peak,
  maxDisplacement,
  maxRoll,
  lowest,
  seconds,
})
assert(lowest > 17 && maxDisplacement < 74 && maxRoll < 0.034 && peak < 23 && peakError < 0.042)
