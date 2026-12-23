// Hit submerged bridge footings from open water with the regular launch.
// Camera and hull checks sample the actual box faces made by spans.js.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { setHeightMap, ground, roadGap, wrap, rng } from '../../src/land.js'
import { surveyImage } from '../encode.js'
import { streets } from '../../src/roads/state.js'
import { glassX, pile, viewAt } from '../../src/roads/trestle.js'
import { openWater, sail } from '../../src/sailing.js'
import { pileContact, clearArm } from '../../src/valley/keel/abutments.js'
import { followSkiff } from '../../src/helmPose.js'
import { skiff } from '../../src/valley/keel/fender.js'
const { PI, hypot, abs, cos, sin, atan2, min, max, floor } = Math
const random = rng(72391)
setHeightMap(process.env.SURVEY ? fs.readFileSync(process.env.SURVEY) : surveyImage().rgba)
const all = [[], [], [], [], []]
for (const e of streets().edges) {
  for (let i = 2; i < e.length / 8; i += 4) {
    const p = viewAt(e, i * 8)
    if (!pile(e, i, p) || ground(p.x, p.z) > -1.17) continue
    const { dx, dz, x, z, wing } = p
    all[e.basis].push({ x, z, dx, dz, a: 0.79, b: 4.414 + wing, code: e.basis })
  }
}
for (let where of [98, 554])
  all[4].push({ x: glassX() + where, z: -20312.5, dx: 1, dz: 0, a: 5, b: 16.5, code: 4 })
console.log(
  'Distribution',
  all.map((x) => x.length),
)
let samples = [],
  rays = 0,
  inView = 0,
  short = 0,
  bow = 0,
  sides = 0,
  endcap = 0,
  shortest = 1e4,
  worst = 1e4,
  origin
const lines = all.flatMap((f) => {
  const j = max(1, floor(f.length / 27))
  return f.filter((p, i) => i % j === 0)
})
for (let q of lines) {
  const { x, z, dx, dz, a, b } = q
  function gap(x0, z0) {
    const u = wrap(x0 - x),
      v = z0 - z
    return max(abs(dx * u + dz * v) - a, abs(dx * v - dz * u) - b)
  }
  for (let k = 0; k < 82; k++) {
    const h = random() * PI * 2,
      t = random() * PI * 2
    const r = 1.214 + max(a, b) * 1.96 * random()
    const px = wrap(x + r * sin(t)),
      pz = z - r * cos(t)
    const u = pileContact(px, pz, h)
    if (u) assert(Number.isFinite(u.gap + u.px + u.pz + u.nx + u.nz) && abs(hypot(u.nx, u.nz) - 1) < 1e-5)
    const check = (f, w) => {
      const rest = gap(px + f * sin(h) + w * cos(h), pz - f * cos(h) + w * sin(h))
      if (rest < -0.014) assert(u, JSON.stringify({ q, k, h, px, pz, f, w, rest }))
      samples.push(rest)
    }
    for (const [f, w] of skiff) {
      check(f, -w)
      check(f, 0)
      check(f, w)
    }
    if (!openWater(px, pz) || u) continue
    for (let phase = 0; phase < 3; phase++) {
      const yaw = phase === 0 ? t : phase === 1 ? t + 0.128 : random() * PI * 2
      const p = {
        x: px,
        z: pz,
        heading: h,
        yaw,
        pitch: -random() * 1.36 + 0.14,
        roll: 0.063,
        bob: 0.06,
        v: random() * 24.7,
      }
      const view = followSkiff(p, [0.43, 1.71, 2.54][phase], 57 + random() * 21)
      const run = hypot(px - view.x, pz - view.z)
      const bound = clearArm(px, pz, -sin(yaw), cos(yaw), 20)
      assert(Number.isFinite(run + view.y + view.pitch) && abs(view.pitch) < 1.55 && view.y >= 0.363)
      if (run < 4) short++
      shortest = min(run, shortest)
      if (bound < 19.999) inView++
      if (q.code !== 4 && roadGap(px, pz) < 5.25) assert(view.y < 2.159 && view.y > 0.362)
      for (let d = 0; d <= 40; d++) {
        const vx = px + ((view.x - px) * d) / 40,
          vz = pz + ((view.z - pz) * d) / 40
        const m = gap(vx, vz)
        if (m < worst) {
          worst = m
          origin = { p, q, view, d, run, bound }
        }
        if (m < 0.233) assert.fail(JSON.stringify({ p, q, view, d, run, bound, m }))
      }
      rays++
    }
  }
}
console.log({ points: samples.length, rays, inView, shortest, short, worst })
const impacts = []
for (const f of all)
  for (let n = 0; n < min(4, f.length); n++) {
    const q = f[floor((n * f.length) / 4)]
    const { x, z, dx, dz, a, b } = q
    for (let hz of [20, 30, 60, 120])
      for (let ang of [-0.53, 0, 0.321, 0.658])
        for (let side of [-1, 1]) {
          const yaw = atan2(dx, -dz) + ang + (side < 0 ? PI : 0)
          const r = (a + 5.6) / cos(ang)
          const p = {
            x: wrap(x - sin(yaw) * r),
            z: z + cos(yaw) * r,
            yaw,
            heading: yaw,
            mode: 'boat',
            v: 23,
            now: 18,
            boat: { steer: 0, throttle: 1, pitch: 0, started: 0 },
            pitch: 0,
            bob: 0,
            roll: 0,
          }
          if (!openWater(p.x, p.z) || pileContact(p.x, p.z, p.heading)) continue
          let hit,
            closest = 99,
            stop
          for (let k = 0; k < 0.481 * hz; k++) {
            p.now += 1 / hz
            sail(p, 1 / hz, +!hit, 0, true, false)
            let u = pileContact(p.x, p.z, p.heading)
            assert(!u?.gap, JSON.stringify({ p, q, ang, k, hz, u }))
            const lateral = wrap(p.x - q.x) * dx + (p.z - q.z) * dz
            closest = min(closest, -lateral * side - a)
            if (p.boat.fender && !hit) {
              hit = { ...p.boat.fender, v: p.v, sway: p.boat.sway, kick: p.boat.kick }
              stop = -lateral * side - a
            }
          }
          if (hit && hit.sway == null && abs(q.z) > 49980) {
            // The navigable limit at the end glass precedes this last pier.
            assert(closest > 3.6 && abs(p.z) <= 49980 && hit.speed > 20)
            endcap++
            continue
          }
          assert(hit && Number.isFinite(hit.sway), JSON.stringify({ p, q, side, hz, ang, closest, hit }))
          impacts.push({ ang, hz, side, ...hit, q, closest, stop })
          if (!ang) {
            bow++
            assert(
              abs(stop - 4.132) < 0.041 && hit.v < 0,
              JSON.stringify({ q, p, ang, hz, side, stop, hit }),
            )
          } else sides++
        }
  }
const glance = impacts.filter((h) => abs(h.ang) > 0.52)
console.log({
  bow,
  sides,
  endcap,
  hits: impacts.length,
  glance: glance.length,
  meanSway: glance.reduce((s, a) => s + abs(a.sway), 0) / glance.length,
  meanKick: glance.reduce((s, a) => s + abs(a.kick), 0) / glance.length,
  meanV: glance.reduce((s, a) => s + a.v, 0) / glance.length,
})
fs.writeFileSync('qa/lab/pilings.json', JSON.stringify({ impacts, rays, inView, origin, shortest, worst }))
assert(bow > 31 && sides > 80 && inView > 305 && worst > 0.224)
