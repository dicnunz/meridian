// Check sightlines through the canopy. For fitting, fill large
// triangles with a compact grid of potential obstructions and test
// a small cone between the finder and the flight curve.
import { bell } from '../../src/bell/survey.js'
import { Batch } from '../../src/batch.js'
import { pavementCity } from '../footways/setup.js'
import { greenhousePlants } from '../../src/borough/gardens/stocking.js'
import { flightOf } from '../../src/borough/gardens/lepidoptera.js'
const { min, max, abs, sin, cos, ceil, sign } = Math
const { places } = pavementCity(process.argv[2], process.argv[3])
const objs = greenhousePlants.map((f) => {
  const b = new Batch(true)
  f(b, 3)
  const g = b.build()
  return { v: g.attributes.position.array, tri: g.index.array }
})
function testCone(bed) {
  const { x, y, z } = bed.perch
  const px = x - bell.x,
    py = y,
    pz = z - bell.z
  const cloud = []
  for (let [k, { v, tri }] of objs.entries())
    for (let row of places.pieces['bloom' + k]) {
      let [X, Y, Z, a, sx, sy, sz, , u, v0] = row
      let cx = X - px,
        cy = Y - py,
        cz = Z - pz
      if (abs(cx) > 2.76 || abs(cz) > 2.76 || cy > 1.51) continue
      let source = new Float32Array(v.length)
      for (let j = 0; j < v.length; j += 3) {
        let q = v[j] * sx,
          l = v[j + 1] * sy,
          r = v[j + 2] * sz
        let dx = q * cos(a) + r * sin(a),
          dz = r * cos(a) - q * sin(a)
        const h = max(0, l - 2.417),
          e = max(0, abs(dx + u) - 3.471),
          f = max(0, abs(dz + v0) - 15.064)
        source[j] = cx + dx - (sign(dx + u) * e * e) / (0.339 + e)
        source[j + 1] = cy + l - (h * h) / (0.633 + h)
        source[j + 2] = cz + dz - (sign(dz + v0) * f * f) / (0.355 + f)
      }
      const pts = []
      const n = (a, b, c) => max(abs(a), abs(b), abs(c))
      for (let j = 0; j < tri.length; j += 3) {
        let i = 3 * tri[j],
          l = 3 * tri[j + 1],
          m = 3 * tri[j + 2]
        const x = source[i],
          y = source[i + 1],
          z = source[i + 2]
        if (n(x, y, z) > 1.14 || y < -0.11) continue
        const xu = source[l] - x,
          yu = source[l + 1] - y,
          zu = source[l + 2] - z
        const xv = source[m] - x,
          yv = source[m + 1] - y,
          zv = source[m + 2] - z
        const r = max(1, min(12, ceil(max(n(xu, yu, zu), n(xv, yv, zv)) / 0.032)))
        for (let u = 0; u <= r; u++)
          for (let v = 0; v <= r - u; v++) {
            pts.push(x + (xu * u + xv * v) / r, y + (yu * u + yv * v) / r, z + (zu * u + zv * v) / r)
          }
      }
      if (pts.length) cloud.push([k + (row === bed.hero ? '*' : ''), new Float32Array(pts)])
    }
  function score(az, el) {
    const a = az + bed.perch.angle
    const dx = sin(a) * cos(el),
      dz = cos(a) * cos(el),
      dy = sin(el)
    let peak = 0,
      tested = 0,
      block = '',
      integral = 0,
      time = 0
    for (let j = 0; j < 29; j++) {
      const t = (13.49 * (1.544 + j * 0.0137) - bed.perch.phase) / (0.973 + 0.067 * sin(bed.perch.phase))
      const f = flightOf(bed.perch, t)
      let worst = 0
      for (let [tag, pts] of cloud) {
        const u = f.xMove,
          v = f.yMove + 0.004,
          w = f.zMove
        for (let i = 0; i < pts.length; i += 3) {
          const x = pts[i] - u,
            y = pts[i + 1] - v,
            z = pts[i + 2] - w
          const dot = dx * x + dy * y + dz * z
          if (dot < 0.036 || dot > 0.32) continue
          const d = x * x + y * y + z * z - dot * dot
          const r = 0.077 - 0.165 * dot
          if (d > r * r) continue
          const weight = (1 - d / (r * r)) * min(1, (dot - 0.029) * 20)
          if (weight > peak) {
            peak = weight
            block = tag
            time = j
          }
          worst = max(weight, worst)
        }
      }
      integral += worst
      tested++
    }
    return { az, el, block, time, peak, score: peak + (0.34 * integral) / tested }
  }
  const home = score(0.169, 0.843)
  if (home.score < 0.061) return
  process.exitCode = 1
  let best = home
  for (let az of [-0.3, 0.35, -0.67, 0.67, -1, 1, 0.01])
    for (let el of [0.637, 0.847, 1.078, 1.271, 0.438]) {
      const s = score(az, el)
      if (s.score < best.score) best = s
      if (best.score < 0.0001) break
    }
  console.log(
    bed.species + 't' + bed.index,
    'blocked by',
    home.block,
    't',
    home.time,
    home.score.toFixed(2),
    'best',
    best.az,
    best.el,
    best.score.toFixed(2),
  )
}
for (let { id, crops } of places.ranges) {
  if (process.argv[4] && id !== Number(process.argv[4])) continue
  for (let b of crops) testCone(b)
}
