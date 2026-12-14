import { publicPlaces } from './cornershop.js'
import { installStreetKit } from './furnish.js'
import { plantStands, avenueTrees } from './avenueTrees.js'
import { roadside } from './roadside.js'
import { U, mesh, cascadeCache, shader } from '../render.js'
import { shadowBounds } from '../cluster.js'
import { bell } from '../bell/survey.js'
import { registerGround, tiles } from './feet.js'
import { drawCells } from './matrix.js'
import { roadVertex, roadSurface } from './bitumen.js'

const { min } = Math
// Layer zero also covers the rear-view and reflected cameras. Shadow
// layers select a separate set of cells in the same draw buffers.
export function localMesh(g, material, tag) {
  const { reach, quick = reach, kind, order = 0, cast = false, offset = 1, skip = 0 } = tag
  const o = mesh(g, material, order)
  o.position.set(bell.x, 0, bell.z)
  o.userData.kind = 'borough-' + kind
  if (cast) o.userData.fixedShade = 'local'
  if (g.userData.steps) registerGround(tiles(g, g.userData.steps))
  const sections = drawCells(g, offset)
  let view = null,
    far = reach
  if (!g.boundingSphere) g.computeBoundingSphere()
  const { center, radius } = g.boundingSphere
  const r = radius + offset
  o.userData.bays = (eye, fast, planes, sphere) => {
    view = planes
    far = fast ? quick : reach
    const x = bell.x + center.x - eye.x,
      z = bell.z + center.z - eye.z
    const y = center.y - eye.y
    o.layers.mask = 0
    const d = x * x + y * y + z * z
    if (far > 0 && d < (r + far) ** 2 * 1.063) {
      sphere.center.set(x * 0.996, y + (x * x) / 30000, z)
      sphere.radius = r * 1.038
      if (planes.intersectsSphere(sphere)) o.layers.enable(0)
    }
    if (cast && d < (r + 249) ** 2) {
      if (fast) o.layers.enable(3)
      else {
        o.layers.enable(1)
        if (U.hasDetail.value) o.layers.enable(2)
      }
    }
  }
  o.onBeforeRender = () => {
    const casting = U.casting.value
    const volume = casting
      ? !U.fast.value && !U.detailCast.value
        ? cascadeCache.bounds
        : shadowBounds(U.sun.value, U.lightGrid.value, U.detailCast.value, U.fast.value)
      : view
    if (volume) sections.select(U.eye.value, volume, casting ? min(far, 252) : far, skip)
  }
  return o
}
export function placeCity(parts) {
  const asphalt = shader(roadVertex, roadSurface)
  for (let [g, , t] of parts) if (t.surface === 'street') localMesh(g, asphalt, t)
  const signs = roadside()
  const cover = avenueTrees(signs)
  const kit = installStreetKit(signs, cover)
  publicPlaces(kit)
  plantStands(cover.trees)
  return function cityStep(p, clock, fast) {
    signs.step(p, clock)
  }
}
