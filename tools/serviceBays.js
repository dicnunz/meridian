import fs from 'node:fs'
import assert from 'node:assert/strict'
import { Batch } from '../src/batch.js'
import { C, R, setHeightMap, rng, ground } from '../src/land.js'
import { colonnade, fittings, visitBays, slots, rim, width, course } from '../src/serviceBays.js'

setHeightMap(fs.readFileSync(process.argv[2] || '/tmp/heights'))
const random = rng(6698)
const maxima = [0, 0],
  triangles = [0, 0]
let protrusion = 0,
  radius = 0,
  count = 0,
  instances = 0
for (let style = 0; style < 2; style++) {
  const B = new Batch()
  ;(style ? fittings : colonnade)(B)
  const g = B.build()
  triangles[style] = g.index.count / 3
  const p = g.attributes.position
  for (let n = 0; n < p.count; n++) {
    const x = p.getX(n),
      y = p.getY(n),
      z = p.getZ(n)
    assert(Number.isFinite(x + y + z))
    protrusion = Math.max(protrusion, z)
    radius = Math.max(radius, Math.hypot(x, y - course * 0.5, z - 1.99))
  }
  assert(rim - protrusion > 49994)
  assert(radius < 51)
}
for (let i = 0; i < 4845; i++) {
  const x = i < 2048 ? ((i % 1024) - 512) * width : C * (random() - 0.5)
  const z = (i % 2 ? 1 : -1) * (49992 - (i < 2048 ? 0 : 995 * random() ** 2))
  const y =
    i < 2048
      ? i < 1024
        ? ground(x, z) + 2
        : 835
      : [84, 855, 4650, 185, 483][i % 5] + (random() - 0.5) * 513
  for (let fast of [false, true])
    for (let close of [false, true]) {
      let n = 0
      const angleSet = new Set()
      visitBays({ x, y, z }, fast, close, (u, v, sign, f, dx, dy, dz, r) => {
        assert(Math.sign(z) === sign && f > 0 && f <= 1)
        assert(r <= (close ? 192 : 1011))
        const px = (R - v - 0.5 * course) * Math.sin((u - x) / R)
        const py = R - y - (R - v - 0.5 * course) * Math.cos((u - x) / R)
        const pz = sign * (rim - 1.99) - z
        assert(Math.hypot(dx - px, dy - py, dz - pz) < 0.000003)
        const key = Math.round(u / width) * 1000 + Math.round(v / course)
        assert(!angleSet.has(key))
        angleSet.add(key)
        n++
      })
      assert(n <= slots[+close])
      maxima[+close] = Math.max(maxima[+close], n)
      count++
      instances += n
    }
}
console.log(
  JSON.stringify({
    count,
    instances,
    maxima,
    triangles,
    radius,
    protrusion,
    clearance: rim - protrusion - 49992,
  }),
)
