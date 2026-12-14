import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { C, wrap, setHeightMap, raw } from '../src/land.js'
import { bell } from '../src/bell/survey.js'
import { stationMeshes } from '../src/bell/model.js'
import { openPaths, routes } from '../src/bell/routing.js'
import { gardenBlocked, precinct, relocate } from '../src/bell/clearance.js'
import { action } from '../src/bell/actions.js'
import { barrel, createExhibit, exhibit, slice, surveyStops } from '../src/bell/section/bearing.js'
import { bandRings } from '../src/orbit.js'
const tau = Math.PI * 2
setHeightMap(readFileSync(process.argv[2]))
const parts = stationMeshes()
for (const [g, , t] of parts) precinct.register(relocate(g.userData.bounds || [], t.repeat))
openPaths(parts[0][2].nav)
const screen = parts.find((a) => a[2].cartography)[0]
const a = screen.attributes.position,
  uv = screen.attributes.uv
let checked = 0
for (let i = 0; i < a.count - 4; i++) {
  const x = a.getX(i) - exhibit[0],
    y = a.getY(i) - bell.gallery - slice.base,
    z = a.getZ(i) - exhibit[2]
  const angle = uv.getX(i) * tau
  assert(Math.abs(Math.hypot(x, y) - 0.5) < 0.00001)
  assert(Math.abs(uv.getY(i) * slice.span - z) < 1e-5)
  assert(Math.abs(Math.cos(angle) * 0.5 - x) < 1e-5)
  assert(Math.abs(Math.sin(angle) * 0.5 - y) < 1e-5)
  checked++
}
assert.equal(checked, 4 * 122 * 59)
assert(Math.abs(slice.span * 30000 - 1e5) < 1e-7)
assert(Math.abs(slice.r * 30000 * tau - C) < 1e-7)
assert(bandRings.every(([z]) => Math.abs(z / 30) < slice.span * 0.5))
let probe = 0
const p = {
  mode: 'walk',
  now: 0,
  x: bell.x + 21.481,
  y: bell.top + bell.gallery + 1.72,
  z: bell.z + exhibit[2],
  yaw: 1.57,
}
const walk = routes().walk([0, 0, 27], [21.481, bell.gallery, exhibit[2]], 0.394)
assert(walk.length > 2)
assert(!gardenBlocked(p.x, p.y, p.z, 0.31))
assert(gardenBlocked(bell.x + exhibit[0], p.y, p.z, 0.2))
assert(!barrel.action({ ...p, mode: 'fly' }))
assert(!barrel.action({ ...p, y: bell.top + 1.72 }))
assert(!barrel.action({ ...p, cafeSeat: true }))
for (let index = 0; index < surveyStops.length; index++) {
  const state = barrel.pose(p.now),
    current = surveyStops[index]
  assert.equal(state.i, index)
  const x = (state.turn + slice.focus / tau) * C
  assert(Math.abs(wrap(x - current.x)) < 1e-6)
  assert(Math.abs(current.z) < 50000)
  const u = exhibit[0] + Math.cos(slice.focus) * (slice.r - Math.max(raw(x, current.z), 0) * 0.0001433)
  const h = slice.base + Math.sin(slice.focus) * (slice.r - Math.max(raw(x, current.z), 0) * 0.0001433)
  for (let view of [20.441, 21.35, 22.243]) {
    const polar = (exhibit[0] - view) / (u - view)
    const axis = 1.72 + (h - 1.72) * polar
    assert(axis < slice.base - 0.061, 'locator hidden by axial light')
    const front = (exhibit[0] - 0.417 - view) / (u - view)
    const edge = 1.72 + (h - 1.72) * front
    assert(edge > 0.919, 'locator hidden by lip')
    probe++
  }
  const next = surveyStops[(index + 1) % surveyStops.length]
  const tool = action(p)
  assert.equal(tool.label, 'Locate ' + next.name)
  assert(tool.use().startsWith(next.name))
  p.now += 2
}
let peak = 0,
  events = 0
const drum = createExhibit()
for (let i = 0; i < 737; i++) {
  const now = i * 0.35372
  const current = drum.pose(now)
  const target = drum.change(now, i % 3 ? 1 : -1)
  assert.equal(drum.pose(now).point, target)
  assert(Math.abs(current.centre - drum.pose(now).centre) < 0.000001)
  const end = drum.pose(now + 1.7)
  const angle = Math.abs((end.centre - current.centre) * tau)
  peak = Math.max(angle, peak)
  assert(angle <= Math.PI + 0.0001)
  assert(Math.abs(wrap(end.centre * C - target.x)) < 1e-7)
  for (let j = 0; j <= 60; j++) {
    const v = drum.pose(now + j / 46).centre
    assert(
      v >= Math.min(end.centre, current.centre) - 1e-9 && v <= Math.max(end.centre, current.centre) + 1e-9,
    )
    events++
  }
}
console.log({ checked, probe, peak, events, nodes: walk.length })
