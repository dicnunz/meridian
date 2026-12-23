import { test } from './slipTrial.js'
import { audit } from './runabout.js'
import { readFileSync } from 'node:fs'
import { fleetNear } from '../../src/valley/keel/traffic.js'
import { shoreline } from '../../src/works/bounds.js'
import assert from 'node:assert/strict'
const [out = 'sailProof', edit = '{}'] = process.argv.slice(2)
await test(async (page) => {
  const { summary } = await audit(page, { out, change: JSON.parse(edit), dry: true })
  console.log(JSON.stringify(summary))
  const root = 'qa/works/tmp/' + out + '/'
  const { plan } = JSON.parse(readFileSync(root + 'take.json'))
  const { stride } = JSON.parse(readFileSync(root + 'walk.json'))
  let closest = 1e9,
    at
  for (let j = 0; j < stride.length; j++) {
    const [a, b, y, bob, yaw, pitch, , v, , , q, heading] = stride[j]
    const x = a + shoreline.x,
      z = b + shoreline.z,
      t = (j + 1) / summary.rate
    let sea
    fleetNear(x, z, t + plan.start, 395, (o) => {
      if (o.id !== 0) return
      const r = Math.hypot(o.x - x, o.z - z)
      const angle = Math.atan2(o.x - x, z - o.z)
      const off = angle - yaw
      sea = [r, angle, Math.atan2(Math.sin(off), Math.cos(off))]
      if (r < closest) {
        closest = r
        at = t
      }
    })
    if (!((j + 1) % (summary.rate / 2)))
      console.log(
        [t, a, b, yaw, pitch, v, q?.steer, heading, ...(sea || [])]
          .map((n) => (n == null ? '-' : n.toFixed(2)))
          .join(' '),
      )
  }
  console.log('closest', closest, at)
  assert(closest > 6)
})
