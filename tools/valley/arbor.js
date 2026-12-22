// Studio look development only. Swap the complete near geometry and its
// matching projections inside a disposable game. Preserve live transforms
// and foliage masks. A cold production build still validates the result.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
function attribute(a) {
  const b = a.array
  return [
    b.constructor.name,
    a.itemSize,
    Buffer.from(b.buffer, b.byteOffset, b.byteLength).toString('base64'),
  ]
}
export async function audit(page, { stock, geometry = true, atlas = true }) {
  if (stock) assert(/^[a-zA-Z0-9_-]+$/.test(stock))
  const dir = !stock || stock === 'original' ? 'assets' : 'qa/works/tmp/' + stock
  const data = [],
    maps = {}
  if (stock && geometry) {
    const fresh = await build({
      entryPoints: ['src/crown.js'],
      bundle: true,
      write: false,
      format: 'esm',
      platform: 'node',
    })
    const { crownModels } = await import(
      'data:text/javascript;base64,' + Buffer.from(fresh.outputFiles[0].contents).toString('base64')
    )
    const src = new Int16Array(new Uint8Array(readFileSync(dir + '/trees.dat')).buffer)
    const batch = crownModels(src)
    for (const g of batch) {
      data.push(
        Object.fromEntries(
          Object.entries({ ...g.attributes, index: g.index }).map(([k, a]) => [k, attribute(a)]),
        ),
      )
    }
  }
  if (stock && atlas)
    for (const k of ['stand', 'boughs', 'overstory'])
      maps[k] = readFileSync(dir + '/' + k + '.webp').toString('base64')
  const result = await page.evaluate(
    async ({ data, maps }) => {
      const { U, scene, p } = check
      const forms = scene.children.filter((n) => n.userData.kind === 'sapling')
      if (forms.length !== 12) throw Error('Wrong plant count ' + forms.length)
      for (const [j, row] of data.entries()) {
        const old = forms[j].geometry,
          fresh = old.clone()
        for (const [k, [type, stride, bytes]] of Object.entries(row)) {
          const ref = k === 'index' ? old.index : old.attributes[k]
          const v = new globalThis[type](Uint8Array.from(atob(bytes), (c) => c.charCodeAt(0)).buffer)
          const attr = new ref.constructor(v, stride)
          if (k === 'index') fresh.setIndex(attr)
          else fresh.setAttribute(k, attr)
        }
        fresh.computeBoundingSphere()
        forms[j].geometry = fresh
        old.dispose()
      }
      for (const [name, base64] of Object.entries(maps)) {
        const t = U[name].value
        const im = new Image()
        im.src = 'data:image/webp;base64,' + base64
        await im.decode()
        t.dispose()
        t.image = im
        t.needsUpdate = true
      }
      const shaders = check.renderer.info.programs.filter((x) => x.diagnostics && !x.diagnostics.runnable)
      const counts = {}
      const angles = []
      for (const n of scene.children)
        if (n.geometry?.userData?.trees) {
          for (const row of n.geometry.userData.trees) {
            const [x, y, z, w, id, b, a] = row
            const r = Math.hypot(p.x - x, p.z - z)
            if (r < 80) {
              counts[id] = (counts[id] || 0) + 1
              angles.push({ x, y, z, w, id, b, a, r })
            }
          }
        }
      angles.sort((a, b) => a.r - b.r)
      return {
        counts,
        near: angles.slice(0, 40),
        summary: {
          changed: data.length,
          errors: shaders.length,
          models: forms.map((n) => [n.geometry.index.count / 3, n.geometry.instanceCount]),
          textures: ['stand', 'overstory', 'boughs'].map((k) => [
            U[k].value.image.width,
            U[k].value.image.height,
          ]),
          pos: [p.x, p.y, p.z],
          nearest: angles.length ? angles[0] : null,
        },
      }
    },
    { data, maps },
  )
  return result
}
