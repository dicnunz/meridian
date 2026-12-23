// Drive through three consecutive marker bases. Check actual contact
// and rebound at the vertices independently of the spring equations.
import assert from 'node:assert/strict'
import { audit as drive, sortie } from './turnout.js'
import { markerPosts } from '../../src/works/paddock.js'
import { shoreline } from '../../src/works/bounds.js'
export async function audit(page, o = {}) {
  const road = structuredClone(sortie.road)
  road[1][0] -= 72
  road.at(-1)[0] += 72
  const times = [1116, 1177, 1216, 1296, 1344, 1416, 1460, 1512, 1570, 1640].map((n) => n / 120)
  const result = await drive(page, {
    out: o.out || 'spring',
    scale: o.scale,
    flex: true,
    times,
    change: { road },
  })
  const { summary, frames } = result
  assert.equal(summary.markers.length, 3)
  const indices = summary.markers.map((m) =>
    markerPosts.findIndex((q) => Math.hypot(q.x + shoreline.x - m.x, q.z + shoreline.z - m.z) < 0.02),
  )
  assert.deepEqual(indices, [4, 3, 2])
  const report = []
  for (let j = 0; j < markerPosts.length; j++) {
    const deltas = frames.map((f) => f.uprights[j])
    const peak = Math.max(...deltas.map((r) => r[0]))
    const left = Math.min(...deltas.map((r) => r[1]))
    const rebound = Math.max(...deltas.map((r) => r[1]))
    assert(Math.hypot(...deltas.at(-1)) < 1e-6)
    if (indices.includes(j)) {
      assert(peak > 0.818 && peak < 1.01 && left < -0.82)
      report.push({ j, peak, left, rebound })
    } else assert.equal(Math.max(...deltas.map((d) => Math.hypot(...d))), 0)
  }
  assert(Math.max(...report.map((o) => o.rebound)) > 0.08)
  return { summary: { distance: summary.distance, finalSpeed: summary.finalSpeed, report }, frames }
}
