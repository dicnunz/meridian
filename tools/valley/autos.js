// Validate every car body, including idle kerbside versions. In particular
// catch accidental sheets spanning the wheel wells or touching the tyres.
import assert from 'node:assert/strict'
import { axleStation } from '../../src/motors/platform.js'
import { makeAuto } from '../../src/vehicles.js'
import { archive } from '../encode.js'
import { Vector3 } from 'three'
globalThis.headData = archive('heads')
const inventory = {}
let total = 0
function test(g, i, level, parked, window) {
  const { position: p, normal: n, tint: k, uv } = g.attributes
  for (const a of [p, n, k, uv]) {
    assert.equal(a.count, p.count)
    assert(a.array.every(Number.isFinite))
  }
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3()
  let zero = 0,
    empty = 0,
    suspicious = 0,
    minY = 1e6,
    maxY = -minY,
    maxWidth = 0
  const grade = process.env.STRICT
  const groups = {}
  for (let j = 0; j < p.count; j++) {
    a.fromBufferAttribute(n, j)
    const r = a.length()
    if (r < 0.997 || r > 1.003) zero++
    assert(k.getW(j) >= 0 && k.getW(j) < 256)
    a.fromBufferAttribute(p, j)
    maxY = Math.max(maxY, a.y)
    maxWidth = Math.max(maxWidth, Math.abs(a.x))
    minY = Math.min(minY, a.y)
  }
  const idx = g.index.array
  for (let j = 0; j < idx.length; j += 3) {
    a.fromBufferAttribute(p, idx[j])
    b.fromBufferAttribute(p, idx[j + 1])
    c.fromBufferAttribute(p, idx[j + 2])
    const id = k.getW(idx[j])
    const area = b.sub(a).cross(c.sub(a)).length() * 0.5
    if (area < 1e-11) {
      empty++
      groups[id] = (groups[id] || 0) + 1
    }
    if (!Number.isFinite(area)) throw Error('invalid triangle at ' + j)
    if (!level || window || (id >= 109.5 && id < 119.5)) continue
    b.fromBufferAttribute(p, idx[j + 1])
    c.fromBufferAttribute(p, idx[j + 2])
    if (Math.min(a.y, b.y, c.y) > 0.748) continue
    for (let t = 0; t <= 5; t++)
      for (let l = 0; l <= 5 - t; l++) {
        const u = t * 0.2,
          v = l * 0.2,
          w = 1 - u - v
        const y = u * a.y + v * b.y + w * c.y
        const x = Math.abs(u * a.x + v * b.x + w * c.x)
        const z = Math.abs(u * a.z + v * b.z + w * c.z)
        if (x > 0.718 && x < 0.932 && Math.hypot(y - 0.37, z - axleStation(i)) < 0.357) {
          if (grade && suspicious === 0) console.warn('contact', i, level, j, id, x, y, z)
          suspicious++
        }
      }
  }
  if (!window) {
    assert(minY >= -0.01 && minY < 0.03)
    assert(maxY > 1.15 && maxY < 2.4 && maxWidth < 1.402)
  }
  if (grade && level > 0) {
    assert(suspicious === 0, 'wheel clearance')
    assert(zero === 0, 'invalid normal')
    assert(empty === 0, 'empty triangle')
  }
  total += idx.length / 3
  return {
    tris: idx.length / 3,
    verts: p.count,
    zero,
    empty,
    suspicious,
    maxY: +maxY.toFixed(3),
    maxWidth: +maxWidth.toFixed(3),
    groups,
  }
}
for (let i = 0; i < 8; i++) {
  const series = []
  for (let [j, at] of [
    [0, false],
    [1, false],
    [2, true],
    [2, false],
  ]) {
    const { body, windows } = makeAuto(i, j, at)
    const shell = test(body, i, j, at, false)
    const pane = windows && test(windows, i, j, at, true)
    const problems = shell.empty + shell.zero + shell.suspicious + (pane ? pane.empty + pane.zero : 0)
    series.push(shell.tris + (pane?.tris || 0) + (problems ? ' (!' + problems + ')' : ''))
    if (process.env.DETAIL && problems) console.log(i, j, at, shell, pane)
    inventory[i + '_' + j + (at ? 'p' : 'd')] = { shell, pane }
  }
  console.log('model ' + i, series.join(' | '))
}
console.log('Indexed triangles', total)
