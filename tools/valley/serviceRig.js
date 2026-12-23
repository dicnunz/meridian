// Development only. Rebuild both architectural passes for a loaded
// survey tile. The first kerb / front door points identify the tile
// exactly. The normal browser build is always checked again for
// contact, streaming, ambient shadow and culling, which stay untouched.
import { build } from 'esbuild'
import { surveyImage } from '../encode.js'
import assert from 'node:assert/strict'
function pack(a) {
  const data = a.array
  return {
    type: data.constructor.name,
    size: a.itemSize,
    normal: a.normalized,
    bytes: Buffer.from(data.buffer, data.byteOffset, data.byteLength).toString('base64'),
  }
}
export async function audit(page, o = {}) {
  const { outputFiles } = await build({
    stdin: {
      contents: [
        "import { dressTile } from './src/counties/dress.js'",
        "import { streets } from './src/roads/state.js'",
        "import { setHeightMap } from './src/land.js'",
        'export const load=survey=>{setHeightMap(survey);streets()}',
        'export const tile=(args,detail)=>dressTile(...args,detail)',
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
  api.load(surveyImage().rgba)
  const results = []
  for (const tile of o.tiles || [[-7, -8, -5, -1]]) {
    for (const detail of [0, 1]) {
      for (const [g, , kind] of api.tile(tile, detail)) {
        if (!['verandas', 'porches'].includes(kind)) continue
        const pos = g.attributes.position.array
        const coords = Array.from(pos.slice(0, 12))
        const found = await page.evaluate(
          ({ kind, coords }) => {
            const matches = []
            for (const ob of check.scene.children) {
              if (ob.userData.kind !== kind) continue
              const p = ob.geometry.attributes.position.array
              if (coords.every((v, i) => Math.abs(v - p[i]) < 0.007)) matches.push(ob.id)
            }
            return matches
          },
          { kind, coords },
        )
        if (!found.length) {
          results.push({ tile, kind, unloaded: true })
          continue
        }
        assert.equal(found.length, 1)
        const attrs = Object.fromEntries(Object.entries(g.attributes).map(([k, a]) => [k, pack(a)]))
        const result = await page.evaluate(
          ({ id, index, attrs }) => {
            const ob = check.scene.children.find((o) => o.id === id)
            const old = ob.geometry
            const g = new old.constructor()
            function read(a, ref) {
              const bytes = Uint8Array.from(atob(a.bytes), (c) => c.charCodeAt(0))
              return new ref.constructor(new globalThis[a.type](bytes.buffer), a.size, a.normal)
            }
            for (const [k, a] of Object.entries(attrs)) g.setAttribute(k, read(a, old.attributes[k] || old.attributes.position))
            g.setIndex(read(index, old.index))
            g.computeBoundingSphere()
            const { sight, ...data } = old.userData
            g.userData = data
            old.dispose()
            ob.geometry = g
            return { id, old: old.index.count / 6, next: g.index.count / 6 }
          },
          { id: found[0], index: pack(g.index), attrs },
        )
        results.push({ tile, kind, ...result })
      }
    }
  }
  return { results, summary: results.map((t) => (t.unloaded ? 'off' : t.old + '>' + t.next)).join(' ') }
}
