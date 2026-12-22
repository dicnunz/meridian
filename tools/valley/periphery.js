// Controlled GPU cost experiment. Run through the disposable game studio.
// Isolate passes of the same view, keep the live geometry, and restore all
// draw flags before returning. Omissions are never imported by the game.
import { views } from './angles.js'
import { matchingView } from '../../lookouts/locations.js'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
export async function audit(page, o) {
  const tag = o.name || 'intake'
  const v = o.view || views.find((a) => a.slug === tag) || matchingView(new URLSearchParams('look=' + tag))
  assert(v)
  const trial =
    o.trial || 'normal,near,sky,terrain,outside,glass,air,reflect,plants,shell,works,empty,normal'
  const data = await page.evaluate(
    async ({ v, trial, reps, scale, delta, store }) => {
      const { scene, renderer: r, frame, stand, p, settings, U } = check
      const site = scene.userData.pumphouse
      const original = r.render
      const gl = r.getContext(),
        px = new Uint8Array(4)
      stand(v)
      Object.assign(settings, { scale, cycle: 0, fov: v.fov || 63, lamp: false })
      if (v.pose) Object.assign(p, v.pose)
      const places = new Set(site.all)
      const orders = site.all.map((o) => o.renderOrder)
      let mode = 'normal'
      r.render = function (root, cam) {
        const target = r.getRenderTarget()
        const sub = root !== scene
        if (mode === 'air' && target?.width === 1280 && target.height === 368) return
        if (mode === 'reflect' && sub && root.isScene && cam.isPerspectiveCamera) return
        if (mode === 'plate' && U.mirroring.value) return
        if (mode === 'sun' && sub && cam.isOrthographicCamera) return
        const main = root === scene && cam.layers.isEnabled(0) && !U.mirroring.value
        if (!main || ['normal', 'near'].includes(mode)) return original.apply(r, arguments)
        const hidden = []
        for (const item of root.children) {
          if (!item.visible || !item.layers.isEnabled(0)) continue
          const house = places.has(item) || item.name === 'Waterworks airborne fibres'
          const kind = item.userData.kind
          const cover =
            mode === 'empty' ||
            (mode === 'outside' && !house) ||
            (mode === 'works' && house) ||
            (mode === 'terrain' && kind === 'surface') ||
            (mode === 'sky' && kind === 'sky') ||
            (mode === 'glass' && house && item.material.transparent) ||
            (mode === 'plants' && house && item.material.defines?.VINE) ||
            (mode === 'shell' && house && !item.material.transparent) ||
            (mode === 'kinetic' && house && /engine|rotor|runner/i.test(item.name)) ||
            (mode === 'human' && /passenger|people|traveller|fleet|canopy|actor|ensemble/.test(kind))
          if (cover) {
            hidden.push(item)
            item.visible = false
          }
        }
        try {
          return original.apply(r, arguments)
        } finally {
          for (const item of hidden) item.visible = true
        }
      }
      const rows = []
      const measure = (list) => list.slice().sort((a, b) => a - b)[list.length >> 1]
      try {
        for (const variant of trial.split(',')) {
          mode = variant
          for (let i = 0; i < site.all.length; i++) {
            const ob = site.all[i]
            ob.renderOrder = mode === 'near' && !ob.material.transparent ? -0.97 : orders[i]
          }
          const times = [],
            cpu = [],
            calls = [],
            tris = []
          for (let i = -2; i < reps; i++) {
            await new Promise(requestAnimationFrame)
            const a = performance.now()
            frame(a, undefined, v.time + (i + 2) * delta)
            const b = performance.now()
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)
            const c = performance.now()
            if (i >= 0) {
              times.push(+(c - a).toFixed(1))
              cpu.push(+(b - a).toFixed(1))
              calls.push(r.info.render.calls)
              tris.push(r.info.render.triangles)
            }
          }
          const image = store ? r.domElement.toDataURL('image/png').slice(22) : null
          rows.push({
            mode,
            times,
            cpu,
            calls,
            tris,
            median: [measure(cpu), measure(times), measure(calls), measure(tris)],
            image,
          })
          if (gl.isContextLost() || gl.getError()) throw Error('Bad GL state')
        }
      } finally {
        site.all.forEach((ob, i) => (ob.renderOrder = orders[i]))
        r.render = original
      }
      return rows
    },
    { v, trial, reps: o.reps || 5, scale: o.scale || 0.46, delta: o.delta || 0, store: !!o.file },
  )
  if (o.file) {
    assert(/^[A-Za-z0-9_-]+$/.test(o.file))
    const dest = 'qa/works/tmp/' + o.file
    mkdirSync(dest, { recursive: true })
    for (const [i, r] of data.entries()) {
      writeFileSync(dest + '/' + i + '.png', Buffer.from(r.image, 'base64'))
      delete r.image
    }
  }
  return { tag, trial, summary: data.map((v) => [v.mode, ...v.median]), data }
}
