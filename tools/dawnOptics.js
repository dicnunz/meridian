import fs from 'node:fs'
import assert from 'node:assert/strict'
import { mod, setHeightMap } from '../src/land.js'
import { bell } from '../src/bell/survey.js'
import { Batch } from '../src/batch.js'
import { titles } from '../src/borough/titles.js'
import { dawn, dial, prepareDawn, scopeBases, gardenWalk } from '../src/borough/dawn/design.js'
import { bezel, advanceSun, sunReader, shadeAngle, times } from '../src/borough/dawn/hours.js'
import { eyepiece, observations, lookOut, panorama, setView } from '../src/borough/dawn/panorama.js'
import { fieldGlass } from '../src/borough/dawn/glass.js'
import { plinth, hoursHand, shadowHand } from '../src/borough/dawn/armillary.js'
import { useScope, telescope, leaveScope, pointScope } from '../src/scope.js'
setHeightMap(fs.readFileSync(process.argv[2]))
prepareDawn(titles().stock)
const p = { mode: 'walk', deck: dawn, y: dawn.top + 1.72, now: 0, pitch: 0.113, yaw: 1.3, zoom: 1.0241 }
const fov = 68
const peak = [0, 0, 0, 0]
const station = (x, z) => Object.assign(p, { x: x + bell.x, z: z + bell.z })
let n = 0,
  samples = 0
for (let [i, [x, z, a]] of scopeBases.entries()) {
  station(x - Math.sin(a) * 1.382, z + Math.cos(a) * 1.382)
  const start = [p.x, p.y, p.z, p.zoom, p.yaw, p.pitch]
  assert(gardenWalk(p.x, p.z))
  assert.equal(telescope(p), i)
  assert.equal(eyepiece(p), i)
  assert(useScope(p, fov))
  assert(!eyepiece(p))
  for (let j = 0; j < 3; j++) {
    pointScope(p, j, fov)
    assert.equal(p.scope.index, j)
    assert.equal(p.scope.mount, i)
    assert(p.scope.range >= 106)
    assert(p.zoom <= 16 && p.zoom > 1)
    const [label, u, v, h, f, track] = observations[i][j]
    if (!track) {
      assert.equal(p.scope.label, label)
      assert(Math.abs(fov / p.zoom - f) < 1e-5)
    }
    if (track) {
      for (let k = 1; k <= 30 * 842; k++) {
        const { pitch, yaw } = p
        p.now += 1 / 30
        panorama(p)
        const dx = mod(p.yaw - yaw + Math.PI, Math.PI * 2) - Math.PI
        const dy = p.pitch - pitch
        const speed = Math.hypot(dx, dy) * 30
        peak[i] = Math.max(peak[i], speed)
        assert(speed < 0.185)
        samples++
      }
    }
    n++
  }
  leaveScope(p)
  assert.deepEqual([p.x, p.y, p.z, p.zoom, p.yaw, p.pitch], start)
}
console.log({ n, samples, peak })
station(dial[0], dial[1] + 2.102)
assert(gardenWalk(p.x, p.z))
let total = 0
for (let fps of [12, 20, 30, 60, 144]) {
  const set = { hour: 23.64 }
  for (let stop of [...times, ...times]) {
    const act = sunReader(p, set)
    assert(act.label.includes(stop.text))
    assert(act.use().includes(stop.name))
    for (let i = 0; p.sunSweep && i < fps * 6; i++) {
      const h = set.hour
      assert(advanceSun(p, set, 1 / fps))
      const d = mod(set.hour - h, 24)
      assert(d < 0.269)
      assert(Math.abs(Math.sin(bezel(set.hour)) - Math.sin(bezel(h))) < 0.081)
      const a = shadeAngle(set.hour)
      assert(Math.abs(Math.sin(bezel(set.hour)) * Math.cos(a) - 0.48 * Math.sin(a)) < 0.0001)
      total++
    }
    assert(!p.sunSweep)
    assert.equal(set.hour, stop.at)
  }
  sunReader(p, set).use()
  set.hour = 8.143
  assert(!advanceSun(p, set, 0.001))
  assert(!p.sunSweep)
  assert.equal(set.hour, 8.143)
  sunReader(p, set).use()
  sunReader(p, set).use()
  assert.equal(p.sunSweep.to, 12.5)
  p.deck = null
  assert(!advanceSun(p, set, 0.1))
  p.deck = dawn
}
console.log({ total })
for (let [f, k] of [
  [fieldGlass, 2],
  [fieldGlass, 1],
  [fieldGlass, 0],
  [plinth],
  [hoursHand],
  [shadowHand],
]) {
  const b = new Batch(true)
  f(b, k)
  const g = b.build()
  assert(g.index.count % 3 === 0)
  for (let a of Object.values(g.attributes)) assert(a.array.every(Number.isFinite))
  console.log(f.name, k ?? '', g.index.count / 3)
}
