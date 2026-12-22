// Read back the working atlas and the current street draw after the
// exposure, including live and submitted vertex counts. This audit
// runs inside a throwaway offline browser session.
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
export async function audit(page, o) {
  const result = await page.evaluate(() => {
    const { U, scene, p, renderer } = check
    const atlas = U.directory.value.image
    const a = document.createElement('canvas')
    a.width = 512
    a.height = 896
    const g = a.getContext('2d', { willReadFrequently: true })
    g.drawImage(atlas, 1024, 0, 512, 896, 0, 0, 512, 896)
    const raw = g.getImageData(34, 177, 444, 471).data
    const tones = new Set()
    let water = 0,
      land = 0
    for (let i = 0; i < raw.length; i += 4) {
      tones.add((raw[i] << 16) + (raw[i + 1] << 8) + raw[i + 2])
      if (raw[i + 1] > raw[i] + 30) water++
      else land++
    }
    const groups = {}
    let bytes = 0,
      quad = 0
    const parts = []
    for (let node of scene.children) {
      const id = node.userData.kind
      if (!['porches', 'streetGlass', 'verandas', 'shopStock', 'stockGlass', 'merchandise'].includes(id))
        continue
      const group = (groups[id] ??= { count: 0, draws: 0, vertices: 0, drawn: 0, bytes: 0 })
      const g = node.geometry
      if (!g) continue
      group.count++
      const size = [g.index, ...Object.values(g.attributes)].reduce(
        (m, a) => m + (a?.array?.byteLength || 0),
        0,
      )
      group.vertices += g.attributes.position.count
      group.bytes += size
      bytes += size
      if (!node.layers.isEnabled(0) || !node.visible) continue
      const count = Math.min(g.index.count, g.drawRange.count)
      group.drawn += count / 3
      quad += count / 6
      group.draws += count ? 1 : 0
      parts.push([id, g.attributes.position.count, count / 6, size, g.boundingSphere.radius])
    }
    const mb = (n) => Math.round(n / 10485.76) * 0.01
    const shader = renderer.info.programs.filter((x) => x.diagnostics && !x.diagnostics.runnable).length
    return {
      summary: {
        at: [p.x, p.z],
        tones: tones.size,
        water,
        land,
        triangles: quad * 2,
        mb: mb(bytes),
        heap: mb(performance.memory?.usedJSHeapSize || 0),
        shader,
      },
      groups,
      parts,
      image: a.toDataURL('image/png').split(',')[1],
    }
  })
  const { image, ...records } = result
  assert.match(o.tag || 'current', /^[a-z0-9_-]+$/i)
  writeFileSync('qa/lab/survey-' + (o.tag || 'current') + '.png', Buffer.from(image, 'base64'))
  console.log(records.groups)
  assert(records.summary.water > 0 && records.summary.land > 0 && records.summary.tones > 1200)
  assert.equal(records.summary.shader, 0)
  return records
}
