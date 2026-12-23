// A convex edge sign test and a full disk/segment sweep, independent
// of the piecewise width test used by pedestrians along the quay.
import assert from 'node:assert/strict'
import { piers } from '../../../src/land.js'
import { hullBlock, mooredAt, alongside, off } from '../../../src/valley/keel/pontoons.js'
import { collisionEnvelope as outline } from '../../../src/valley/keel/pattern.js'

const face = [...outline, ...[...outline].reverse().map(([s, h]) => [s, -h])]
function distance(q, y) {
  let d = Infinity,
    inside = true
  for (let i = 0; i < face.length; i++) {
    const [a, b] = face[i],
      [c, e] = face[(i + 1) % face.length]
    const x = q - a,
      w = y - b,
      dx = c - a,
      dz = e - b
    if (x * dz - w * dx < 0) inside = false
    const t = Math.min(1, Math.max(0, (x * dx + w * dz) / (dx * dx + dz * dz)))
    d = Math.min(d, (x - dx * t) ** 2 + (w - dz * t) ** 2)
  }
  return inside ? -Math.sqrt(d) : Math.sqrt(d)
}
const dock = piers[0]
let calls = 0,
  both = 0
for (const side of [-1, 1]) {
  mooredAt(dock, dock.yaw + (side === 1 ? 0 : Math.PI))
  for (let i = -137; i <= 137; i++)
    for (let j = -86; j <= 86; j++) {
      const x = i * 0.0396059,
        y = j * 0.03067186
      const dist = distance(x * side, y)
      for (const R of [0.063, 0.19, 0.29, 0.51, 0.82, 1.18]) {
        const got = hullBlock(dock, x + alongside, y + off, R)
        if (Math.abs(dist - R) > 1e-9)
          assert(got === dist < R, JSON.stringify({ x, y, side, dist, R, got }))
        calls++
        if (got) both++
      }
    }
}
console.log({ name: 'mooring contact', calls, both })
