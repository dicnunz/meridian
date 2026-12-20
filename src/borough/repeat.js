import { cityScreen } from './occlusion.js'
import { U, mesh, scene, cascadeCache } from '../render.js'
import { bell } from '../bell/survey.js'
import { shadowBounds } from '../cluster.js'
import { layoutRows, scopeOf, drawList, possible } from './placements.js'

const collection = []
let installed = false
// WebGL updates instanced attributes during projectObject, before the
// mesh callback. Compact before the scene instead so the list for a
// shadow caster never replaces the one for the driver's mirror.
function install() {
  if (installed) return
  installed = true
  const old = scene.onBeforeRender
  scene.onBeforeRender = function (renderer, scene, camera, target) {
    old.call(this, renderer, scene, camera, target)
    const casting = U.casting.value
    const volume = casting
      ? !U.fast.value && !U.detailCast.value
        ? cascadeCache.bounds
        : shadowBounds(U.sun.value, U.lightGrid.value, U.detailCast.value, U.fast.value)
      : null
    const zoom = casting ? 1 : Math.min(2.3, Math.max(1, 51 / Math.max(8, camera.fov)))
    const screen = !casting && cityScreen(U)
    for (const ob of collection) {
      if (!ob.visible || !ob.layers.test(camera.layers)) continue
      ob.userData.instances(volume, zoom, screen)
    }
  }
}
// Every tier specifies the outer distance for the view, compact view,
// full light and compact light. Reuse any of the four across tiers.
// A zero-width interval skips an expensive tier, e.g. close engravings.
export function repeat(rows, tiers, material, kind, options = {}) {
  if (!rows.length || !tiers.length) return []
  const scope =
    options.scope ||
    scopeOf(
      tiers.map((t) => t[0]),
      options.pad,
    )
  const layout = layoutRows(rows, scope, options.span)
  return repeatLayout(layout, tiers, material, kind, options)
}
export function repeatLayout(layout, tiers, material, kind, options = {}) {
  install()
  const out = []
  let start = options.start || [0, 0, 0, 0]
  for (let [g, full, quick = full, shade = 0, move = shade, m = material] of tiers) {
    const near = start,
      far = [full, quick, shade, move]
    start = far
    let { mesh: geometry, select } = drawList(g, layout)
    const o = mesh(geometry, m, options.order ?? 0.065)
    const data = o.userData
    o.position.set(bell.x, 0, bell.z)
    data.kind = 'city-' + kind
    if ((shade > near[2] || move > near[3]) && !options.live) {
      data.fixedShade = 'local'
      data.cachePopulation = Math.min(layout.n, Math.max(1, Math.round(layout.n * 0.024)))
    }
    let view, compact
    data.bays = (eye, fast, planes) => {
      view = planes
      compact = +fast
      o.layers.mask = 0
      const limit = far[compact]
      if (limit > near[compact] && possible(layout.total, eye, limit * 2.31, planes)) o.layers.enable(0)
      const cast = far[compact + 2]
      if (cast > near[compact + 2] && possible(layout.total, eye, cast)) {
        if (fast) o.layers.enable(3)
        else {
          o.layers.enable(1)
          if (U.hasDetail.value) o.layers.enable(2)
        }
      }
    }
    data.instances = (volume, zoom, screen) => {
      const which = compact + (volume ? 2 : 0)
      select(U.eye.value, volume || view, near[which] * zoom, far[which] * zoom, screen)
    }
    out.push(o)
    collection.push(o)
  }
  return out
}
