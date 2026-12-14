import assert from 'node:assert/strict'
import fs from 'node:fs'
import { setHeightMap, X, Z, shift, blocksOf, ground, urban } from '../src/land.js'
import { greens, parkTrees, commons } from '../src/commons.js'
import { surveyBlocks } from '../src/district.js'
setHeightMap(fs.readFileSync(process.argv[2] || '/tmp/heights'))
const survey = surveyBlocks()
const lots = [0, 0, 0, 0],
  sample = new Map()
let trees = 0,
  pieces = 0,
  closest = 1e5
for (let j = -31; j < 32; j++)
  for (let i = -32; i < 32; i++) {
    if (!urban(i, j)) continue
    const blocks = blocksOf(i, j)
    const sites = greens(i, j)
    const props = []
    const check = (x, z) => {
      const dx = x - i * X - shift(z),
        dz = z - j * Z
      const a = 32 - Math.abs(dx - 64 * Math.round(dx / 64))
      const b = 28 - Math.abs(dz - 56 * Math.round(dz / 56))
      assert(a >= 4.9 && b >= 4.9, [x, z, a, b])
    }
    for (let lot of sites) {
      const { x, y, z, u, v, kind } = lot
      lots[kind - 1]++
      if (!sample.has(kind)) sample.set(kind, lot)
      assert(!blocks.some((block) => block.u === u && block.v === v))
      const slot = 64 + u + 6 + 13 * (v + 6)
      const index = ((i + 32) * 16 + (slot % 16) + ((j + 32) * 16 + (slot >> 4)) * 1024) * 4
      assert.equal(survey[index + 3], 250 + kind)
      const body = {
        origin(x, y, z) {
          this.x = x
          this.y = y
          this.z = z
        },
        box() {},
        beam() {},
        quad() {},
        block(a, b, c, w, h, d) {
          const x = this.x + a,
            y = this.y + b,
            z = this.z + c
          check(x, z)
          props.push([x, z, w / 2, d / 2])
          pieces++
          assert([x, y, z, w, h, d].every(Number.isFinite))
        },
      }
      commons(body, lot)
    }
    const add = (x, z, size, type) => {
      check(x, z)
      for (const [a, b, w, d] of props) {
        const gap = Math.hypot(Math.max(0, Math.abs(x - a) - w), Math.max(0, Math.abs(z - b) - d))
        closest = Math.min(gap, closest)
        assert(gap > 0.813)
      }
      trees++
    }
    parkTrees(i, j, i * X - 512, j * Z - 512, 1024, add)
  }
console.log(
  'Groves, plazas, courts, gardens',
  lots,
  'trees',
  trees,
  'fixtures',
  pieces,
  'minimum root clearance',
  closest,
)
