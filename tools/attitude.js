import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { airReading } from '../src/flightGuide.js'
import { floor, shift, X, Z, mod, setHeightMap } from '../src/land.js'
setHeightMap(readFileSync(process.argv[2] || '/tmp/heights'))
let tests = 0
for (let i = -32; i < 32; i++)
  for (let j = -32; j < 32; j++) {
    const z = j * Z + 173,
      x = i * X + shift(z) - 486
    const ground = Math.max(0, floor(x, z))
    for (const angle of [
      -720.43, -450, -104.4, -0.76, -0.3, 0, 89.63, 186, 297, 359.74, 359.95, 360, 360.6, 1223.4,
    ]) {
      const p = {
        x,
        z,
        yaw: (angle * Math.PI) / 180,
        mode: 'fly',
        pitch: Math.sin(angle) * 1.46,
        y: ground + 423.81,
        vy: -87.39,
      }
      const read = (weather, hour, instruments = 'auto') => airReading(p, { weather, hour, instruments })
      assert.equal(read(0, 11), null)
      assert.equal(read(5, 0, 'off'), null)
      const expected = String(mod(Math.round(angle), 360)).padStart(3, '0') + '°'
      assert.equal(read(1, 2).hdg, expected)
      assert.equal(read(2, 12, 'on').hdg, expected)
      const q = read(4, 11)
      assert(!q.caution)
      assert(Math.abs(q.clearance - 423.81) < 1e-6)
      assert.equal(q.rate, -87)
      assert(q.height.startsWith('424 m above'))
      p.vy = -230
      assert(read(3, 8).caution)
      p.mode = 'walk'
      assert.equal(read(3, 8), null)
      tests++
    }
  }
console.log('Air data, climb and descent, wrapping heading, local altitude, selectable visibility', tests)
