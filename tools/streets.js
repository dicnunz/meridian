import assert from 'node:assert/strict'
import fs from 'node:fs'
import { setHeightMap, urban, X, Z, shift } from '../src/land.js'
import { avenue } from '../src/avenue.js'
import { pavement } from '../src/traffic.js'
import { streetSign, nearDirectory, wayfinder } from '../src/directory.js'

class Survey {
  bounds = []
  origin(x, y, z, angle = 0) {
    this.x = x
    this.y = y
    this.z = z
    this.c = Math.cos(angle)
    this.s = Math.sin(angle)
  }
  box() {}
  quad() {}
  block(x, y, z, w, h, d) {
    const c = Math.abs(this.c),
      s = Math.abs(this.s)
    this.bounds.push([
      this.x + x * this.c + z * this.s,
      this.z + z * this.c - x * this.s,
      (c * w + s * d) * 0.5,
      (c * d + s * w) * 0.5,
    ])
  }
}
setHeightMap(fs.readFileSync(process.argv[2] || '/tmp/heights'))
let cities = 0,
  seats = 0,
  signs = 0,
  path = 0,
  minimum = 20,
  record,
  blocked = 0
for (let i = -32; i <= 31; i++)
  for (let j = -31; j <= 31; j++) {
    if (!urban(i, j)) continue
    cities++
    let b = new Survey()
    avenue(b, i, j)
    seats += b.bounds.length
    for (const s of [-1, 1]) {
      const loc = streetSign(i, j, s)
      wayfinder(b, i, j, s)
      if (loc.y < 4.3) continue
      const approach = { x: loc.x, z: loc.z + s * 2.15, mode: 'walk', y: loc.y + 1.72 }
      assert(nearDirectory(approach))
      assert(!nearDirectory({ ...approach, z: approach.z + s * 4 }))
      assert(!nearDirectory({ ...approach, mode: 'drive' }))
      signs++
    }
    for (const axis of [0, 1])
      for (const side of [-1, 1])
        for (let k = 0; k < 12; k++) {
          for (let t = 0; t < 288; t += 0.45) {
            const q = pavement(axis, i, j, side, k, t)
            if (Math.abs(q.z - j * Z) > 37 || Math.abs(q.x - i * X - shift(j * Z)) > 61) continue
            path++
            for (let m = 0; m < b.bounds.length; m++) {
              const [a, z, w, d] = b.bounds[m]
              if (Math.abs(a - q.x) > w + 1.21 || Math.abs(z - q.z) > d + 1.21) continue
              const gap = Math.hypot(Math.max(0, Math.abs(q.x - a) - w), Math.max(0, Math.abs(q.z - z) - d))
              if (gap < minimum) {
                minimum = gap
                record = { i, j, axis, side, k, t, m, person: [q.x, q.z], item: b.bounds[m] }
              }
              if (gap < 0.296) blocked++
            }
          }
        }
  }
console.log({ cities, seats, signs, path, minimum, blocked, record })
assert(blocked === 0)
