import assert from 'node:assert/strict'
// Run before the first entry in a fresh packaged build to distinguish
// background preparation from same-frame assembly. Repeat after entry
// to inspect the actual buffers bound to the production shaders.
export async function audit(page, o = {}) {
  const result = await page.evaluate(() => {
    const { scene, p, castReady, U, renderer: r, fleetStock, interiorCount } = check
    const faults = [],
      stats = []
    const clean = (v) => Number.isFinite(v)
    const vec = (v) => v.toArray().every(clean)
    const gl = r.getContext()
    const gloves = U.gloves.value
    const inside = p.mode === 'drive' && p.driveCam === 0
    let tris = 0
    for (const ob of scene.children) {
      if (!ob.userData.cabin || !ob.visible) continue
      const name = ob.userData.piece || ob.userData.kind
      const pos = ob.geometry.attributes.position,
        g = ob.geometry
      if (!pos?.count || !g.index?.count) faults.push(name + ' geometry')
      if (!vec(ob.matrixWorld) || !vec(ob.quaternion) || !vec(ob.position)) faults.push(name + ' transform')
      if (!g.index.array.every((i) => i < pos.count)) faults.push(name + ' topology')
      for (const [key, a] of Object.entries(g.attributes)) {
        if (a.count !== pos.count || !a.array.every(clean)) faults.push(name + ' attribute ' + key)
      }
      const occ = g.attributes.occlusion
      const baked = occ?.array.some((x) => x < 175)
      if ((name === 'wheel' || name === 'dashboard') && !baked) faults.push('missing lighting ' + name)
      const tri = g.index.count / 3
      stats.push({ name, vertices: pos.count, tris: tri, baked })
      tris += tri
    }
    if (inside) {
      if (!gloves.every(vec)) faults.push('hand transforms')
      for (let u of [
        'eye',
        'saloon',
        'pilotEye',
        'lacquer',
        'cabinProjection',
        'pilotFrame',
        'paneFit',
        'cabinFold0',
        'cabinFold1',
        'cabinFold2',
        'cabinScuffs',
      ]) {
        if (!U[u] || !vec(U[u].value)) faults.push(u)
      }
      for (let s of ['instruments', 'dialInk', 'rearMap'])
        if (!U[s].value?.image?.width) faults.push('sampler ' + s)
    }
    const summary = {
      cast: castReady,
      fleet: fleetStock(),
      interiors: interiorCount(),
      inside,
      model: p.model,
      draws: stats.length,
      tris,
      renderer: r.info.memory,
      gl: gl.getError(),
      faults,
    }
    return { summary, stats }
  })
  if (o.strict) {
    const { interiors, faults, gl, inside, tris } = result.summary
    assert.equal(interiors, 8)
    assert.equal(gl, 0)
    assert.deepEqual(faults, [])
    if (inside) assert(tris > 50000)
  }
  return result
}
