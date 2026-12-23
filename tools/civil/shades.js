// Recover the same pier from its shadow at every receiver elevation,
// including samples beyond the longitude seam. The tests start with
// the surveyed geometry instead of searching the shader's query area.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { surveyImage } from '../encode.js'
import { X, R, rng, setHeightMap, raw, wrap, smooth } from '../../src/land.js'
import { rings, supportX } from '../../src/viaduct.js'
import { pierPlan } from '../../src/civil/plan.js'
import { projectionWindow as gate } from '../../src/railLight.js'
const survey = process.argv[2] ? readFileSync(process.argv[2]) : surveyImage().rgba
setHeightMap(survey)
const sites = pierPlan(),
  random = rng(2990)
const { min, max, hypot, round, abs, sin, cos, PI } = Math
const field = [Infinity, -Infinity],
  cable = [Infinity, -Infinity]
const covers = (a, b) => a[0] <= b && b <= a[1]
const insert = (a, b) => {
  a[0] = min(a[0], b)
  a[1] = max(a[1], b)
}
for (let i = 0; i < survey.length; i += 4) insert(field, 4 * survey[i] + survey[i + 1] / 64 - 256)
let positions = 0,
  wrapped = 0,
  reconstructed = 0,
  stays = 0,
  shadows = 0,
  edges = 0
let farthest = 0,
  maxWire = 0,
  tallest = 0
const longitudinal = [Infinity, -Infinity],
  limit = [Infinity, -Infinity]
const lights = []
for (let j = 0; j < 720; j++) {
  const angle = ((j / 30 - 12.5) * PI) / 12
  const sx = sin(angle),
    sy = max(0.14, cos(angle) * 0.76)
  const l = hypot(sx, sy, 0.48)
  const light = 0.411 * smooth(-0.24, 0.29, cos(angle)) * smooth(0.121, 0.342, sy / l)
  if (light < 0.003) continue
  const inv = 1 / max(sy, 0.294 * l)
  const dx = sx * inv,
    dz = -0.48 * inv
  lights.push([dx, dz])
  for (let y of [field[0], 0, 128, field[1], 945, 974, 1013]) {
    const width = 5.97 + 34 + 53 + (19 + 0.0081 * (1030 - y)) * abs(dz)
    for (let aim of [-1, 1]) {
      const z = -(1030 - y) * dz + aim * width
      insert(limit, z)
      assert(covers(gate.overhead, z))
    }
  }
}
for (const site of sites) {
  const { x, z, base } = site
  assert(abs(max(0, raw(x, z)) - base) < 1e-5)
  const a = 329.6 + 0.68 * base,
    b = 751.9 + 0.27 * base
  const fixtures = [
    [base - 228, 82, 204.5, 22.8],
    [base + 68, 82, 204.5, 22.8],
    [base + 88, 65.5, 190, 23.03],
    [base + 68, 27.5, 157, 32],
    [1030, 27.5, 61.5, 32],
    [a - 12, 45.5, 121.5, 26.2],
    [a + 12, 45.5, 121.5, 26.2],
    [b - 12.5, 40.5, 82, 28.8],
    [b + 12.5, 40.5, 82, 28.8],
    [972.5, 59, 81, 30],
    [1015.5, 59, 81, 30],
    [1149, 24.5, 70.4, 32],
    [1149, 0, 43, 21, true],
    [1012, 0.5 * X, 43, 21, true],
  ]
  for (let [sx, sz] of lights) {
    for (let [top, w, d, soft, wire] of fixtures) {
      if (top < 0) continue
      for (let h of [0, min(top, field[1]), random() * min(top, field[1])]) {
        const fall = (sx * R) / (R - 0.5 * (h + 1030))
        const v = -fall / sz
        const length = hypot(1, v)
        // Corners of the hard projection plus a conservative
        // soft contour in the direction of the largest X error.
        for (let j of [-1, 1])
          for (let k of [-1, 1]) {
            const fp = x + j * (w + soft / length) - fall * (top - h)
            const dz = k * d + (j * v * soft) / length - sz * (top - h)
            const along = dz / -sz
            const ring = z + dz
            const near = rings.reduce((a, b) => (abs(ring - a) < abs(ring - b) ? a : b))
            insert(longitudinal, dz)
            assert.equal(near, z)
            assert(covers(gate.receivers, dz))
            const rx = wrap(fp)
            if (abs(rx - fp) > 2) wrapped++
            const index = round((rx + along * fall - X / 2) / (2 * X))
            const cx = supportX(index)
            assert(abs(wrap(cx - x)) < 1e-5)
            assert(abs(max(0, raw(cx, near)) - base) < 1e-5)
            const edge = abs(rx + along * fall - cx)
            if (wire) {
              stays++
              insert(cable, h + along)
              assert(edge < gate.cables && h + along > gate.wireLow && h + along < gate.wireHigh)
              maxWire = max(edge, maxWire)
            } else {
              assert(edge < gate.legs && h + along < gate.above)
              tallest = max(tallest, h + along)
              farthest = max(farthest, edge)
            }
            positions++
          }
      }
    }
    // Independently intersect random rays with the actual first
    // crosshead. Compare the rectangle sweep, including both ends.
    const h = random() * min(a - 12, field[1])
    const fall = (sx * R) / (R - 0.5 * (h + 1030))
    const dx = 24 * fall,
      dz = 24 * sz,
      l = hypot(dx, dz)
    const ox = (random() - 0.5) * 145,
      oz = (random() - 0.5) * 347
    const nx = -dz / l,
      nz = dx / l
    const side = abs(ox * nx + oz * nz) - 45.5 * abs(nx) - 121.5 * abs(nz)
    const delta = max(
      side,
      abs(ox + 0.5 * dx) - 0.5 * abs(dx) - 45.5,
      abs(oz + 0.5 * dz) - 0.5 * abs(dz) - 121.5,
    )
    let t0 = 0,
      t1 = 1
    for (const [o, v, s] of [
      [ox, dx, 45.5],
      [oz, dz, 121.5],
    ]) {
      if (abs(v) < 1e-10) {
        if (abs(o) > s) t0 = 2
      } else {
        t0 = max(t0, min((-s - o) / v, (s - o) / v))
        t1 = min(t1, max((-s - o) / v, (s - o) / v))
      }
    }
    assert.equal(delta <= 0, t1 >= t0)
    if (t1 >= t0) shadows++
    if (abs(delta) < 0.5) edges++
    reconstructed++
  }
}
assert(stays > 450000 && positions > 2200000 && wrapped > 1000)
assert(farthest > 480 && maxWire > 820 && reconstructed > 16500 && shadows > 5000 && edges > 50)
console.log({
  field,
  limit,
  lights: lights.length,
  positions,
  wrapped,
  stays,
  cable,
  maxWire,
  farthest,
  tallest,
  longitudinal,
  reconstructed,
  shadows,
  edges,
})
