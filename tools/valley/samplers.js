// Check *linked* sampler use on real WebGL2 drivers. Programs sharing
// declarations do not necessarily share the same active textures.
import assert from 'node:assert/strict'
export async function audit(page) {
  const info = await page.evaluate(() => {
    const renderer = check.renderer,
      gl = renderer.getContext()
    const types = new Set(
      Object.getOwnPropertyNames(WebGL2RenderingContext.prototype)
        .concat(Object.getOwnPropertyNames(Object.getPrototypeOf(gl)))
        .filter((type) => type.match(/SAMPLER(_[23]D|_CUBE)/))
        .map((type) => gl[type]),
    )
    for (const type of [
      gl.SAMPLER_2D,
      gl.SAMPLER_3D,
      gl.SAMPLER_CUBE,
      gl.SAMPLER_2D_ARRAY,
      gl.SAMPLER_2D_SHADOW,
      gl.INT_SAMPLER_2D,
      gl.UNSIGNED_INT_SAMPLER_2D,
    ])
      types.add(type)
    const programs = []
    for (const p of renderer.info.programs) {
      const linked = p.program
      if (!linked || !gl.getProgramParameter(linked, gl.LINK_STATUS)) continue
      const bindings = []
      let total = 0
      for (let i = 0, n = gl.getProgramParameter(linked, gl.ACTIVE_UNIFORMS); i < n; i++) {
        const u = gl.getActiveUniform(linked, i)
        if (types.has(u.type)) {
          bindings.push(u.name)
          total += u.size
        }
      }
      programs.push({ id: p.id, total, bindings: bindings.sort() })
    }
    const limit = gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)
    return { programs: programs.sort((a, b) => b.total - a.total), limit }
  })
  const { programs, limit } = info
  const facades = programs.filter((p) => p.bindings.includes('directory'))
  const summary = {
    programs: programs.length,
    limit,
    max: programs[0]?.total,
    facades: facades.map((p) => p.total),
    rooms: programs.filter((p) => p.bindings.includes('flats')).map((p) => p.total),
  }
  assert(summary.max <= limit, 'driver sampler overflow')
  return { summary, programs }
}
