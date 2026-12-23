// Test in station coordinates including the sites most prone to losing
// precision. Match the animation index and lateral UV at joined edges.
import { border, garden } from '../../src/counties/borders.js'
import { StreetBatch } from '../../src/counties/streetBatch.js'
import { Batch } from '../../src/batch.js'
import assert from 'node:assert/strict'
const { max, hypot, sin } = Math
let beds = 0,
  quads = 0,
  nodes = 0,
  maximum = 0,
  motion = 0,
  joins = 0,
  split = 0,
  collapsed = 0,
  width = 0,
  fall = 0
const species = {},
  losing = {}
for (let seed = 0; seed < 256; seed++) {
  const x = (seed % 2 ? -1 : 1) * (47073.38 - seed * 37.812)
  const z = (seed % 3 ? -1 : 1) * (49933.17 - seed * 25.711)
  const plots = [new StreetBatch(), new Batch(true)].map((B) => {
    B.origin(x, 152.168, z, seed * 2.39996)
    border(B, 0, 0, 4.04, seed * 827 + 31, 0.89 + (seed % 7) * 0.05, 0.03)
    garden(B, seed * 177 + 5, 0, 0.067, 0, [0.174, 0.489, 1.367, 3.657][seed % 4], seed % 3)
    return B.build()
  })
  const g = plots[0]
  assert.deepEqual(g.index.array, plots[1].index.array)
  assert.deepEqual(g.attributes.position.array, plots[1].attributes.position.array)
  const { position: p, uv, tint } = g.attributes
  assert(p.array.every(Number.isFinite))
  assert(uv.array.every(Number.isFinite))
  const a = uv.array
  // Recover each stalk node from the two sheets that meet there.
  // In station coordinates the spacing of representable coordinates
  // is up to 3.90625 mm. Measure socket play through a full gale.
  const stems = new Map()
  const xyz = (i) => [p.getX(i), p.getY(i), p.getZ(i)]
  function head(i, j) {
    const A = xyz(i),
      B = xyz(j)
    return A.map((v, k) => (v + B[k]) * 0.5)
  }
  function separation(v, w) {
    return hypot(...v.map((n, k) => n - w[k]))
  }
  function blow(v, t, time) {
    const [x, y, z] = v
    const pulse =
      0.743 * sin(time * 2.616 + 0.619 * z - 0.822 * x) + 0.492 * sin(1.831 * time + x * 0.774 + z * 0.544)
    const wave = t * t * 0.08
    return [x + wave * (0.349 + 0.568 * pulse), y - wave * 0.157 * pulse * pulse, z + wave * 0.592 * pulse]
  }
  for (let i = 0; i < p.count; i += 4) {
    const m = tint.array[i * 4 + 3]
    species[m] = (species[m] || 0) + 1
    const u = i * 2,
      base = a[u + 1]
    assert(m >= 571 && m <= 576)
    assert(
      base % 2 === 0 &&
        (m === 571
          ? [0, 8, 12, 14].includes(base)
          : m === 572
            ? base === 0
            : m === 575
              ? base >= 18 && base <= 32
              : base === 16),
    )
    assert.equal(base, a[u + 3])
    assert.equal(base + 1, a[u + 5])
    assert.equal(base + 1, a[u + 7])
    assert(a[u] >= 0 && a[u + 2] <= 1 && a[u] < a[u + 2])
    assert.equal(a[u], a[u + 6])
    assert.equal(a[u + 2], a[u + 4])
    if (m === 572) {
      stems.set(a[u + 2], head(i + 1, i + 2))
    } else if (a[u] === 0 && base > 0) {
      const t = base / (m === 575 ? 32 : 16)
      const node = stems.get(t)
      assert(node)
      nodes++
      // Centres have a solid, enclosed ball. Its base is the second vertex.
      const attach = m === 576 ? xyz(i + 1) : head(i, i + 3)
      const delta = separation(node, attach)
      maximum = max(maximum, delta)
      for (const time of [0.839, 1.293, 5.228, 12.201]) {
        const gap = separation(blow(node, t, time), blow(attach, t, time))
        motion = max(motion, gap - delta)
      }
    }
    if ((m === 571 || m === 573 || m === 574 || m === 575) && a[u + 2] < 1) {
      joins++
      assert.equal(tint.array[(i + 4) * 4 + 3], m)
      for (const [b, e] of [
        [i + 1, i + 4],
        [i + 2, i + 7],
      ]) {
        if (
          p.getX(b) !== p.getX(e) ||
          p.getY(b) !== p.getY(e) ||
          p.getZ(b) !== p.getZ(e) ||
          a[b * 2] !== a[e * 2] ||
          a[b * 2 + 1] !== a[e * 2 + 1]
        )
          split++
      }
    }
    for (let k = 1; k < 3; k++) {
      const b = i + k,
        c = b + 1
      const x = p.getX(b) - p.getX(i),
        y = p.getY(b) - p.getY(i),
        z = p.getZ(b) - p.getZ(i)
      const xx = p.getX(c) - p.getX(i),
        yy = p.getY(c) - p.getY(i),
        zz = p.getZ(c) - p.getZ(i)
      const area = hypot(y * zz - z * yy, z * xx - x * zz, x * yy - y * xx)
      if (area < 1e-8) {
        collapsed++
        losing[m] = (losing[m] || 0) + 1
      }
    }
    width = max(width, hypot(p.getX(i) - x, p.getZ(i) - z))
    fall = max(fall, 152.168 - p.getY(i))
    quads++
  }
  beds++
}
console.log({ beds, species, quads, nodes, maximum, motion, joins, split, collapsed, losing, width, fall })
assert.equal(Object.keys(species).length, 6)
assert(joins > 20000)
assert(!split)
assert(width < 2.85 && fall < 0.018)
assert.equal(collapsed, 0)
assert(nodes > 26000 && maximum < 0.023 && motion < 0.002)
