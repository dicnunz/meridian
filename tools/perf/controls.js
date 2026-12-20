import assert from 'node:assert/strict'
import {
  turnAxis,
  wheelView,
  stepView,
  stepAmount,
  controls,
  releaseView,
  controlDefaults,
  readControls,
  fitControls,
} from '../../src/controls.js'
import { radial } from '../../src/controller.js'

// Integrate short and long turns using several browser and controller
// rates. Settled angle should be independent of the integration step.
let total = 0
for (const hz of [12, 18, 24, 30, 48, 50, 59, 60, 75, 90, 120, 144, 165, 240]) {
  for (const tau of [0, 0.042, 0.118]) {
    for (const stroke of [
      [1, 0.1, 0, 0.7, -1, 0.4],
      [-1, 0.042, 1, 0.66, -1, 0.1],
      [1, 0.033, 0, 0.05, 1, 0.015],
    ]) {
      const axis = turnAxis()
      let ideal = 0,
        angle = 0
      const sample = (dir, seconds) => {
        ideal += dir * seconds
        for (let left = seconds; left > 1e-9; left -= 1 / hz) {
          const dt = Math.min(left, 1 / hz)
          const length = axis(dir, dt, tau)
          assert(Math.abs(length) < dt + 0.000015)
          angle += length
          total++
        }
      }
      for (let i = 0; i < stroke.length; i += 2) sample(stroke[i], stroke[i + 1])
      sample(0, 2)
      assert(Math.abs(ideal - angle) < 1e-8)
      assert.equal(axis(0, 0.1, tau), 0)
    }
  }
}
const same = (a, b) => assert(Math.abs(a - b) < 1e-8, a + ' vs ' + b)
const p = { mode: 'walk', zoom: 1 }
const stick = { turn: 0, tilt: 0 }
let yaw = 0,
  pitch = 0
const look = (x, y) => {
  yaw += x
  pitch += y
}
function rotate(n, dir = 0, turn = 0) {
  for (let t = 0; t < n; t++) stepView(look, p, dir, turn, stick, 1 / 120)
}
for (const response of ['ease', 'pan', 'direct']) {
  Object.assign(controls, controlDefaults(), { response })
  p.zoom = 1
  yaw = pitch = 0
  rotate(3, 1)
  if (response === 'direct') same(yaw, 490 / 40)
  else assert(yaw > 0 && yaw < 490 / 43)
  rotate(240)
  same(yaw, 490 / 40)
  for (let i = 0; i < 24; i++) wheelView(p, -4)
  if (response !== 'direct') assert(p.zoom > 1 && p.zoom < Math.exp(96 * 0.0013))
  rotate(240)
  same(p.zoom, Math.exp(96 * 0.0013))
  wheelView(p, 6, 1)
  rotate(240)
  same(p.zoom, 1)
  wheelView(p, -6, 2, 1200)
  rotate(240)
  assert.equal(p.zoom, 4)
  wheelView(p, 99)
  p.zoom = 1.35
  rotate(55)
  assert.equal(p.zoom, 1.35)
  wheelView(p, NaN)
  assert.equal(p.zoom, 1.35)
  p.scope = {}
  wheelView(p, -3000)
  assert.equal(p.zoom, 16)
  p.scope = null
  wheelView(p, 3000)
  p.zoom = 1
  releaseView()
  controls.look = 150
  controls.inverted = true
  yaw = pitch = 0
  stick.tilt = 1
  rotate(120)
  same(pitch, -627 * 1.5)
  stick.tilt = 0
  rotate(21, 1, 1)
  rotate(240)
  same(yaw, 0.175 * 490 * 1.5)
  same(pitch, (0.175 * 400 - 627) * 1.5)
  rotate(5, 1)
  releaseView()
  const before = yaw
  rotate(120)
  same(before, yaw)
}
assert.equal(stepAmount('full'), 1)
assert.equal(stepAmount('quiet'), 0)
assert(stepAmount('light') > 0 && stepAmount('light') < 0.5)
for (let d = 4; d <= 36; d++) {
  assert.deepEqual(radial(0.01, d / 100 - 0.01, d / 100, 1.642), [0, 0])
  assert(radial(0.01, d / 100 + 0.03, d / 100, 1.642)[1] > 0)
}
for (const value of [
  '',
  null,
  'false',
  '{}',
  '5',
  '[]',
  'bad',
  '{"steps":"reset","response":"e","look":"43","inverted":4,"drift":39}',
]) {
  assert.deepEqual(readControls(value, true), controlDefaults(true))
}
const fabric = new Map()
function root() {
  const map = new Map()
  return {
    getElementById(id) {
      if (!map.has(id))
        map.set(id, {
          addEventListener(k, cb) {
            this[k] = cb
          },
        })
      return map.get(id)
    },
  }
}
const a = root(),
  b = root(),
  c = root()
globalThis.localStorage = {
  getItem(k) {
    return fabric.get(k)
  },
  setItem(k, v) {
    fabric.set(k, v)
  },
}
fitControls(a, true, false, () => {})
a.getElementById('lookRate').value = '160'
a.getElementById('lookRate').input()
a.getElementById('invertView').checked = true
a.getElementById('invertView').change()
a.getElementById('headStep').value = 'light'
a.getElementById('headStep').change()
assert.equal(fabric.size, 1)
fitControls(b, true, false, () => {})
assert.equal(b.getElementById('lookRate').value, 160)
assert.equal(b.getElementById('lookValue').textContent, '160%')
assert.equal(b.getElementById('invertView').checked, true)
assert.equal(b.getElementById('headStep').value, 'light')
b.getElementById('restoreView').onclick()
assert.deepEqual(controls, controlDefaults())
globalThis.localStorage = {
  getItem() {
    throw Error('Disabled')
  },
  setItem() {
    throw Error('Disabled')
  },
}
fitControls(c, true, true, () => {})
c.getElementById('lookRate').value = 70
c.getElementById('lookRate').input()
assert.equal(c.getElementById('viewMemory').textContent, 'For this visit only')
assert.equal(controls.look, 70)
assert.equal(controls.steps, 'quiet')
assert.equal(controls.response, 'direct')
console.log({ total, inputs: ['controller', 'keys', 'mouse', 'scroll'], stored: true, restored: true })
