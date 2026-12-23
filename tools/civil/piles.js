import fs from 'node:fs'
import { surveyImage } from '../encode.js'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { setHeightMap, ground, R, C } from '../../src/land.js'
import { lineColours, rings, supportX, pillar } from '../../src/viaduct.js'
import { assemblies, pierPlan, cabinHeight, elevationOf, place } from '../../src/civil/plan.js'
import { rotor, digit, logo, shutter } from '../../src/civil/pile.js'

setHeightMap(process.argv[2] ? fs.readFileSync(process.argv[2]) : surveyImage().rgba)
const { abs, cos, sin, sqrt, min, max } = Math
const piers = pierPlan()
const catalog = assemblies()
assert.equal(piers.length, 128)
assert.equal(catalog.length, 5)
const ids = new Set(),
  colours = new Set()
let travel = 0,
  maximum = 0,
  accel = 0,
  poses = 0
for (let i = 0; i < piers.length; i++) {
  const post = piers[i]
  const { x, z, base, id, line } = post
  assert.equal(rings[line], z)
  assert.equal(supportX((i % 32) - 16), x)
  assert.equal(id, i)
  assert.equal(base, max(0, ground(x, z)))
  const coat =
    Math.round(255 * post.red) * 65536 + Math.round(255 * post.green) * 256 + Math.round(255 * post.blue)
  assert.equal(coat, lineColours[line])
  ids.add('BHSC'[line] + ((id % 32) + 1))
  colours.add(coat)
  const stops = [119.8 + base, 329.6 + 0.68 * base, 751.9 + 0.27 * base, 927.5]
  const dwell = [0, 0, 0, 0],
    clock = -id * 27.451
  let last = 0,
    v0 = 0,
    run = 0
  for (let j = 0; j <= 174 * 24; j++) {
    const t = j / 24 + clock
    const h = cabinHeight(post, t)
    assert(abs(cabinHeight(post, t + 174) - h) < 1e-8)
    assert(h >= stops[0] - 1e-8 && h <= stops[3] + 1e-8)
    if (j) {
      const speed = 24 * (h - last)
      assert((j <= 87 * 24 ? speed : -speed) >= -1e-9)
      maximum = max(maximum, abs(speed))
      accel = max(accel, 24 * abs(speed - v0))
      v0 = speed
      run += abs(last - h)
    }
    for (let s = 0; s < 4; s++) if (abs(stops[s] - h) < 1e-7) dwell[s]++
    last = h
    poses++
  }
  assert(dwell.every((n) => n >= 8 * 24))
  assert(abs(run - 2 * (927.5 - stops[0])) < 1e-5)
  travel += run
}
assert(maximum < 15.37 && accel < 5.41)
assert.equal(ids.size, 128)
assert.equal(colours.size, 4)

const carrier = { x0: Infinity, y0: Infinity, z0: Infinity, x1: -Infinity, y1: -Infinity, z1: -Infinity }
let signs = 0,
  localPanels = 0,
  vents = 0,
  plates = 0
for (const { kind, shape } of catalog) {
  const { position: p, spring: s, tint: c, uv } = shape.attributes
  assert.equal(p.count, s.count)
  assert.equal(p.count, c.count)
  assert.equal(p.count, uv.count)
  assert.equal(shape.index.count, p.count * 1.5)
  assert(shape.index.array.every((v) => v >= 0 && v < p.count))
  for (const a of Object.values(shape.attributes)) assert(a.array.every(Number.isFinite))
  for (let i = 0; i < p.count; i += 4) {
    const check = s.getY(i)
    const m = c.getW(i)
    if (m === digit && kind === 'services' && !check) localPanels++
    else if (m === digit || m === logo || m === shutter) signs++
    if (m === rotor) vents++
    for (let j = i; j < i + 4; j++) {
      assert.equal(s.getY(j), check)
      assert.equal(s.getZ(j), s.getZ(i))
      assert.equal(s.getW(j), s.getW(i))
      assert.equal(c.getW(j), m)
      assert(Math.hypot(s.getZ(j), s.getW(j)) <= 1.000001)
      if (check) {
        assert.equal(s.getX(j), 0)
        const x = p.getX(j),
          y = p.getY(j),
          z = p.getZ(j)
        carrier.x0 = min(carrier.x0, x)
        carrier.x1 = max(carrier.x1, x)
        carrier.y0 = min(carrier.y0, y)
        carrier.y1 = max(carrier.y1, y)
        carrier.z0 = min(carrier.z0, z)
        carrier.z1 = max(carrier.z1, z)
      }
    }
    plates++
  }
}
assert.equal(vents, 21)
assert.equal(signs, 17)
assert.equal(localPanels, 16)
assert(carrier.x0 > 55.17 && carrier.x1 < 81)
assert(carrier.z0 > -15.34 && carrier.z1 < 15.34)
assert(carrier.y0 > -14 && carrier.y1 < 16.3)

// Fit every plate to all grades. For a moving corner the maximum squared
// distance from the culling sphere centre is attained at a stop, since
// that distance is convex in the radial coordinate. Each GPU triangle
// lies inside the convex hull of its corners even at the longitude seam.
let probes = 0,
  points = 0,
  running = 0,
  tracks = 0,
  foundation = 0,
  rollers = 0,
  cabinets = 0,
  panelGap = Infinity
const reach = {}
const view = new Vector3()
for (const section of catalog) {
  const { kind, shape, radius } = section
  const { position: p, spring: s } = shape.attributes
  let extent = 0
  for (const post of piers) {
    const { base } = post
    const low = 119.8 + base,
      high = 927.5,
      h = elevationOf(kind, base)
    for (const u of [-C / 2, -C / 2 - 0.31, 0, post.x, C / 2 + 0.43]) {
      const eye = { x: u, y: 21 + 0.787 * h, z: -post.z * 0.523 }
      place(section, post, eye, sin(u / R), cos(u / R), view)
      const a = (post.x - u) / R
      assert(abs(view.x - (R - h) * sin(a)) < 1e-7)
      assert(abs(view.y - (h - eye.y + (R - h) * (1 - cos(a)))) < 1e-7)
      assert.equal(view.z, post.z - eye.z)
      probes++
    }
    for (let i = 0; i < p.count; i += 4) {
      const car = s.getY(i)
      let x0 = Infinity,
        y0 = Infinity,
        z0 = Infinity,
        x1 = -Infinity,
        y1 = -Infinity,
        z1 = -Infinity
      for (let j = i; j < i + 4; j++) {
        const x = p.getX(j),
          z = p.getZ(j),
          y = p.getY(j) + base * s.getX(j)
        x0 = min(x0, x)
        x1 = max(x1, x)
        z0 = min(z0, z)
        z1 = max(z1, z)
        y0 = min(y0, y + car * low)
        y1 = max(y1, y + car * high)
        const offset = 2 * (R - h) * (1 - cos(x / R))
        for (let k = 0; k <= car; k++) {
          const alt = y + (car ? (k ? high : low) : 0)
          const d = (alt - h) ** 2 + (R - alt) * offset + z * z
          extent = max(extent, d)
          points++
        }
        if (y + car * low <= base + 68.01) {
          assert(pillar(post.x + x, post.z + z))
          assert(abs(x) < 81.999 && abs(z) < 204.499)
          foundation++
        }
      }
      if (kind === 'services' && !car && shape.attributes.tint.getW(i) === digit) {
        // Each small junction box is readable from the ledge. The whole
        // cabinet fits between the skin of the leg and the return of the
        // outer mast, even at the shortest telescoped span.
        const deck = 0.5 * (y0 + y1) - 2.027
        const jig = (y) => 88 + (881 * (y - base - 88)) / (881 - base)
        const leg = 160 - (94.92 * (jig(deck) - 83)) / 890
        const mast = 160.21 - (93.07 * (jig(deck + 2.7) - 85)) / 872 + 4.58 * Math.hypot(1, 93.07 / 872)
        const centre = abs((z0 + z1) / 2 - 0.112 * Math.sign(x0))
        const room = min(mast - centre - 1.211, centre - 1.211 - leg)
        assert(room > 0.4, `post ${post.id}: clearance ${room}`)
        panelGap = min(panelGap, room)
        cabinets++
      }
      for (let k = -1; k <= 1; k += 2) {
        // A generous loading gauge surrounds both streams.
        assert(y0 > 1066 || y1 < 1048 || z0 > 23 * k + 8.5 || z1 < 23 * k - 8.5)
        tracks++
      }
      if (car) continue
      running++
      const gap = 0.041
      if (
        y0 > high + carrier.y1 + gap ||
        y1 < low + carrier.y0 - gap ||
        x0 > carrier.x1 + gap ||
        x1 < carrier.x0 - gap ||
        z0 > carrier.z1 + gap ||
        z1 < carrier.z0 - gap
      )
        continue
      // Only the two running faces touch the bogies. All tie bars,
      // clamps, cross-braces, antennas and cooling fans must clear.
      assert.equal(kind, 'rails')
      assert(x1 < 55.989 && x0 > 54.04 && y0 <= base + 88.01 && y1 >= 953.9)
      assert((z0 > 5.98 && z1 < 8.34) || (z1 < -5.98 && z0 > -8.34))
      rollers++
    }
  }
  reach[kind] = [sqrt(extent), radius]
  assert(sqrt(extent) < radius, kind + ' ' + sqrt(extent) + ' / ' + radius)
}
assert(rollers >= 128 * 2)
assert.equal(cabinets, 128 * 16)
console.log({
  posts: piers.length,
  plates,
  signs,
  localPanels,
  cabinets,
  panelGap,
  vents,
  travel,
  poses,
  maximum,
  accel,
  carrier,
  probes,
  points,
  tracks,
  running,
  foundation,
  rollers,
  reach,
})
