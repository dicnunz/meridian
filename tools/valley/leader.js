import { crownModels } from '../../src/crown.js'
import { leader, leaderHeight, splitAt } from '../../src/valley/leader.js'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const { hypot, max, min, abs } = Math
const meshes = crownModels(
  new Int16Array(new Uint8Array(readFileSync(process.argv[2] || 'assets/trees.dat')).buffer),
)
const stat = {
  sites: 0,
  checked: 0,
  wood: 0,
  street: 100,
  near: 100,
  high: 0,
  limb: 100,
  root: 0,
  profiles: 0,
  maxStretch: 0,
}
const faults = {}
function fail(key, ...args) {
  const row = (faults[key] ??= { n: 0, first: args })
  row.n++
}
for (let [k, g] of meshes.entries()) {
  const { position: q, info } = g.attributes
  let highest = -Infinity,
    lowest = Infinity,
    radius = 0
  for (let j = 0; j < q.count; j++) {
    const y = q.getY(j)
    highest = max(highest, y)
    lowest = min(lowest, y)
    radius = max(radius, hypot(q.getX(j), q.getZ(j)))
  }
  const half = 0.5 * (highest - lowest)
  const center = highest - half
  const base = hypot(radius, half) * 1.05
  // Sweep the entire range of diameters from inside the grate to
  // a mature street tree, including every minimum and maximum size.
  for (let gap of [5.431, 20, 33])
    for (let w of [
      4.22, 5.14, 5.804, 6.23, 7.522, 8.343, 9.17, 10.22, 11.71, 13.98, 18, 21, 23.14, 26, 29,
    ]) {
      const lift = leader(k, w, gap, true)
      const street = gap < 5.12 + w * 0.479
      if ((k & 3) > 1) {
        assert.equal(lift, 0)
        continue
      }
      const addition = 0.5 * leaderHeight(highest, 0, lift)
      const c = center * w + addition
      const size = base * w + addition + 0.37
      stat.sites++
      let low = 100,
        stem = 100,
        high = 0,
        root = 0
      for (let j = 0; j < q.count; j++) {
        const t = q.getY(j),
          r = hypot(q.getX(j), q.getZ(j)) * w,
          y = leaderHeight(t, w, lift)
        if (!Number.isFinite(t + y + r)) fail('vertex', k, j)
        if (hypot(y - c, r) + 0.247 > size) fail('sphere', k, j, t, w, y, r)
        stat.checked++
        high = max(high, y)
        if (info.getX(j) < -0.5) {
          stat.wood++
          if (y < 2.32 && y > 0.11) root = max(root, r)
          if (r > w * 0.044 && t > 0.049) stem = min(stem, y)
        } else {
          low = min(low, y)
          if (t > splitAt) {
            const foot = leaderHeight(splitAt, w, lift)
            const other = foot + ((leaderHeight(1, w, lift) - foot) * (t - splitAt)) / (1 - splitAt)
            if (abs(y - other) > 1e-5) fail('profile', k, w, lift, t, y, other)
            stat.profiles++
          }
        }
      }
      if (street) stat.street = min(stat.street, low)
      else stat.near = min(stat.near, low)
      if (low < (street ? 3.233 : 2.471)) fail('leaf', k, w, gap, low)
      if (stem < (street ? 2.688 : 2.127)) fail('limb', k, w, gap, stem)
      stat.limb = min(stat.limb, stem)
      stat.high = max(stat.high, high)
      if (w <= 9.17 && gap < 6) {
        if (high > 10.7) fail('lamp', k, w, high)
        stat.root = max(stat.root, root)
        if (root > 0.426) fail('root', k, w, root)
      }
      stat.maxStretch = max(stat.maxStretch, high / w)
    }
}
console.log(JSON.stringify({ stat, faults }))
assert.deepEqual(faults, {})
