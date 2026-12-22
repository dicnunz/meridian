// Count projection passes, excluded batches and active samplers from
// the actual WebGL programs. The packed game is already in the page.
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
export async function audit(page, o = {}) {
  const report = await page.evaluate(({ draw, view }) => {
    const { renderer: r, scene, U, frame, p, settings } = check
    const gl = r.getContext()
    const calls = []
    const saved = r.render
    if (view) Object.assign(settings, view)
    r.render = function (s, c) {
      const prev = r.info.render
      const t = r.info.autoReset ? 0 : prev.triangles
      const n = r.info.autoReset ? 0 : prev.calls
      const start = performance.now()
      const out = saved.call(this, s, c)
      const rt = r.getRenderTarget()
      const pass = U.lampCast.value
      if (pass) {
        const groups = []
        for (const o of scene.children) {
          if (!o.visible || !o.layers.test(c.layers)) continue
          const g = o.geometry
          const count =
            Math.min(g.drawRange.count, g.index?.count || g.attributes.position?.count || 0) *
            (g.instanceCount || 1)
          groups.push([o.name || o.userData.kind || o.userData.fixedShade || o.id, Math.round(count / 3)])
        }
        groups.sort((a, b) => b[1] - a[1])
        calls.push({
          target: rt ? [rt.width, rt.height] : [],
          t: Math.round(performance.now() - start),
          calls: r.info.render.calls - n,
          triangles: r.info.render.triangles - t,
          groups,
        })
      }
      return out
    }
    try {
      if (draw) {
        frame(performance.now(), undefined, p.now)
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
      }
    } finally {
      r.render = saved
    }
    const programs = []
    let failed = 0
    for (const pg of r.info.programs) {
      if (!gl.getProgramParameter(pg.program, gl.LINK_STATUS)) {
        failed++
        continue
      }
      const n = gl.getProgramParameter(pg.program, gl.ACTIVE_UNIFORMS)
      const list = [],
        labels = []
      for (let j = 0; j < n; j++) {
        const u = gl.getActiveUniform(pg.program, j)
        if (
          [
            gl.SAMPLER_2D,
            gl.SAMPLER_3D,
            gl.SAMPLER_CUBE,
            gl.SAMPLER_2D_SHADOW,
            gl.SAMPLER_2D_ARRAY,
          ].includes(u.type)
        )
          list.push([u.name, u.size])
        else if (u.name.startsWith('lamp')) labels.push(u.name)
      }
      programs.push({ labels, list, count: list.reduce((s, x) => s + x[1], 0) })
    }
    programs.sort((a, b) => b.count - a.count)
    const lights = programs.filter((q) => q.labels.includes('lampPower')).length
    return {
      programs,
      calls,
      summary: {
        lights,
        programs: programs.length,
        failed,
        max: programs[0].count,
        limit: gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS),
        error: gl.getError(),
        fast: U.fast.value,
        loss: gl.isContextLost(),
        layers: calls.map((q) => [q.calls, q.triangles]),
        power: U.lampPower.value.toArray(),
        map: U.lampMap.value.toArray(),
      },
    }
  }, o)
  const path = o.dir || 'lab'
  assert(/^[-_a-zA-Z0-9]+$/.test(path))
  writeFileSync('qa/' + path + '/lamp-audit.json', JSON.stringify(report, null, 1))
  const s = report.summary
  assert(!s.failed && !s.error && !s.loss && s.lights > 0, JSON.stringify(s))
  if (o.expected) assert.equal(s.layers.length, o.expected)
  return report
}
