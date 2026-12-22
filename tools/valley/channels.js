export async function audit(page) {
  const summary = await page.evaluate(() => {
    const { U, renderer } = check
    const gl = renderer.getContext()
    const counts = []
    for (const p of renderer.info.programs) {
      const inputs = p.getUniforms().map
      if (!inputs.registry) continue
      const n = gl.getProgramParameter(p.program, gl.ACTIVE_UNIFORMS)
      const a = []
      for (let i = 0; i < n; i++) {
        const u = gl.getActiveUniform(p.program, i)
        if ([gl.SAMPLER_2D, gl.SAMPLER_3D, gl.SAMPLER_CUBE, gl.SAMPLER_2D_SHADOW].includes(u.type))
          a.push(u.name)
      }
      counts.push(a.length)
    }
    return {
      skin: U.complexion?.value?.image?.width,
      hair: U.locks?.value?.image?.width,
      max: gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS),
      counts,
    }
  })
  return { summary }
}
