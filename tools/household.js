import { lensDrop } from '../src/borough/suites/census.js'
// The home simulation is deterministic at walking speed, after a timer
// tick and after a background tab resumes. Exercise real shelf positions,
// controls, reset behavior and both records without starting a renderer.
import assert from 'node:assert/strict'
import { atHome, household, elapse, settle, command } from '../src/borough/suites/home.js'
import { hitSlot } from '../src/borough/suites/museum.js'
import { cabinetSlot } from '../src/borough/suites/study.js'
import { walkable } from '../src/borough/suites/plan.js'
import { advanceSun } from '../src/borough/dawn/hours.js'
import { sleeve } from '../src/borough/suites/records.js'
import { installation } from '../src/borough/suites/air.js'
const { PI, abs, atan2 } = Math
for (let i = 0; i < 24; i++) {
  const { x, y, z } = cabinetSlot(i)
  const px = -4.076
  assert.ok(walkable(px, z, 0))
  for (let spot of [0.116, 0.213, 0.37]) {
    const here = { x: px, y: 1.72, z, yaw: -PI / 2, pitch: atan2(y + spot - 1.72, px + 5.24) }
    assert.equal(hitSlot(here), i)
    assert.equal(hitSlot({ ...here, yaw: PI / 2 }), -1)
  }
}
const aim = [
  [-0.644, -1.856, PI, -0.126, 0, 'curtains'],
  [1.3, -9.845, 0.169, -0.324, 0, 'switch'],
  [-3.954, -9.683, 0.019, -0.472, 0, 'kitchen'],
  [-3.672, -9.439, 0.418, -0.366, 0, 'kettle'],
  [4.238, -9.439, 1.266, 0.012, 0, 'crossing'],
  [4.438, -9.372, 1.499, 0.012, 0, 'bloom'],
  [4.677, -9.235, 1.123, -0.69, 0, 'deck'],
  [-2.123, -3.061, -1.761, 0.533, 0, 'frame0'],
  [-1.963, -7.918, 0.024, 0.112, 3.372, 'frame1'],
  [2.54, -9.109, 0.164, 0.147, 0, 'frame2'],
  [1.831, -9.819, 0.039, -0.512, 3.372, 'basin'],
  [2.132, -9.477, 0.668, -0.497, 3.372, 'bath'],
  [-1.126, -7.343, -0.341, -0.41, 3.372, 'rest'],
  [-4.193, -10, 0.684, -0.471, 3.372, 'bedLight'],
]
for (let [x, z, yaw, pitch, level, target] of aim) {
  assert.ok(walkable(x, z, level), target + ' blocked')
  assert.equal(atHome({ x, y: level + 1.72, z, yaw, pitch }), target)
  assert.equal(atHome({ x, y: level + 1.72 - lensDrop(level + 1.72), z, yaw, pitch }), target)
}
for (let fps of [7, 30, 60, 144]) {
  const s = household()
  const p = { now: 0, deck: { suite: true, id: 'guild0' }, mode: 'walk' }
  const settings = { hour: 22 }
  const act = (key) => command(key, s, p, settings).use()
  function forward(span) {
    for (let j = 1; j <= span * fps; j++) {
      p.now += 1 / fps
      elapse(s, p.now)
      advanceSun(p, settings, 1 / fps)
    }
  }
  elapse(s, 0)
  act('curtains')
  act('kitchen')
  act('basin')
  act('bath')
  act('kettle')
  act('crossing')
  forward(3)
  assert.equal(s.pull, 1)
  assert.ok(s.steam > 0.474)
  assert.ok(s.play && s.speed === 1 && s.arm === 1)
  assert.ok(abs(s.level - 0.078) < 0.01)
  act('rest')
  forward(8)
  assert.equal(s.whistle, 1)
  assert.equal(settings.hour, 6 + 34 / 60)
  act('tea')
  assert.equal(p.tasting.kind, 17)
  assert.equal(s.boiled, false)
  act('bloom')
  assert.equal(s.album, 1)
  assert.equal(s.play, true)
  act('bloom')
  assert.equal(s.play, false)
  act('switch')
  act('rest')
  act('curtains')
  forward(9)
  assert.equal(settings.hour, 18 + 22 / 60)
  assert.equal(s.light, 0)
  assert.equal(s.pull, 0)
  assert.ok(!s.bath && s.level >= 0.386)
  act('bath')
  forward(15)
  assert.equal(s.level, 0)
  assert.equal(s.kitchen, false)
  assert.equal(s.basin, false)
  act('kettle')
  act('bath')
  act('deck')
  settle(s)
  assert.ok(!s.bath && !s.kettle && !s.play && !s.kitchen && !s.basin)
}
for (let i of [0, 1]) {
  const song = sleeve(i)
  let last = -1
  for (let e of song.events) {
    assert.ok(e.t >= last && e.t < song.length)
    assert.ok(e.hold > 0 && isFinite(e.key) && e.gain >= 0)
    assert.ok(e.sample >= 0 && e.sample < 13)
    last = e.t
  }
  console.log('Record', i + 1, song.events.length, 'events', song.length.toFixed(1), 'seconds')
}
const { air, cloth } = installation()
for (let g of [air, cloth]) {
  const { position, fitting } = g.attributes
  assert.equal(position.count, fitting.count)
  const ids = g.index.array
  for (let i = 0; i < ids.length; i += 3) {
    const k = fitting.getX(ids[i])
    assert.equal(fitting.getX(ids[i + 1]), k)
    assert.equal(fitting.getX(ids[i + 2]), k)
    assert.equal(k === 1, g === cloth)
  }
}
console.log('Household', aim.length, 'walkable controls, 72 shelf rays, 4 frame rates')
