// Verify attachments on the actual actors, without shipping an
// additional lookup table in the game. Each root comes from one
// deformed triangle on the face. The two sides start below the skin.
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
let field
const hook = registerHooks({
  load(url, context, next) {
    const item = next(url, context)
    if (!url.endsWith('/people/stubble.js')) return item
    const before = item.source.toString()
    const source = before.replace(/hairs\.uv\s*=\s*uv/, '$&\n  globalThis.cutRoots(hairs)')
    assert.notEqual(before, source)
    return { ...item, source }
  },
})
const { citizen } = await import('../../../src/figure.js')
const { localPose } = await import('./crossCut.js')
hook.deregister()
globalThis.cutRoots = (h) => {
  field = h
}
const trials = [
  [0, 0, 0, 0],
  [0.071, 0.164, 0.111, 0.073],
  [0.06, 0.471, 0.581, 0.191],
  [0.095, 0.614, 0.217, 0.307],
  [0.05, 0.879, 0.016, 0.511],
  [0.141, 0.792, 0.619, 0.734],
  [0.079, 0, 1, 0],
  [0.109, 0.319, 0.901, 0.238],
  [0.068, 0.667, 0.829, 0.129],
  [1, 0, 0, 1],
  [1, 1, 1, 1],
  [0, 0.653, 0.418, 0.039],
]
let maxDistance = 0,
  maxLength = 0,
  minLength = 100,
  tests = 0,
  invalid = 0,
  contact = 0,
  stuck = 0,
  faces = 0
const cuts = new Set([3, 6, 10, 12, 15, 19])
for (let id = 0; id < 24; id++)
  for (let level of [2, 1]) {
    field = null
    const g = citizen(id, level)
    assert.equal(!!field, cuts.has(id))
    if (!field) continue
    const { roots, step, begin } = field
    const { uv, tint, joint, position, normal } = g.attributes
    assert.equal(step, level === 2 ? 6 : 4)
    assert(roots.length > 50)
    assert(g.index.array instanceof Uint16Array)
    assert(position.array.every(Number.isFinite))
    assert(normal.array.every(Number.isFinite))
    const n = roots.length / 5
    const rest = position.array
    const poses = level === 2 ? trials.map((expr) => localPose(g, ...expr)) : [rest]
    for (let i = 0; i < n; i++) {
      const a = roots[i * 5],
        b = roots[i * 5 + 1],
        c = roots[i * 5 + 2],
        u = roots[i * 5 + 3],
        v = roots[i * 5 + 4],
        w = 1 - u - v
      const left = begin + i * step
      for (const k of [a, b, c]) {
        assert.equal(joint.getX(k), 2)
        assert.equal(Math.round(tint.getW(k)), 9)
        if (tint.getW(k) > 9) invalid++
      }
      const centre = (p, k, d) => (p[k * 3 + d] + p[k * 3 + 3 + d]) * 0.5
      for (let k = left; k < left + step; k++) {
        assert.equal(joint.getX(k), 2)
        assert.equal(tint.getW(k), 10.25)
        assert.equal(uv.getX(k), (k - left) % 2)
        if (k < left + 2) assert.equal(uv.getY(k), 0)
        if (k >= left + step - 2) assert.equal(uv.getY(k), 1)
      }
      const distance = (p, r, f) => Math.hypot(...[0, 1, 2].map((d) => centre(p, r, d) - f(d))) * 1000
      const length = distance(rest, left + step - 2, (d) => centre(rest, left, d))
      minLength = Math.min(minLength, length)
      maxLength = Math.max(maxLength, length)
      for (let posed of poses) {
        const error = distance(
          posed,
          left,
          (d) => posed[3 * a + d] * u + posed[3 * b + d] * v + posed[3 * c + d] * w,
        )
        maxDistance = Math.max(maxDistance, error)
        if (error > 0.45) contact++
        const stretched = distance(posed, left + step - 2, (d) => centre(posed, left, d))
        if (Math.abs(length - stretched) > 0.0001) stuck++
        tests++
      }
      faces += step - 2
    }
    console.log({ id, level, guides: n })
  }
console.log({ tests, faces, invalid, contact, stuck, maxDistance, maxLength, minLength })
assert(tests > 50000)
assert.equal(invalid, 0)
assert.equal(contact, 0)
assert.equal(stuck, 0)
assert(maxLength < 22 && minLength > 0.27)
delete globalThis.cutRoots
