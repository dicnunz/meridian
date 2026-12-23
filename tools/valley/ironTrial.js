// Inspect a new pier skin on the existing instance buffers, in the
// production renderer. The final check uses a fresh bundle.
import { build } from 'esbuild'
import assert from 'node:assert/strict'
export async function audit(page, o = {}) {
  const { outputFiles } = await build({
    entryPoints: ['src/civil/plan.js'],
    bundle: true,
    write: false,
    platform: 'node',
    format: 'esm',
    target: 'node24',
  })
  const text = Buffer.from(outputFiles[0].contents).toString('base64')
  const { assemblies } = await import('data:text/javascript;base64,' + text)
  function pack(field) {
    const { array, itemSize, normalized } = field
    return {
      type: array.constructor.name,
      itemSize,
      normalized,
      data: Buffer.from(array.buffer, array.byteOffset, array.byteLength).toString('base64'),
    }
  }
  const set = o.kinds || ['legs', 'plant']
  const parts = assemblies()
    .filter((v) => set.includes(v.kind))
    .map(({ kind, shape }) => ({
      kind,
      index: pack(shape.index),
      attrs: Object.fromEntries(Object.entries(shape.attributes).map(([k, v]) => [k, pack(v)])),
    }))
  assert.equal(parts.length, set.length)
  const summary = await page.evaluate((parts) => {
    const counts = {}
    for (const { kind, index, attrs } of parts) {
      const ob = check.scene.children.find((q) => q.userData?.kind === 'pier-' + kind)
      const g = ob.geometry
      function unpack(field) {
        const bytes = Uint8Array.from(atob(field.data), (ch) => ch.charCodeAt(0))
        return new globalThis[field.type](bytes.buffer)
      }
      const entry = (field, old) => {
        const arr = unpack(field)
        const result = new old.constructor(arr, field.itemSize, field.normalized)
        if (result.array.constructor.name !== field.type) result.array = arr
        return result
      }
      g.dispose()
      for (const [k, f] of Object.entries(attrs)) g.setAttribute(k, entry(f, g.attributes[k]))
      g.setIndex(entry(index, g.index))
      g.boundingBox = g.boundingSphere = null
      g.setDrawRange(0, g.index.count)
      counts[kind] = g.index.count / 3
    }
    return counts
  }, parts)
  return { summary }
}
