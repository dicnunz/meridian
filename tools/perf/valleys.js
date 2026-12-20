// Construct every district in isolation. Keep its exact view bounds
// and its compact stream of occupied tiers. Test the actual transferable
// format and every possible 13 by 13 resident window across the seam.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { Sphere, Vector3 } from 'three'
import { blocksOf, ground, urban, setHeightMap, X, Z, C, mod } from '../../src/land.js'
import { hamlet } from '../../src/mill/plan.js'
import { millPlots } from '../../src/mill/plots.js'
import { lowDistrictRange } from '../../src/counties/outline.js'
import { settlement } from '../../src/settlement.js'
import { suburbs } from '../../src/counties/form.js'
import { lots } from '../../src/counties/lots.js'
import { pigments, rise } from '../../src/counties/shell.js'
import { recordWidth, nearLimit, districtVolume, selectTowns } from '../../src/counties/outline.js'
import { loadCargo, unloadCargo } from '../../src/cargo.js'
setHeightMap(readFileSync(process.argv[2] || 'qa/city.rgba'))
const { abs, max, hypot } = Math
const grid = new Map()
let prisms = 0,
  areas = 0,
  landmarks = 0,
  outer = 0,
  districts = 0,
  size = 0,
  tiers = 0,
  triangles = 0,
  altitudes = 0
const always = { intersectsSphere: () => true },
  never = { intersectsSphere: () => false },
  block = { covered: () => true }
const sphere = new Sphere()
const chosen = []
function examine(i, j) {
  const parts = settlement(i, j, 0)
  const view = parts[0][0]?.userData.district
  const plan = blocksOf(i, j)
  const periphery = suburbs(i, j)
  const mill = hamlet(i, j)
  const regions = mill
    ? millPlots(mill).plots.filter((q) => q.kind !== 'granary')
    : periphery
      ? lots(periphery).plots
      : []
  if (!view) {
    assert.equal(regions.length + plan.length, 0)
    return
  }
  assert(parts[0][0])
  const { data: values, high } = view
  assert(values.every(Number.isFinite))
  assert.equal(values.length / recordWidth, high + regions.length)
  assert(high >= plan.length)
  const { shipment, transfer, bytes } = loadCargo(parts)
  assert(transfer.includes(values.buffer))
  const received = structuredClone(shipment, { transfer })
  const [[g]] = unloadCargo(received)
  const { center, radius } = districtVolume(g)
  const { data } = g.userData.district
  assert(values.buffer.byteLength === 0)
  size += data.byteLength
  assert(bytes > data.byteLength)
  assert(high === g.userData.district.high)
  const n = data.length / recordWidth
  for (let k = 0; k < n; k++) {
    const [x, h, z, t, a, b, w, d, face, roof, kind, id] = data.subarray(
      k * recordWidth,
      (k + 1) * recordWidth,
    )
    assert(t > 0 && t < 500)
    assert(w > 0 && d > 0 && w < 114 && d < 80)
    assert(abs(a * a + b * b - 1) < 2e-7)
    for (let c of [face, roof]) assert(Number.isInteger(c) && c >= 0 && c <= 16777215)
    assert(Number.isInteger(id) && id >= 0 && id < 65536)
    if (k < high) {
      assert.notEqual(kind, 1)
      tiers++
      if (kind >= 2) landmarks++
    } else {
      assert.equal(kind, 1)
      const actual = regions[k - high]
      const paint = pigments(actual)
      assert.equal(face, paint.wall)
      assert.equal(roof, paint.roof)
      assert(abs(x - actual.x) < 0.0021 && abs(z - actual.z) < 0.0021)
      assert(abs(w - actual.w * 0.5) < 0.00005 && abs(d - actual.d * 0.5) < 0.00005)
      assert(abs(a - actual.a) < 1e-7 && abs(b - actual.b) < 1e-7)
      assert(abs(h - actual.y - actual.h - rise(actual) * 0.67) < 0.00007)
      outer++
    }
    for (let u of [-w, w])
      for (let v of [-d, d])
        for (let y of [h - t, h]) {
          const l = hypot(x + a * u + b * v - center.x, z - b * u + a * v - center.z, y - center.y)
          // The general visibility pass has a four-metre margin.
          assert(l <= radius + 4.01, 'district mass escaped ' + [i, j, k, l - radius])
          areas++
        }
  }
  const sector = { center, radius, high, data }
  // Verify the exact change on either side of the switch. No geometry is
  // sent to the second path while the first path still draws the town.
  const eye = new Vector3(center.x, center.y, center.z + radius + nearLimit - 0.001)
  const select = () => selectTowns([sector], eye, always, sphere, null, chosen, 16384)
  assert.equal(select(), 0)
  eye.z += 0.002
  assert.equal(select(), n)
  assert.equal(selectTowns([sector], eye, never, sphere, null, chosen, 16384), 0)
  assert.equal(selectTowns([sector], eye, always, sphere, block, chosen, 16384), 0)
  for (let side of [-1, 0, 1]) {
    eye.x = center.x + C * side
    eye.z = center.z
    for (let k of [10, 378, 1135, 1287, 5000, 12031]) {
      eye.y = ground(center.x, center.z) + k
      const distance = abs(center.y - eye.y) - radius
      const expected = distance > nearLimit && (distance < lowDistrictRange || high > 0)
      const result = select()
      assert.equal(result !== 0, expected)
      assert(result === 0 || result === n || result === high)
      altitudes++
    }
  }
  triangles += g.index.count / 3
  prisms += n
  districts++
  grid.set(mod(i, 64) + 64 * j, sector)
}
for (let j = -31; j <= 31; j++)
  for (let i = -32; i < 32; i++) if (urban(i, j) || hamlet(i, j)) examine(i, j)
let worst = 0,
  maxHigh = 0,
  maxWindow = 0,
  maxTerrain = 0
for (let i = -32; i < 32; i++)
  for (let j = -32; j <= 32; j++) {
    let n = 0,
      k = 0,
      any = 0
    const tiles = []
    for (let a = -6; a <= 6; a++)
      for (let b = -6; b <= 6; b++) {
        const tile = grid.get(mod(i + a, 64) + 64 * (j + b))
        if (!tile) continue
        any++
        k += tile.high
        n += tile.data.length / recordWidth
        tiles.push(tile)
      }
    worst = max(worst, n)
    maxHigh = max(maxHigh, k)
    maxWindow = max(maxWindow, any)
    for (let y of [2, 981, 2864, 4763, 8747]) {
      const eye = new Vector3(i * X, y, j * Z)
      const count = selectTowns(tiles, eye, always, sphere, null, chosen, 65536)
      maxTerrain = max(count, maxTerrain)
      const normal = selectTowns(tiles, eye, always, sphere, null, chosen, 16384)
      assert.equal(normal, count)
    }
  }
assert(outer > 100000 && tiers > 18000 && areas === 8 * prisms)
console.log({
  districts,
  prisms,
  outer,
  areas,
  landmarks,
  size,
  tiers,
  triangles,
  altitudes,
  worst,
  maxHigh,
  maxWindow,
  maxTerrain,
})
