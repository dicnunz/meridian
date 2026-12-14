// Inspect the three resolutions of each model and select deterministic
// real cars on the road for visual tests, without adding debug game objects.
import { traffic } from '../src/traffic.js'
import { hash, setHeightMap, floor } from '../src/land.js'
import { makeAuto } from '../src/vehicles.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
globalThis.wardrobeData = fs.readFileSync('assets/wardrobe.dat').toString('base64')
globalThis.headData = fs.readFileSync('assets/heads.dat').toString('base64')
let tris = 0,
  n = 0
for (let v = 0; v < 8; v++)
  for (let t = 0; t <= 2; t++) {
    const pair = makeAuto(v, t)
    assert.equal(!!pair.windows, t === 2)
    for (const item of Object.values(pair))
      if (item) {
        n++
        const { position: p, tint: colour, normal } = item.attributes
        const index = item.index
        assert.equal(index.count % 3, 0)
        tris += index.count / 3
        for (let k = 0; k < index.count; k++) assert(index.array[k] >= 0 && index.array[k] < p.count)
        for (let k = 0; k < p.count; k++) {
          let magnitude = Math.hypot(normal.getX(k), normal.getY(k), normal.getZ(k))
          assert(Math.abs(magnitude - 1) < 0.00001)
          assert(Math.abs(p.getX(k)) < 1.32)
          assert(Math.abs(p.getZ(k)) < 2.4)
          assert(p.getY(k) >= -0.01 && p.getY(k) < 2.07)
          if (colour.getW(k) === 55)
            assert(Math.hypot(Math.abs(p.getZ(k)) - 1.44, p.getY(k) - 0.37) < 0.371)
        }
      }
  }
console.log('Verified ' + n + ' meshes with ' + tris + ' triangles')
if (process.argv[2]) {
  setHeightMap(fs.readFileSync(process.argv[2]))
  const views = [
    {
      name: 'coach0',
      at: [1, -25177.83, -0.271, -0.474],
      clock: 12,
      settings: { scale: '1', hour: 14.97, weather: 0, fov: 67 },
    },
  ]
  const targets = new Map()
  const addView = (v, k, front, side, up, fov, extra = {}) => {
    let { x, z, angle, t } = v
    let a = x + Math.sin(angle) * front + Math.cos(angle) * side,
      b = z + Math.cos(angle) * front - Math.sin(angle) * side
    let yaw = Math.atan2(x - a, b - z),
      pitch = Math.atan2(floor(x, z) - floor(a, b) + 0.827 - up, Math.hypot(a - x, b - z))
    views.push({
      name: 'coach' + k,
      at: [a, b, yaw, pitch, up],
      clock: t,
      settings: { fov, hour: 15.23, weather: 0, ...extra },
    })
  }
  for (let t = 0; t < 300; t += 1.25) {
    traffic({ x: 1, z: -25177 }, t, ({ x, z, angle, seed }, ax, b, i, j, d) => {
      if (!ax || d > 33) return
      const id = Math.floor(hash(seed, 988231, 71) * 512),
        type = (id >> 4) & 7
      if (!targets.has(type)) targets.set(type, { x, z, angle, t, id })
    })
  }
  assert.equal(targets.size, 8)
  for (let j = 0; j < 8; j++) addView(targets.get(j), j + 1, 4.6, -3.54, 1.34 + j * 0.072, 34)
  for (let j = 0; j < 8; j++) addView(targets.get(j), j + 9, -4.49, 3.49, 1.35, 34)
  for (let j = 0; j < 5; j++)
    addView(
      targets.get(7),
      j + 17,
      ...[
        [0.4, 5.94, 1.05, 31],
        [2.11, -2.46, 0.74, 46],
        [5.11, 1.48, 0.79, 34],
        [6.2, -0.4, 1.72, 36, { weather: 3, hour: 19.8 }],
        [8.45, -5.96, 1.67, 46, { scale: '.49' }],
      ][j],
    )
  fs.writeFileSync(process.argv[3] || 'qa/coach.json', JSON.stringify({ w: 870, h: 542, views }, null, 2))
}
