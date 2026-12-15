import { pleasure } from '../src/downtown/company.js'
import { pickSpan, highWalks } from '../src/downtown/atlas.js'
// Cross every high footbridge in both directions including both lift
// trips, a save and reload at each metre, and landing from a free flight.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { ground, setHeightMap, wrap, urban } from '../src/land.js'
import { Batch } from '../src/batch.js'
import { loadCargo, unloadCargo } from '../src/cargo.js'
import { pillar } from '../src/viaduct.js'
import { takeLift, deckAction, landTower, recallDeck, onDeck, liftStep } from '../src/decks.js'
import { premise, concourses, roofById, skyLobby, nextGarden, roofWalk } from '../src/cityPlans.js'
import { walkWidth, bridgeHeight, over, levelAt, offsetX } from '../src/downtown/link.js'
import { gardenWalk, gardenRail } from '../src/downtown/skywalk.js'
import { terrace } from '../src/shopFloor.js'
import { podium } from '../src/podium.js'
const { abs, ceil, max, min } = Math
setHeightMap(readFileSync(process.argv[2]))
const counters = {
  towns: 0,
  links: 0,
  long: 0,
  trips: 0,
  points: 0,
  landings: 0,
  resumes: 0,
  wrapped: 0,
  pieces: 0,
  detail: 0,
  parapets: 0,
}
const styles = [0, 0, 0, 0]
const faces = new Set()
let guests = 0,
  minSpace = 20
function travellers(d) {
  const q = d.link
  const step = 0.115
  const p = { x: q.x0 + q.span * 0.516, z: q.z }
  const old = []
  for (let t = 0; t < q.span * 2.21 + 18; t += step) {
    let k = 0,
      previous = null
    pleasure(d, p, t, ({ actor, pose, who }, x, z, phase, angle, speed) => {
      faces.add(actor)
      const r = nextGarden(d, x)
      const h = bridgeHeight(r, x, z)
      assert(Number.isFinite(x + z + phase + angle + speed + pose.grade.u + pose.grade.v))
      assert(pose.local[0].skywalk !== q.id)
      assert(Math.abs(pose.base - h - 0.009) < 0.002)
      assert(roofWalk(r, x, z))
      if (previous) minSpace = min(minSpace, Math.hypot(previous.x - x, previous.z - z))
      if (old[k]) {
        const before = old[k]
        assert(Math.hypot(x - before.x, z - before.z) < 1.342 * step)
        assert(abs(angle - before.angle) < 0.327)
      }
      old[k++] = previous = { x, z, angle }
      guests++
    })
  }
}
for (let p of highWalks()) {
  let visitor = { x: p.x, z: p.z }
  recallDeck(visitor, p.deck)
  assert.equal(visitor.deck.link.id, p.skywalk)
  assert(abs(visitor.y - p.level - 1.72) < 0.001)
}
let length = 0,
  clear = 1e4,
  air = 1e4,
  peak = 0,
  grade = 0,
  high = 0,
  maxReach = 0,
  largest = 0,
  under = 0
const issues = [],
  ids = new Set()
function checkMesh(q, detail) {
  const B = new Batch(true)
  if (detail) gardenRail(B, q)
  else gardenWalk(B, q, 2)
  const payload = loadCargo([[B.build(), null, 'skywalk']])
  const [[g]] = unloadCargo(payload.shipment)
  assert(g.boundingSphere.radius > 16)
  for (let attr of Object.values(g.attributes)) assert(attr.array.every(Number.isFinite))
  if (detail) counters.detail += B.p.length / 12
  else counters.pieces += B.p.length / 12
  largest = max(largest, B.p.length / 12)
  for (let k = 0; k < B.p.length; k += 3) {
    const x = B.p[k] - q.x0
    const z = abs(B.p[k + 2] - q.z)
    const y = B.p[k + 1] - q.from - levelAt(q, x)
    // Keep a standing and jumping visitor away from ridges, heads of
    // bolts and any rail pieces at the ends of the walk.
    if (z < walkWidth + 0.23 && y > 0.12) {
      air = min(air, y)
      if (y < 2.748 && issues.length < 8) issues.push([q.id, q.style, x, y, z])
    }
    if (y > 0.127 && y < 2.207) clear = min(z - walkWidth, clear)
    under = min(under, y)
  }
  if (detail) {
    const signs = []
    for (let i = 3; i < B.c.length; i += 16) {
      const m = B.c[i]
      if (m >= 160 && m <= 163) signs.push(m - 160)
    }
    assert.deepEqual(signs, [q.right, q.left, q.right, q.left])
  }
}
function doors(d) {
  const B = new Batch()
  podium(B, d, new Batch())
  const detail = terrace(d)
  for (let array of [B.p, detail.attributes.position.array]) {
    // The roof passage must be open all the way to the guardrails.
    // Check the centre of each quad as well as its four corners.
    for (let k = 0; k < array.length; k += 12) {
      for (let j = 0; j <= 4; j++) {
        const comp = (i) =>
          j === 4
            ? (array[k + i] + array[k + 3 + i] + array[k + 6 + i] + array[k + 9 + i]) * 0.25
            : array[k + j * 3 + i]
        const x = (d.a - comp(0)) * d.side
        if (abs(x - d.rx) > 0.23) continue
        const y = comp(1) - d.roof
        if (y < 0.084 || y > 2.446) continue
        assert(abs(comp(2) - d.b) > 1.789, d.id + ' rail at ' + [x, y, comp(2) - d.b])
        counters.parapets++
      }
    }
  }
}
function cross(start, end) {
  const q = start.link
  const who = {
    x: start.a + start.side * (start.width - 2.517),
    z: start.b,
    y: start.floor + 1.72,
    mode: 'walk',
    yaw: -start.side * Math.PI * 0.5,
  }
  assert.equal(deckAction(who)?.id, start.id)
  takeLift(who)
  liftStep(who, start.span + 0.3)
  assert.equal(start.id, who.deck.id)
  assert.equal(who.lift, null)
  const passes = ceil(abs(end.x - start.x) * 10)
  let y = who.y
  for (let j = 0; j <= passes; j++) {
    const t = j / passes
    const x = wrap(start.x + (end.x - start.x) * t)
    const z = start.b
    assert(onDeck(who.deck, x, z, y))
    who.deck = nextGarden(who.deck, x)
    who.x = x
    const d = who.deck
    const h = bridgeHeight(d, x, z)
    const distance = offsetX(q, x)
    const measured = q.from + levelAt(q, distance)
    assert(abs(h - measured) < 1e-5)
    assert(h - ground(x, z) > 17.19)
    assert(!pillar(x, z, 5.6))
    grade = max(grade, abs(h + 1.72 - y) * 10)
    assert(abs(h + 1.72 - y) < 0.024)
    y = who.y = h + 1.72
    counters.points++
    if (over(q, x, z)) {
      assert(roofWalk(d, x, z + 1.512) && roofWalk(d, x, z - 1.512))
      assert(!roofWalk(d, x, z + 1.612) && !roofWalk(d, x, z - 1.612))
      const clearance = h - max(ground(x, z + 2.83), ground(x, z - 2.83))
      high = max(high, clearance)
      if (j % 9 === 0) {
        const pilot = { mode: 'fly', x, z: z + 0.744, y: y + 9, yaw: 0.31 }
        assert.equal(skyLobby(pilot)?.id, d.id)
        landTower(pilot, d)
        assert(pilot.deck === d && pilot.mode === 'walk')
        assert.equal(pilot.x, x)
        assert(abs(pilot.y - y) < 0.001 && abs(pilot.z - z - 0.744) < 0.001)
        counters.landings++
      }
    }
    if (j % 10 === 0) {
      let reload = { x, z, y: 0.11 }
      recallDeck(reload, d.id)
      assert.equal(reload.mode, 'walk')
      assert.equal(reload.deck?.id, d.id)
      assert(abs(reload.y - y) < 0.001)
      if (abs(d.a - x) > 400) counters.wrapped++
      counters.resumes++
    }
  }
  assert.equal(who.deck.id, end.id)
  assert(abs(who.y - end.roof - 1.72) < 1e-6)
  assert.equal(deckAction(who).id, end.id)
  takeLift(who)
  assert(!who.lift.up)
  liftStep(who, end.span + 0.2)
  assert(!who.deck && !who.lift)
  assert(abs(who.y - end.floor - 1.72) < 0.011)
  counters.trips++
}
for (let i = -32; i < 32; i++)
  for (let j = -31; j < 32; j++) {
    if (!urban(i, j)) continue
    let hit = false
    for (let d of concourses(i, j).values()) {
      const q = d.link
      if (!q || q.west !== d.u) continue
      const e = premise(i, j, q.east, d.v)
      if (!hit) counters.towns++
      hit = true
      assert(e.link === q && d.side === -1 && e.side === 1)
      assert(d.lift && e.lift)
      assert(!ids.has(q.id))
      ids.add(q.id)
      const off = { x: wrap(q.x0 + q.span * 0.5), z: d.b + 5 }
      recallDeck(off, d.id)
      assert(!off.deck)
      assert(roofById(d.id, off.x, d.b))
      assert(abs(levelAt(q, q.span) - q.rise) < 1e-7)
      styles[q.style]++
      length += q.span
      peak = max(peak, q.span)
      maxReach = max(maxReach, abs(q.rise))
      if (q.span > 76) counters.long++
      counters.links++
      travellers(d)
      for (let r of [0.024, 0.333, 0.707, 0.996]) {
        const at = q.x0 + q.span * r
        const pin = pickSpan(wrap(at), q.z, 2.1)
        assert(pin && pin.skywalk === q.id)
        const user = { x: pin.x, z: pin.z }
        recallDeck(user, pin.deck)
        assert.equal(user.deck?.id, pin.deck)
        assert(abs(user.y - pin.level - 1.72) < 0.002)
      }
      checkMesh(q, false)
      checkMesh(q, true)
      doors(d)
      doors(e)
      cross(d, e)
      cross(e, d)
    }
  }
console.log({ guests, minSpace, passers: faces.size })
assert(faces.size === counters.links * 2 && minSpace > 1.43)
console.log(counters, styles, { length, peak, clear, air, high, grade, maxReach, under, largest }, issues)
assert.equal(issues.length, 0)
assert(counters.links > 125 && counters.towns > 90 && counters.long > 25)
assert(styles.every((n) => n > 20))
assert(clear > 0.24 && grade < 0.235 && under > -1.5)
