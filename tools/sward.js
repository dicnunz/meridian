import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { ground, lane, wrap, developed, crop, C, Z, X, homeZ, shift, setHeightMap } from '../src/land.js'
import { grassCell, meadowWidth as w } from '../src/meadow.js'
setHeightMap(readFileSync(process.argv[2] || '/tmp/heights'))
const stats = [0, 0, 0, 0, 0, 0, 0, 0]
const visited = new Set()
let tested = 0,
  replayed = 0,
  seam = 0,
  clipped = 0,
  deep = 0,
  found = 0,
  clear = 1e5
function check(a, b, compare = false) {
  const i = Math.floor(a / w),
    j = Math.floor(b / w)
  const key = i * 32768 + j
  if (visited.has(key)) return
  visited.add(key)
  const patch = grassCell(i, j)
  if (!patch.length) return
  tested++
  if (replayed < 211) {
    assert.deepEqual(patch, grassCell(i, j))
    replayed++
  }
  if (compare) {
    const twin = grassCell(i - 16384, j)
    assert.equal(twin.length, patch.length)
    for (let k = 0; k < twin.length; k++)
      for (let v = 0; v < twin[k].length; v++) {
        const diff = patch[k][v] - twin[k][v]
        assert(Math.abs(diff - (v === 0 ? C : 0)) < 0.00019)
      }
    seam += patch.length
  }
  for (const entry of patch) {
    assert(entry.every(Number.isFinite))
    const [x, y, z, u, v, size, kind, hx, hz, dry, tint] = entry
    const sx = wrap(x)
    const road = Math.min(Math.abs(lane(sx, z)), Math.abs(z - Z * Math.round(z / Z)))
    clear = Math.min(road, clear)
    assert(road >= 5.71)
    assert(!developed(sx, z, 0.172))
    const h = ground(sx, z)
    assert(h >= 1.402 && h <= 431)
    assert(h - y >= 0.030999 && h - y < 0.07901)
    assert(size >= 0.147 && size < 1.1)
    assert(kind >= 0 && kind < 8 && Number.isInteger(kind))
    assert(dry >= 0 && dry <= 1 && tint > 0)
    assert(h >= 238 || !crop(sx, z))
    stats[kind]++
    for (const [dx, dz] of [
      [u, v],
      [-u, -v],
      [v, -u],
      [-v, u],
    ]) {
      const anch = y + (dx * hx + dz * hz) * 0.37
      const err = anch - ground(sx + dx * 0.37, z + dz * 0.37)
      if (err > 0.025) clipped++
      if (err < -0.148) deep++
      found++
    }
  }
}
for (let j = -32; j < 32; j++)
  for (let i = -32; i < 32; i++) {
    const z = j * Z + 478 - i * 0.681
    check(i * X + shift(z) + 32 + j * 5, z)
    check(i * X + shift(z) + 6.67, z - 56)
  }
for (let z = 0; z < 1038; z++) check(C / 2 + 10, -49921 + z * 95.09, true)
for (let z = homeZ - 132; z <= homeZ + 32; z += w) for (let x = -71; x < 62; x += w) check(x, z)
for (let z = -39100; z <= -38200; z += w) for (let x = -17500; x <= -17400; x += w) check(x, z)
console.log({
  cells: visited.size,
  populated: tested,
  replayed,
  seam,
  plants: stats.reduce((a, b) => a + b),
  byKind: stats,
  clear,
  found,
  clipped,
  deep,
})
assert(seam > 1000)
assert(stats.every((n) => n > 64))
assert.equal(clipped + deep, 0)
