// Independently project the outer streets and the routes, footprints,
// doors, street trees and parked cars which depend on them against
// the live road splines used by the traffic solver.
import assert from 'node:assert/strict'
import { surveyImage } from '../../encode.js'
import { setHeightMap, shift } from '../../../src/land.js'
import { streets } from '../../../src/roads/state.js'
import { projection, distance } from '../../../src/roads/tiles.js'
import { suburbs } from '../../../src/counties/form.js'
import { carriageways, bearing } from '../../../src/counties/chart.js'
import { lots, point, frontAt, apart } from '../../../src/counties/lots.js'
import { nursery } from '../../../src/counties/boulevard.js'
import { paths, stride } from '../../../src/counties/errands.js'
import { approachBays } from '../../../src/counties/parking.js'
import { subdivision } from '../../../src/ribbon/town.js'
import { parade } from '../../../src/downtown/parade.js'
const { abs, hypot, ceil, min, max } = Math
setHeightMap(surveyImage().rgba)
const net = streets()
const quick = process.argv.includes('--quick')
const errors = {},
  cases = [],
  minima = {},
  probes = {}
let wards = 0,
  arms = 0,
  built = 0,
  fleet = 0,
  frames = 0,
  actors = 0,
  cycles = 0,
  fixtures = 0,
  old = 0,
  drift = 0,
  residual = 0
for (let t of net.nodes)
  if (t?.flags & 1) {
    const p = suburbs(t.i, t.j)
    if (!p || (quick && p.i % 8 !== 0)) continue
    const { i, j } = p
    wards++
    function measure(k, delta, pt) {
      minima[k] = min(minima[k] ?? 1e6, delta)
      probes[k] = (probes[k] || 0) + 1
      if (delta >= -0.002) return
      const count = (errors[k] = (errors[k] || 0) + 1)
      if (count <= 2) cases.push([i, j, k, delta.toFixed(4), pt?.id, pt?.x, pt?.z])
    }
    const sites = lots(p).plots
    const plots = parade(i, j)?.plots || []
    const newStreets = subdivision(i, j)?.plots || []
    for (let line of carriageways(p).approaches) {
      const arm = t.arms.find((a) => a.dir === line.dir && a.edge.basis === line.axis).edge
      arms++
      for (let s = 399; s <= 691; s += 0.717) {
        const centre = bearing(p, line, s)
        const path = projection(arm, centre.x, centre.z)
        const miss = distance(net, centre.x, centre.z)
        measure('road', 0.018 - miss, centre)
        measure('tangent', 0.0004 - abs(path.dz * centre.a + path.dx * centre.b), centre)
        residual = max(residual, path.distance)
        const former = line.axis
          ? { x: p.x + shift(p.z + s * line.dir), z: p.z + s * line.dir }
          : { x: p.x + shift(p.z) + s * line.dir, z: p.z }
        const delta = hypot(centre.x - former.x, centre.z - former.z)
        if (delta > 0.75) old++
        drift = max(drift, delta)
      }
    }
    for (const b of sites) {
      if (b.source !== 'street') continue
      built++
      for (let u = -4; u <= 4; u++)
        for (let v = -1; v <= 1; v++) {
          const at = point(b, (b.w * u) / 8, b.d * v * 0.5)
          measure('house', distance(net, at.x, at.z) - 11.89, b)
        }
      const at = point(b, 0, b.d * 0.5 + b.yard)
      measure('walk', 0.003 - distance(net, at.x, at.z), b)
      for (let group of [plots, newStreets])
        for (let o of group) {
          if (abs(b.x - o.x) > 38 || abs(b.z - o.z) > 38) continue
          measure('neighbour', apart(b, o) - 0.36, b)
        }
    }
    for (const car of approachBays(i, j)) {
      const { x, z, s, c } = car
      const dist = distance(net, x, z)
      measure('bay', 0.029 - abs(5.995 - dist), car)
      for (let f of [-2.361, 2.361])
        for (let w of [-1.121, 1.121]) {
          measure('wheel', distance(net, x + w * c + f * s, z + w * s - f * c) - 4.631, car)
        }
      fleet++
    }
    const stock = nursery(p)
    for (const item of stock.stock) {
      if (!(item.id >= 64 && item.id < 68)) continue
      measure('furniture', 0.126 - abs(distance(net, item.x, item.z) - 8.329), item)
      fixtures++
    }
    for (const path of paths(p).rows) {
      if (path.line.kind !== 'street') continue
      cycles++
      actors += path.group.length
      const steps = ceil(path.length / 0.417)
      let last
      for (let k = 0; k <= steps; k++) {
        const q = stride(p, path, (k * path.length) / steps)
        measure('walker', 0.027 - abs(distance(net, q.x, q.z) - abs(q.offset)), q)
        if (last) measure('pace', 0.747 - hypot(q.x - last.x, q.z - last.z), q)
        if (k % 4 === 0) measure('doorway', frontAt(q.x, q.z, 0.339) ? -1 : 1, q)
        frames++
        last = q
      }
    }
  }
console.log(
  {
    quick,
    wards,
    arms,
    built,
    fleet,
    actors,
    cycles,
    frames,
    fixtures,
    old,
    drift,
    residual,
    probes,
    minima,
    errors,
  },
  cases.slice(0, 12),
)
assert.equal(arms, wards * 4)
assert.equal(Object.keys(errors).length, 0)
