import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import { ground, floor, setHeightMap } from '../src/land.js'
import {
  enterTerminal,
  terminalDoor,
  terminalAt,
  insideLaunch,
  departure,
  terminalSeat,
  coordinates,
  lock,
  south,
  southWalls,
  lounges,
} from '../src/south.js'
import { info, deckAction, onDeck, recallDeck, takeLift, liftStep } from '../src/decks.js'
import { seating, takeSeat, sitting, standUp } from '../src/roastery.js'
import { roadsideBarrier } from '../src/fences.js'
import { launchHall } from '../src/launchHall.js'
import { lightTiles, lightCoordinates, atlasSize } from '../src/hallUV.js'
import { skyLift } from '../src/skyLift.js'
import { pilotRig, pilotPose, anchors } from '../src/pilot.js'
import { footAnchor, shinLength } from '../src/pedals.js'
import { wrist } from '../src/grip.js'
setHeightMap(readFileSync(process.argv[2] || '/tmp/heights'))
const { min, max, abs, hypot, PI, sin, cos } = Math
const gate = info(south)
const x = (u) => south.x + south.scale * u,
  z = (v) => south.z + v
const at = (u, v) => ({
  mode: 'walk',
  x: x(u),
  z: z(v),
  deck: south,
  y: south.top + 1.72,
  yaw: 0.87,
  pitch: 0,
})
const p = { ...terminalDoor, mode: 'walk' }
enterTerminal(p)
assert(departure(p) && insideLaunch(p))
assert(Math.abs(p.y - south.top - 1.72) < 1e-8)
let lifts = 0,
  steps = 0,
  bench = 0,
  approach = 0
for (let i = 0; i < 23; i++) {
  const now = 1 / (i * 7 + 15)
  for (let direction of [-1, 1]) {
    const before = p.y
    takeLift(p)
    assert(p.lift && p.deck === south && !insideLaunch(p) && p.lift.up === direction > 0)
    let y = before
    for (let k = 0; p.lift; k++) {
      liftStep(p, now)
      assert(k * now < south.span + 0.01)
      assert((p.y - y) * direction > -0.000001)
      y = p.y
      assert(!p.lift || abs(gate.x - p.x) + abs(gate.z - p.z) < 0.00001)
      if (p.lift) assert(!departure(p))
      steps++
    }
    assert(direction === 1 ? p.deck === south : !p.deck)
    assert(deckAction(p) === south)
    if (direction === 1) {
      assert(onDeck(south, p.x, p.z))
      assert(abs(p.y - south.top - 1.72) < 0.000001)
      assert(abs(p.yaw - PI) < 1e-8)
    }
    lifts++
  }
}
for (let k = 0; k <= 480; k++) {
  const a = gate.x - 23.8 + k * 0.05,
    b = gate.z - 3.8
  const h = floor(a, b) + 1.72
  assert(!roadsideBarrier(a, h, b, 0.28))
  assert(!southWalls(a, h, b, 0.28))
  assert(ground(a, b) <= h - 1.7)
  approach++
}
for (let k = -20; k <= 20; k++)
  for (let j = 0; j < 120; j++) {
    const a = gate.x + k * 0.055,
      b = gate.z - 3.8 + j * 0.039
    assert(!southWalls(a, floor(a, b), b, 0.28))
    approach++
  }
// Flood through the deck in quarter-metre steps. Every navigable cell
// has a path to the elevator. The hull well and kiosks stay unreachable.
const width = 405,
  height = 258,
  cells = width * height
const grid = new Uint8Array(cells)
function id(u, v) {
  return Math.round(u * 4) + 202 + width * (Math.round(v * 4) + 133)
}
let open = 0
for (let i = 0; i < cells; i++) {
  const u = ((i % width) - 202) / 4,
    v = (Math.floor(i / width) - 133) / 4
  const a = onDeck(south, x(u), z(v))
  assert(a === terminalAt(x(u), z(v)))
  if (a) ((grid[i] = 1), open++)
}
let queue = [id(0, -31.25)]
grid[queue[0]] = 2
for (let i = 0; i < queue.length; i++) {
  let u = queue[i]
  for (let d of [1, -1, width, -width]) {
    if (grid[u + d] === 1) (queue.push(u + d), (grid[u + d] = 2))
  }
}
assert.equal(queue.length, open)
assert(open > 58000)
assert(!terminalAt(x(0), z(4.5)) && !terminalAt(x(lock.x), z(lock.z)))
for (let k = 0; k < 128; k++) {
  const v = -31.4 + 0.277 * k
  assert(onDeck(south, x(0.11), z(v)))
  assert(departure(at(0.11, v)) === v >= -8.88)
}
for (const l of lounges) {
  for (let i = -3; i <= 3; i++) {
    const p = at(l.x + i * 1.106, l.z + l.d * 1.881)
    const q = seating(p),
      from = { ...p }
    assert(onDeck(south, p.x, p.z))
    assert(!departure(p))
    assert(q && q.spot.terminal)
    assert(takeSeat(p))
    for (let k = 0; k < 57; k++) sitting(p, 1 / 60)
    assert(p.cafeSeat?.t === 1)
    assert(abs(p.y - south.top - 1.271) < 0.000001)
    assert(abs(p.x - from.x) < 1e-8)
    assert(abs(p.z - z(l.z + l.d * 0.16)) < 0.000001)
    standUp(p)
    assert(!p.cafeSeat)
    for (let a of ['x', 'y', 'z', 'yaw', 'pitch']) assert.equal(p[a], from[a])
    bench++
  }
}
assert.equal(bench, 42)
let bad = at(2, 18)
recallDeck(bad, south.id)
assert(departure(bad))
const rig = pilotRig(),
  v = new T.Vector3(),
  joint = new T.Vector3()
let error = 0,
  worst = 0,
  bones = 0
for (let k = 0; k <= 4000; k++) {
  const t = k * 0.173
  const gate =
    k % 2 ? { age: min(t, 62), total: 62.4, inbound: k % 4 === 1, speed: 365 * abs(sin(t)) } : null
  const p = {
    pod: { thrust: cos(t) * 0.5 + 0.5, gate },
    vy: sin(t * 2.316) * 4,
    roll: cos(t * 1.163) * 0.095,
  }
  pilotPose(rig, p, t)
  for (let i of [0, 6]) {
    v.set(...wrist).applyMatrix4(rig[i])
    joint.set(0, -0.309, 0).applyMatrix4(rig[i + 2])
    error = max(error, v.distanceTo(joint))
    v.set(0, -0.323, 0).applyMatrix4(rig[i + 1])
    joint.setFromMatrixPosition(rig[i + 2])
    error = max(error, v.distanceTo(joint))
    v.set(...footAnchor).applyMatrix4(rig[i + 5])
    joint.set(0, -shinLength, 0).applyMatrix4(rig[i + 4])
    error = max(error, v.distanceTo(joint))
    v.set(...anchors[i === 6 ? 1 : 0])
    joint.setFromMatrixPosition(rig[i])
    worst = max(worst, abs(v.distanceTo(joint) - 0.187))
    bones += 4
  }
}
assert(error < 0.000001 && worst < 0.000001)
const hall = launchHall(),
  mast = skyLift()
for (let b of [hall, mast]) {
  const g = b.build()
  assert(g.index.count === g.getAttribute('position').count * 1.5)
  assert(g.index.array.every((i) => i < g.getAttribute('position').count))
  assert(g.getAttribute('position').array.every(Number.isFinite))
}
const map = lightTiles(hall)
assert(map.end < atlasSize)
assert(lightCoordinates(hall).every((x) => x >= 0 && x <= 1))
console.log({
  height: south.top - gate.bottom,
  approach,
  lifts,
  steps,
  open,
  bench,
  bones,
  error,
  worst,
  panels: hall.i.length / 6,
  shaft: mast.i.length / 6,
  lightmap: map.pixels,
})
