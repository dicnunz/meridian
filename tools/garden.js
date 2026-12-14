import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { blossoms, wildflowers, sunheads, flit } from '../src/nectar.js'
import { kitchenGarden } from '../src/potager.js'
import { setHeightMap, homeZ, ground } from '../src/land.js'
setHeightMap(readFileSync(process.argv[2] || '/tmp/heights'))
let clips = [],
  quads = 0
const check = (...a) => assert(a.flat().every(Number.isFinite))
const B = {
  st: [],
  origin(x, y, z) {
    this.pos = [x, y, z]
  },
  point(x, y, z) {
    return [this.pos[0] + x, this.pos[1] + y, this.pos[2] + z]
  },
  quad(...v) {
    check(...v)
    quads++
    this.st.push(0, 0, 1, 0, 1, 1, 0, 1)
  },
  block(x, y, z, w, h, d) {
    clips.push([...this.point(x, y, z), w, h, d])
  },
  box: check,
  tube: check,
  beam: check,
}
kitchenGarden(B)
assert(quads > 7500 && B.st.every(Number.isFinite))
assert.equal(clips.length, 4)
assert.equal(sunheads.length, 2)
const p = { x: 44.916, y: 137.213, z: homeZ - 39.87 }
blossoms(p, [])
const marked = wildflowers.filter((o) => o.face)
assert.equal(marked.length, 2)
let samples = 0,
  min = 8,
  reach = 0,
  views = []
for (let k = 0; k < 2; k++) {
  const v = marked[k],
    h = v.face
  let landing
  const offset = k ? 0.934 : -0.681
  const x = v.x + Math.sin(h.a + offset) * 1.836,
    z = v.z + Math.cos(h.a + offset) * 1.836
  const y = v.y + 0.028
  const eye = { x, y, z }
  for (let j = 0; j <= 2889; j++) {
    const t = j / 60,
      q = flit(v, t, eye)
    const clear = q.y - ground(q.x, q.z)
    min = Math.min(min, clear)
    reach = Math.max(reach, Math.hypot(q.x - v.x, q.z - v.z))
    if (!q.open) {
      assert(Math.hypot(q.x - v.x, q.z - v.z, q.y - v.y) < 0.01)
      assert.equal(q.yaw, -h.a)
      if (!landing) landing = t
    }
    samples++
    check(q.x, q.y, q.z, q.yaw, q.pitch, q.wing, q.bank)
  }
  for (let t of [0, 0.337, 1.273, 2.71, 5.271]) {
    const q = flit(v, landing + t, eye)
    const yaw = Math.atan2(q.x - x, z - q.z)
    const pitch = Math.atan2(q.y - y, Math.hypot(q.x - x, q.z - z))
    views.push({
      name: 'wing' + k + '_' + views.length,
      at: [x, z, yaw, pitch, y - ground(x, z)],
      settings: { fov: t === 0 ? 12 : 22, hour: 14.2, weather: 0, scale: '1' },
      clock: landing + t,
    })
  }
}
assert(reach < 1.91 && min > 1.117)
for (let k of [0, 1, 2, 3, 4])
  views.push({
    name: 'wingDusk' + k,
    at: [40.16, -25216, 0.751, -0.063],
    settings: { fov: 60, hour: k === 4 ? 21.5 : 18.961, weather: 0, scale: '1' },
    clock: k * 0.436 + 4.621,
  })
if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify({ w: 871, h: 522, views }))
console.log({ quads, min, reach, samples, heads: sunheads })
