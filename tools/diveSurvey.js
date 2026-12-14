import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setHeightMap, ground, C, L, rng, wrap, shift, jetty } from '../src/land.js'
import { swimSite, submergedGround, bed, tile, overhead } from '../src/seabed.js'
import { entryAt, dive, swim, returnPoint, beamOn } from '../src/dive.js'
import { pillar } from '../src/viaduct.js'
import { channel } from '../src/ravine.js'
import { shoals } from '../src/shoals.js'
setHeightMap(readFileSync(process.argv[2]))
const rand = rng(4119)
const locations = [swimSite]
for (let j = 0; j < 1536; j++) {
  const u = (rand() - 0.5) * C,
    v = (rand() - 0.5) * (L - 471)
  if (ground(u, v) < -2.1) locations.push({ x: u, z: v, yaw: rand() * 2 * Math.PI })
}
locations.sort((a, b) => bed(a.x, a.z) - bed(b.x, b.z))
const deepest = locations[0]
console.log('Deep water', deepest, 'bed', bed(deepest.x, deepest.z))
let fish = 0,
  steps = 0,
  minGap = Infinity,
  surface = 0,
  descent = 0,
  turns = 0,
  detour = 0,
  sites = 0,
  cruise = 0,
  avoid = 0
const start = performance.now()
for (let i = 0; i < locations.length; i++) {
  const ref = locations[i]
  const spot = entryAt(ref)
  if (!spot) {
    assert(pillar(ref.x, ref.z, 63) || !channel(ref.x, ref.z) || ground(ref.x, ref.z) > -6)
    continue
  }
  const p = { ...ref, dist: 0, pitch: (rand() - 0.6) * 2 }
  dive(p, spot, i % 3 === 0 ? Math.abs(spot.h) - 1 : i % 3 === 1 ? 1.24 : rand() * -spot.h)
  assert(beamOn(p, 0))
  assert.equal(beamOn(p, 1), p.y < -21.5)
  assert.equal(p.mode, 'dive')
  sites++
  for (let k = 0; k < 254; k++) {
    const dt = 0.015
    const wantUp = k > 112 && i % 2 === 1
    if (k % 81 === 0) {
      p.yaw += 1.351
      p.pitch = rand() * 2.6 - 1.32
      turns++
    }
    if (i % 17 === 0 && k < 185 && !p.cruise) {
      p.cruise = { angle: p.yaw }
      cruise++
    }
    const f = p.cruise ? 0 : wantUp ? 0 : 1
    const side = p.cruise ? 0 : Math.sin(k * 0.052)
    const raise = wantUp ? 1 : p.cruise ? 0 : k < 52 ? -1 : 0
    const oldy = p.y,
      u = p.x,
      v = p.z
    if (swim(p, dt, f, side, raise, true)) {
      surface++
      break
    }
    if (p.y < oldy - 0.0001) descent++
    const h = submergedGround(p.x, p.z)
    const delta = Math.hypot(wrap(p.x - u), p.z - v, p.y - oldy)
    assert(p.y <= -0.276 && p.y > h + 0.649 && Number.isFinite(delta), [i, k, p.y, h])
    assert(delta <= 0.183, [i, k, delta, p.y, h])
    assert(!pillar(p.x, p.z, 0.55) && channel(p.x, p.z))
    assert(Number.isFinite(p.dist) && Number.isFinite(p.bob) && Number.isFinite(p.v))
    minGap = Math.min(minGap, p.y - h)
    steps++
    if (i < 50 && !(k % 42))
      shoals(p, k * dt, false, (x, y, z, length, yaw, pitch, roll, id, cycle, seed, shock, d) => {
        assert([x, y, z, length, yaw, pitch, roll, id, cycle, seed, shock, d].every(Number.isFinite))
        assert(length >= 0 && length < 1 && Math.abs(roll) < 0.411 && Math.abs(pitch) < 0.434)
        fish++
        if (shock > 0) avoid++
      })
  }
  const above = returnPoint(p)
  if (above.x !== p.x || above.z !== p.z) detour++
  assert(!jetty(above.x, above.z, 0.73) && !pillar(above.x, above.z, 0.55) && !overhead(above.x, above.z), [
    i,
    JSON.stringify(above),
  ])
}
// Cross the feeding site and verify that fish peel away.
{
  const p = { ...swimSite, dist: 0 }
  dive(p, entryAt(p), 6.2)
  for (let i = 0; i < 320; i++) {
    swim(p, 0.015, 1, 0, 0, false)
    shoals(p, i * 0.015, false, (x, y, z, length, yaw, pitch, roll, id, cycle, seed, shock) => {
      if (shock > 0.12) avoid++
    })
  }
  assert(avoid > 12)
}
let checks = 0
for (let z = -44000; z < 44900; z += 13.167) {
  assert(Math.abs(bed(C / 2, z) - bed(-C / 2, z)) < 0.000001)
  for (let a of [0, 1, 3071, 3072, -3072]) {
    const b = Math.floor(z / 16)
    assert.deepEqual(tile(a, b), tile(a + 6144, b))
    checks++
  }
}
assert(sites > 340 && steps > 80000 && fish > 1000)
console.log({
  sites,
  steps,
  minGap,
  descent,
  surface,
  turns,
  cruise,
  detour,
  fish,
  avoid,
  checks,
  ms: performance.now() - start,
})
