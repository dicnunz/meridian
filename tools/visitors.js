import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { setHeightMap, urban } from '../src/land.js'
import { concourses, roofWalk } from '../src/cityPlans.js'
import { foyer } from '../src/shopFloor.js'
import { visitors } from '../src/visitors.js'
import { contact } from '../src/batch.js'

setHeightMap(readFileSync(process.argv[2]))
const start = performance.now(),
  seen = new Set(),
  warnings = []
let nearest = 500,
  count = 0,
  primaries = 0,
  roofCount = 0,
  issues = 0,
  inside = 0
for (let i = -32; i < 32; i++)
  for (let j = -31; j <= 31; j++) {
    if (!urban(i, j)) continue
    for (let d of concourses(i, j).values()) {
      const key = [d.kind, d.side, Math.floor(d.width), Math.floor(d.depth)].join()
      if (seen.has(key)) continue
      seen.add(key)
      const g = foyer(d),
        bounds = g.userData.bounds
      for (let roof of d.lift ? [false, true] : [false]) {
        const p = { x: d.a, y: (roof ? d.roof : d.floor) + 1.72, z: d.b }
        const previous = new Map(),
          timestep = 0.126
        const steps = roof ? 1 : 420
        for (let n = 0; n < steps; n++) {
          const bodies = []
          visitors(
            p,
            n * timestep,
            {
              place(p, x, z, t, number, angle, speed, pose) {
                const u = x - d.a,
                  v = z - d.b
                const problem = (why) => {
                  issues++
                  if (warnings.length < 12)
                    warnings.push({
                      why,
                      kind: d.kind,
                      id: d.id,
                      number: number - (d.key % 24),
                      n,
                      u,
                      v,
                      roof,
                    })
                }
                if (!Number.isFinite(t + x + z + angle + pose.base + speed)) problem('NaN')
                if (Math.abs(u) > d.width - 0.281 || Math.abs(v) > d.depth - 0.281) problem('outside')
                if (Math.abs(p.y - 1.702 - pose.base) > 0.03) problem('floor')
                const prev = previous.get(number)
                if (prev) {
                  const dx = x - prev.x,
                    dz = z - prev.z
                  const delta = Math.abs(
                    Math.atan2(Math.sin(angle - prev.angle), Math.cos(angle - prev.angle)),
                  )
                  if (Math.hypot(dx, dz) > 1.28 * timestep) problem('stride')
                  if (delta > 0.471) problem('spin')
                }
                previous.set(number, { x, z, angle })
                for (let q of bodies) {
                  let distance = Math.hypot(q.x - x, q.z - z)
                  nearest = Math.min(nearest, distance)
                  if (distance < 0.558) problem('visitor')
                }
                bodies.push({ x, z })
                if (!pose.aboard) {
                  if (roof && !roofWalk(d, x, z)) problem('roof')
                  if (!roof) {
                    const overlap = bounds.find((b) => contact(b, x, z, 0.186))
                    if (overlap) {
                      inside++
                      problem(
                        'overlap ' + [overlap[0] - d.a, overlap[2] - d.b, overlap[3], overlap[5]].join(','),
                      )
                    }
                  }
                }
                count++
                if (roof) roofCount++
                if (!n) primaries++
              },
            },
            d,
          )
        }
      }
      g.dispose()
    }
  }
console.log({
  types: seen.size,
  primaries,
  count,
  roofCount,
  nearest,
  issues,
  inside,
  ms: performance.now() - start,
  warnings,
})
assert.equal(issues, 0)
