// Direct frame and manifest probes. Preserve a passenger's identity
// across the crossing, test both leaves of each moving door, and
// check that the player can walk the whole available aisle in either
// direction without entering the benches, grab rails or controls.
import assert from 'node:assert/strict'
import { Vector3, Triangle } from 'three'
import { Joiner } from '../../src/cays/joiner.js'
import { packets } from '../../src/cays/packetBoat.js'
import { stepsNear, tideDeck } from '../../src/cays/piers.js'
import { programme, sailing, seek } from '../../src/cays/crossing.js'
import { attitude, procession, rosters } from '../../src/cays/commute.js'
import { rideBoat, remaining, onDeck, cabins, interchange } from '../../src/cays/cruise.js'
import { ferryAction } from '../../src/cays/ferryman.js'
import { harbour, harbourFloor, links, deckAt, pier, global, quayWall } from '../../src/cays/book.js'
import { wallAt } from '../../src/cays/lots.js'
const { abs, hypot, min, max, PI, sin } = Math
let ids = 0,
  boxes = 0,
  peers = 10,
  door = 10,
  pace = 0,
  step = 0,
  err = [],
  signs = 0,
  full = 0
function check(valid, ...args) {
  if (!valid && err.length < 6) err.push(args)
}
for (let route of programme) {
  const old = []
  const q = {}
  for (let j = -1; j <= route.period * 2 * 60 + 1; j++) {
    const t = j / 60
    attitude(sailing(route.line.id, t, q), t, 0.812)
    const seen = new Map()
    procession(q, (i, x, y, z, a, speed, aboard) => {
      ids++
      check(!seen.has(i), i, t, 'duplicate')
      let p = old[i]
      if (p) {
        const speed = hypot(p.x - x, p.y - y, p.z - z) * 60
        step = max(step, speed)
        check(speed < 10.53, i, t, 'jump', speed)
      }
      for (let [k, w] of seen) {
        const dist = hypot(w.x - x, w.z - z)
        peers = min(peers, dist)
        check(dist > 0.774, t, i, k, 'gap', dist)
        boxes++
      }
      const u = (x - q.x) * q.c - (z - q.z) * q.s,
        v = (x - q.x) * q.s + (z - q.z) * q.c
      if (abs(v) < 5.1 && u >= 2.462 && u < 3.811) {
        door = min(door, 1.158 * q.gate - abs(v))
        signs++
        check(q.docked && q.gate > 0.918 && abs(v) < 0.754, t, i, 'crossing', u, v, q.gate)
      }
      if (!aboard) {
        const space = global(x, z)
        const plate = q.gate > 0.98 && abs(v) < 0.911 && u >= 3.181 && u < 3.557
        check(plate || harbourFloor(space.x, space.z) === tideDeck, t, i, 'water', x, z)
        if (u > 4.027 || abs(v) > 3.8) check(!wallAt(space.x, y + 1.57, space.z, 0.211), i, t, 'wall', u, v)
      }
      pace = max(pace, speed)
      old[i] = { x, y, z }
      seen.set(i, old[i])
    })
    check(seen.size === route.line.stops.length + 1, t, 'missing')
    full++
  }
}
console.log({ rosters, ids, full, boxes, peers, door, pace, step, signs, err })
assert.equal(err.length, 0)
let loads = 0,
  requests = 0,
  skips = 0,
  transfers = 0,
  landings = 0,
  pauses = 0,
  viewpoints = 0
const p = { now: 0, storm: 1 }
function exit(c, at) {
  const dock = c.stop()
  const { x, y, z } = dock
  const local = stepsNear(x - harbour.x, z - harbour.z)
  check(local === at, at.title, 'wrong shore')
  check(!wallAt(x, y, z, 0.344), at.title, 'blocked')
  check(ferryAction(x - harbour.x, y, z - harbour.z)?.pastime?.port === at, at.title, 'ticket')
  check(abs(y - harbourFloor(x, z) - 1.72) < 0.004, at.title, 'hover')
  landings++
}
let highest = 0,
  camera = 100
for (let r of programme) {
  const id = r.line.id
  const a = r.line.stops
  for (let period of [-1, 0, 1, 2]) {
    for (let leg of r.legs) {
      p.now = seek(id, leg.index) + period * r.period
      p.wakeClock = 0
      const c = rideBoat(leg.from, p)
      check(c.boat.gate > 0.989 && c.boat.port === leg.from && c.boat.next === leg.to, 'load', p.now, id)
      loads++
      const starting = c.boat.trip
      c.auto = false
      let t = c.timecode
      for (let i = 0; i < 50; i++) c.frame(0.067)
      pauses++
      check(t === c.timecode && c.boat.trip === starting, 'pause')
      for (let dir of [-1, 1, 1, -1]) {
        let k = c.boat.trip
        c.skip(dir)
        check(c.boat.trip === k + dir && c.boat.gate > 0.992 && !c.auto, 'skip', k, dir)
        skips++
      }
      for (let q of a) {
        c.seek(t)
        c.auto = true
        for (let involved of [false, true]) {
          c.seek(t)
          c.auto = true
          if (involved) c.frame(c.boat.departure + 3.893)
          const duration = remaining(c.boat, q)
          c.request(q)
          check(c.auto === !!duration, 'request', id, t)
          if (duration > 0) {
            c.rate = requests % 4
            c.frame((duration - 0.138) / c.speed)
            check(c.auto && c.boat.eta < 0.141, 'early', id, q.title, c.boat.eta)
            c.frame(0.184 / c.speed)
          }
          check(!c.auto && !c.goal && c.boat.docked && c.boat.port === q, 'hold', id, q.title)
          exit(c, q)
          requests++
        }
      }
      c.seek(t)
      c.frame(7.312)
      c.change()
      check(c.id !== id && !c.auto && c.hasChange, 'transfer', id)
      exit(c, interchange[1 - id])
      c.change()
      check(c.id === id && c.hasChange, 'transfer back', id)
      transfers += 2
      c.seek(t + leg.duration * 0.592)
      exit(c, leg.to)
    }
  }
  p.now = 0
  p.wakeClock = 0
  const c = rideBoat(a[0], p)
  for (let j = 0; j < r.period * 24; j++) {
    const t = j / 24
    c.seek(t)
    for (let v = 0; v < cabins.length; v++) {
      if (j % 5 === 0) c.look(0.047, 0.016)
      c.view = v
      if (v === 2) {
        if (!c.deckV) c.deckV = 2.86
        if (j % 168 === 0) c.pan = j % 336 === 0 ? PI : 0
        c.walkAisle(1 / 24, sin(t * 2.711), -0.823)
      }
      const q = onDeck(c, t, 1, j % 4 === 0 ? 0.469 : 1.856),
        eye = q.eye
      check([q.fov, q.yaw, q.pitch, eye.x, eye.y, eye.z].every(Number.isFinite), v, t, 'nan')
      viewpoints++
      if (v === 3) {
        const x = eye.x - harbour.x,
          z = eye.z - harbour.z
        if (quayWall(eye.x, eye.z, 0.711) || pier(eye.x, eye.z, 0.933)) check(false, v, t, 'shore', x, z)
        for (let b of links)
          if (
            b.long &&
            abs(b.along ? z - b.z : x - b.x) < b.width + 0.46 &&
            abs(b.along ? x - b.x : z - b.z) < b.size * 0.5
          ) {
            const S = b.along ? x : z
            const delta = deckAt(b, S) - 1.104 - eye.y
            camera = min(camera, delta)
            check(delta > 0.519, v, t, 'bridge', delta)
          }
      }
    }
  }
}
console.log({ pauses, requests, landings, transfers, skips, viewpoints, camera, err })
assert.equal(err.length, 0)
function cabin(level) {
  let near = Infinity,
    bad,
    first = [],
    points = 0
  const A = []
  packets((key, draw) => {
    if (!key.endsWith('0')) return
    const f = new Joiner(level)
    draw(f)
    const p = []
    for (let i = 0; i < f.p.length; i += 3) {
      const [x, y, z] = f.p.slice(i, i + 3)
      highest = max(highest, y)
      p.push(new Vector3(x, y, z))
    }
    for (let i = 0; i < f.i.length; i += 3) {
      const a = p[f.i[i]],
        b = p[f.i[i + 1]],
        c = p[f.i[i + 2]]
      const x0 = min(a.x, b.x, c.x),
        x1 = max(a.x, b.x, c.x)
      const y0 = min(a.y, b.y, c.y),
        y1 = max(a.y, b.y, c.y)
      const z0 = min(a.z, b.z, c.z),
        z1 = max(a.z, b.z, c.z)
      if (y1 < 1.677 || y0 > 3.659) continue
      const T = new Triangle(a, b, c)
      if (T.getArea() < 1e-9) continue
      A.push({ x0, x1, y0, y1, z0, z1, T })
    }
  })
  let hit = new Vector3(),
    pt = new Vector3(),
    k = 0
  for (let d of [-1, 1]) {
    const checkPoint = (x, y, z, r) => {
      pt.set(x, y, z * d)
      points++
      for (let t of A) {
        if (
          t.z0 > pt.z + 0.42 ||
          t.z1 < pt.z - 0.42 ||
          t.x0 > pt.x + 0.42 ||
          t.x1 < pt.x - 0.42 ||
          t.y0 > pt.y + 0.42 ||
          t.y1 < pt.y - 0.42
        )
          continue
        const gap = t.T.closestPointToPoint(pt, hit).distanceTo(pt)
        if (gap < near) {
          near = gap
          bad = [pt.toArray(), hit.toArray()]
        }
        if (gap < r && first.length < 3) first.push([gap, pt.toArray(), hit.toArray()])
        k++
      }
    }
    checkPoint(0, 3.226, 4.988, 0.331)
    checkPoint(0, 3.181, 8.071, 0.419)
    checkPoint(0, 2.918, 8.131, 0.348)
    for (let y of [1.873, 2.288, 2.819, 3.142, 3.238]) {
      for (let v = 0; v <= 75; v++) {
        const z = (v * 4.847) / 75,
          edge = z < 0.736 ? 2.129 : 0.882
        for (let u = 0; u <= 10; u++) checkPoint(-0.79 + ((edge + 0.79) * u) / 10, y, z, 0.164)
      }
    }
  }
  console.log({ level, points, touched: k, near, bad, first, highest })
  assert.equal(first.length, 0)
}
for (let i of [1, 2, 3]) cabin(i)
assert(highest < 6.39)
