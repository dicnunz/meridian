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
  const { rows: data, sceneItems } = await page.evaluate(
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
      const prepass = new Map()
      const filters = new Map(),
        simplified = new Map()
      const ext = gl.getExtension('EXT_texture_filter_anisotropic')
      function switchFilter(n) {
        if (!ext) return
        const textures = new Set()
        for (const ob of site.all) {
          for (const name of ['worksScan', 'kitPaint', 'kitSkin', 'printedStock', 'foundryType']) {
            const tex = ob.material?.uniforms?.[name]?.value
            if (tex) textures.add(tex)
          }
        }
        for (const tex of textures) {
          const ptr = r.properties.get(tex).__webglTexture
          if (!ptr) continue
          const arr = tex.isDataArrayTexture
          const target = arr ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D
          const prev = gl.getParameter(arr ? gl.TEXTURE_BINDING_2D_ARRAY : gl.TEXTURE_BINDING_2D)
          gl.bindTexture(target, ptr)
          if (!filters.has(ptr))
            filters.set(ptr, gl.getTexParameter(target, ext.TEXTURE_MAX_ANISOTROPY_EXT))
          gl.texParameterf(target, ext.TEXTURE_MAX_ANISOTROPY_EXT, n || filters.get(ptr))
          gl.bindTexture(target, prev)
        }
      }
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
        if (mode === 'flat' || mode === 'opaque' || mode === 'hard') {
          const before = []
          try {
            for (const item of site.all) {
              if (!item.visible || !item.layers.isEnabled(0)) continue
              const source = item.material
              if (source.transparent || source.defines.VINE) continue
              const id = mode + source.id
              let alt = simplified.get(id)
              if (!alt) {
                const fs =
                  mode === 'flat'
                    ? 'void main(){gl_FragColor=vec4(.5,.5,.5,1.);}'
                    : source.fragmentShader.replaceAll('discard;', mode === 'hard' ? 'return;' : '{}')
                alt = new source.constructor({
                  side: source.side,
                  defines: { ...source.defines },
                  vertexShader: source.vertexShader,
                  fragmentShader: fs,
                  uniforms: source.uniforms,
                })
                simplified.set(id, alt)
              }
              before.push([item, source])
              item.material = alt
            }
            return original.apply(r, arguments)
          } finally {
            for (const [item, source] of before) item.material = source
          }
        }
        if (mode === 'z' || mode === 'mask') {
          const old = []
          const hide = []
          const open = r.autoClear
          try {
            for (const item of root.children) {
              if (!item.visible || !item.layers.isEnabled(0)) continue
              if (
                !places.has(item) ||
                item.material.transparent ||
                item.material.defines.VINE ||
                (mode === 'mask' &&
                  (item.material.defines.STORES || /engine|rotor|runner/i.test(item.name)))
              ) {
                hide.push(item)
                item.visible = false
                continue
              }
              const source = item.material
              let depth = prepass.get(source)
              if (!depth) {
                depth = new source.constructor({
                  side: source.side,
                  depthWrite: true,
                  colorWrite: false,
                  defines: { ...source.defines },
                  vertexShader: source.vertexShader,
                  fragmentShader: 'void main(){gl_FragColor=vec4(0.);}',
                  uniforms: source.uniforms,
                })
                prepass.set(source, depth)
              }
              old.push([item, source])
              item.material = depth
            }
            original.apply(r, arguments)
          } finally {
            for (const item of hide) item.visible = true
            for (const [item, source] of old) item.material = source
          }
          r.autoClear = false
          try {
            return original.apply(r, arguments)
          } finally {
            r.autoClear = open
          }
        }
        const hidden = []
        for (const item of root.children) {
          if (!item.visible || !item.layers.isEnabled(0)) continue
          const house = places.has(item) || item.name === 'Waterworks airborne fibres'
          const kind = item.userData.kind
          const cover =
            mode === 'empty' ||
            (mode === 'flags' && house && item.material.defines.POLISHED) ||
            (mode === 'plain' &&
              house &&
              !Object.keys(item.material.defines || {}).some((k) =>
                ['VINE', 'POLISHED', 'STORES', 'FLUME'].includes(k),
              )) ||
            (mode === 'base' &&
              house &&
              !/engine|rotor|runner|lighting|switchgear|hoist/i.test(item.name)) ||
            (mode === 'apron' &&
              house &&
              /garden|delivery|sprays|canopy|trolley|regulator|cables|unloading|quay|sill|windfall|berth/i.test(
                item.name,
              )) ||
            (mode === 'race' && house && item.material.defines.FLUME) ||
            (mode === 'kits' && house && item.material.defines.STORES) ||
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
      const sceneItems = []
      const draw = r.render
      if (store)
        r.render = function (root, cam) {
          if (!sceneItems.length && root === scene && cam.layers.isEnabled(0) && !U.mirroring.value) {
            for (const ob of site.all)
              if (ob.visible && ob.layers.isEnabled(0)) {
                const g = ob.geometry
                const n = Math.min(g.drawRange.count, g.index?.count || g.attributes.position.count)
                const { min: a, max: b } = g.boundingBox
                sceneItems.push([
                  ob.name,
                  Math.floor(n / 3),
                  [...a, ...b].map((x) => +x.toFixed(1)),
                  Object.keys(ob.material.defines),
                ])
              }
            sceneItems.sort((a, b) => b[1] - a[1])
          }
          return draw.apply(r, arguments)
        }
      const rows = []
      const measure = (list) => list.slice().sort((a, b) => a - b)[list.length >> 1]
      try {
        for (const variant of trial.split(',')) {
          mode = variant
          switchFilter(variant.startsWith('filter') ? Number(variant.slice(6)) : 0)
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
        switchFilter(0)
        for (const material of simplified.values()) material.dispose()
        for (const material of prepass.values()) material.dispose()
        r.render = original
      }
      return { rows, sceneItems }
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
  return { tag, trial, summary: data.map((v) => [v.mode, ...v.median]), data, sceneItems }
}
