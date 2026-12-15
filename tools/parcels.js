import { crests, shadowHeight } from '../src/downtown/capitals.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { setHeightMap, ground, X, Z, C, shift, urban, raw } from '../src/land.js'
import { address, parcels, entrance, garden, gardenTrees } from '../src/parcels.js'
import { housePaint } from '../src/village.js'
setHeightMap(fs.readFileSync(process.argv[2] || '/tmp/heights'))
const tex = parcels()
let houses = 0,
  open = 0,
  workshops = 0,
  trees = 0,
  maxStep = 0,
  conflicts = []
const designs = new Set()
for (let i = -32; i < 32; i++)
  for (let j = -32; j < 32; j++) {
    const town = urban(i, j)
    for (let row = -16; row <= 16; row++)
      for (const side of [-1, 1]) {
        const a = address(i, j, row, side)
        if (!a) continue
        const slot = Math.abs(row) - 1 + (row < 0 ? 16 : 0) + (side > 0 ? 32 : 0)
        const u = ((Math.round((a.x - shift(a.z)) / X) + 32) * 8 + (slot & 7)) & 511
        const v = (Math.round(a.z / Z) + 32) * 8 + (slot >> 3)
        const off = (u + 512 * v) * 4
        assert.equal(tex[off], town ? 255 : 0)
        assert.equal(tex[off + 3], a.style)
        assert.equal(a.z, j * Z + row * 44 + (tex[off + 2] - 128) / 16)
        assert.equal(a.depth, 20 + tex[off + 1] / 8)
        assert.equal(ground(a.x, a.z), raw(a.x, a.z))
        for (let x of [-8.4, -4.5, 0, 4.5, 8.4])
          for (let dz of [-5.61, 0, 5.61]) {
            const h = ground(a.x + x, a.z + dz)
            maxStep = Math.max(maxStep, Math.abs(h - ground(a.x, a.z)))
            assert(Math.abs(ground(a.x + C + x, a.z + dz) - h) < 0.00001)
          }
        assert(garden(a.x, a.z))
        assert(entrance(i * X + shift(a.z) + a.side * 9.6, a.z))
        houses++
        if (a.open) open++
        if (a.style % 3 === 1) workshops++
        designs.add(JSON.stringify(housePaint(a)))
      }
    // Sweep the whole road instead of checking just the visible plots.
    for (let n = 0; n < 10; n++) {
      gardenTrees(i * X - 85, j * Z - 800 + 160 * n, 170, (x, z) => {
        trees++
        if (garden(x, z, 0.36) && conflicts.length < 8) conflicts.push([x, z])
      })
    }
  }
console.log({ houses, open, workshops, trees, maxStep, designs: designs.size, conflicts })
assert(houses > 40000 && open > 9000 && workshops > 11000)
assert(maxStep < 0.0001)
assert.equal(conflicts.length, 0)

import { surveyBlocks } from '../src/district.js'
import { blocksOf } from '../src/land.js'
const districts = surveyBlocks()
let towers = 0,
  towns = 0
for (let i = -32; i < 32; i++)
  for (let j = -32; j < 32; j++) {
    const at = (i + 32) * 16 + (j + 32) * 16 * 1024
    const start = (i + 32) * 8 + (j + 32) * 8 * 512
    const read = (s) => 4 * (at + (s % 16) + Math.floor(s / 16) * 1024)
    const city = urban(i, j)
    for (let n = 0; n < 256; n++) assert.equal(districts[read(n)], city ? 255 : 0)
    for (let n = 0; n < 64; n++) {
      const home = 4 * (start + (n & 7) + (n >> 3) * 512)
      for (let channel = 1; channel < 4; channel++)
        assert.equal(districts[read(n) + channel], tex[home + channel])
    }
    if (!city || j <= -32) continue
    towns++
    const fields = blocksOf(i, j)
    const upper = crests(fields, i, j)
    for (const b of fields) {
      const x = read(64 + b.u + 6 + 13 * (b.v + 6))
      assert(Math.abs(districts[x + 1] / 8 - b.w) < 0.063)
      assert(Math.abs(districts[x + 2] / 7 - b.d) < 0.072)
      assert(Math.abs(districts[x + 3] - shadowHeight(b, upper.get(b))) <= 0.5)
      towers++
    }
  }
console.log({ towns, towers, megabytes: districts.byteLength / 1048576 })
