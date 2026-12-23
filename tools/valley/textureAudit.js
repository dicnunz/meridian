// Referencing a sampler without attaching its texture does not always
// throw. It may silently read unit zero, usually a packed terrain map.
import assert from 'node:assert/strict'

export async function audit(page, o = {}) {
  const result = await page.evaluate(() => {
    const r = check.renderer
    const g = r.getContext()
    const kinds = new Set([
      g.SAMPLER_2D,
      g.SAMPLER_CUBE,
      g.SAMPLER_3D,
      g.SAMPLER_2D_ARRAY,
      g.SAMPLER_2D_SHADOW,
      g.INT_SAMPLER_2D,
      g.UNSIGNED_INT_SAMPLER_2D,
    ])
    const records = [],
      missing = [],
      clear = []
    const sampled = new Set()
    for (const m of rehearsal.values()) {
      const program = r.properties.get(m)?.currentProgram
      if (!program?.program || !g.getProgramParameter(program.program, g.LINK_STATUS)) continue
      const seen = []
      for (const u of program.getUniforms().seq) {
        if (!kinds.has(u.type)) continue
        seen.push(u.id)
        sampled.add(u.id)
        if (!(u.id in m.uniforms)) missing.push({ material: m.id, program: program.id, name: u.id })
        else if (m.uniforms[u.id]?.value == null) clear.push([m.id, u.id])
      }
      records.push([m.id, program.id, seen])
    }
    return {
      summary: { materials: records.length, samplers: sampled.size, missing, cleared: clear.length },
      clear,
      all: Array.from(sampled).sort(),
      records,
    }
  })
  if (o.enforce) {
    assert(result.summary.materials > 0, 'audit needs a rendered scene')
    assert.deepEqual(result.summary.missing, [])
  }
  return result
}
