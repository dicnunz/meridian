// Replant one street tile in the running development build, for fast
// comparison of mesh variants with the normal light and camera pipeline.
// Discard the old visibility partition when triangle counts change. Verify the final mesh in a fresh game.
import { build } from 'esbuild'
import { surveyImage } from '../encode.js'
import assert from 'node:assert/strict'
let image
export async function audit(page, o = {}) {
  const { outputFiles } = await build({
    stdin: {
      contents: [
        "import { dressTile } from './src/counties/dress.js'",
        "import { streets } from './src/roads/state.js'",
        "import { setHeightMap } from './src/land.js'",
        "export const tile=(survey,args)=>{setHeightMap(survey);streets();return dressTile(...args).find(p=>p[2]==='porches')[0]}",
      ].join('\n'),
      resolveDir: process.cwd(),
    },
    bundle: true,
    platform: 'node',
    format: 'esm',
    write: false,
  })
  const api = await import(
    'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
  )
  const g = api.tile((image ??= surveyImage().rgba), o.tile || [14, -29, -5, -1, 1])
  function pack(a) {
    const data = a.array
    return {
      type: data.constructor.name,
      size: a.itemSize,
      normal: a.normalized,
      bytes: Buffer.from(data.buffer, data.byteOffset, data.byteLength).toString('base64'),
    }
  }
  const attrs = Object.fromEntries(Object.entries(g.attributes).map(([k, a]) => [k, pack(a)]))
  const summary = await page.evaluate(
    ({ index, attrs, at }) => {
      const [x, y, z] = at
      let best = 9,
        ob
      for (const candidate of check.scene.children) {
        if (candidate.userData.kind !== 'porches') continue
        const { position: p, tint } = candidate.geometry.attributes
        for (let i = 0; i < p.count; i += 4) {
          const dx = p.getX(i) - x,
            dz = p.getZ(i) - z
          if (dx * dx + dz * dz >= best) continue
          // Float16 data is still kept in a plain BufferAttribute.
          const m = tint.array[i * 4 + 3]
          if (m !== 78 && (m < 571 || m > 576)) continue
          best = dx * dx + dz * dz
          ob = candidate
        }
      }
      if (!ob) throw Error('First photograph the target bed')
      const old = ob.geometry
      const g = new old.constructor()
      const read = (a, ref) => {
        const bytes = Uint8Array.from(atob(a.bytes), (c) => c.charCodeAt(0))
        const data = new globalThis[a.type](bytes.buffer)
        return new ref.constructor(data, a.size, a.normal)
      }
      for (const [k, a] of Object.entries(attrs)) g.setAttribute(k, read(a, old.attributes[k]))
      g.setIndex(read(index, old.index))
      g.computeBoundingSphere()
      const { sight, ...unchanged } = old.userData
      g.userData = unchanged
      let nearest = 9
      const p = g.attributes.position
      for (let i = 0; i < p.count; i += 4) {
        const dx = p.getX(i) - x,
          dz = p.getZ(i) - z
        nearest = Math.min(nearest, dx * dx + dz * dz)
      }
      if (nearest > 1) throw Error('Wrong survey tile')
      old.dispose()
      ob.geometry = g
      return { target: ob.id, old: old.index.count / 6, next: g.index.count / 6, best, nearest }
    },
    { index: pack(g.index), attrs, at: o.at || [20262, 115, -45325.62] },
  )
  assert(summary.best < 1 && summary.nearest < 1)
  return { summary }
}
