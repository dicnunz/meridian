import { nearbyBounds } from './nearbyBounds.js'
import { U, mesh, scene } from './render.js'
import { X, Z, shift, ground } from './land.js'
import { address } from './parcels.js'
import { install } from './fittings.js'
import { furnish } from './furnish.js'
import { residence, openFactor, light, sofa } from './residence.js'

export const furnishingBounds = []
export const indoorShapes = nearbyBounds(furnishingBounds)
export function interiors(mat) {
  let old = new Map(),
    tag = ''
  function dispose(asset) {
    scene.remove(asset.obj)
    asset.fittings.dispose()
    asset.obj.geometry.dispose()
  }
  function stream(p) {
    const cells = new Map()
    const cx = Math.round((p.x - shift(p.z)) / X)
    const cy = Math.round(p.z / Z)
    indoorShapes.reset()
    furnishingBounds.length = 0
    if (Math.abs(p.x - shift(p.z) - cx * X) < 132 && p.y - ground(p.x, p.z) < 47) {
      const row = Math.round((p.z - cy * Z) / 44)
      for (let i = row - 2; i <= row + 2; i++)
        for (let t of [-1, 1]) {
          const a = address(cx, cy, i, t)
          if (!a || Math.hypot(a.x - p.x, a.z - p.z) > 43) continue
          const h = residence(a)
          if (Math.abs(p.y - h.floor) > 39) continue
          let asset = old.get(h.id)
          if (asset && Math.abs(asset.h.x - h.x) > 1) {
            dispose(asset)
            asset = null
          }
          if (!asset) {
            const g = furnish(h),
              obj = mesh(g, mat)
            obj.layers.enable(1)
            Object.assign(obj.userData, { kind: 'interior', limit: 46, fastLimit: 24 })
            asset = { h, obj, fittings: install(h, g.userData.fittings) }
          }
          asset.fittings.approach(p)
          cells.set(h.id, asset)
          furnishingBounds.push(...asset.obj.geometry.userData.bounds)
        }
    }
    for (let [id, asset] of old)
      if (!cells.has(id)) {
        dispose(asset)
      }
    old = cells
  }
  return (p) => {
    const key = [Math.round(p.x / 6), Math.round(p.y / 9), Math.round(p.z / 6)].join()
    if (key !== tag) {
      tag = key
      stream(p)
    }
    let nearest = null,
      best = Infinity
    for (const { h } of old.values()) {
      const d = Math.hypot(p.x - h.x, p.z - h.z)
      if (d < best) {
        nearest = h
        best = d
      }
    }
    const h = nearest
    if (!h) {
      U.focusHouse.value.set(0, -803, 0, 0)
      U.portal.value.set(0, 0, 0, 0)
      p.entry = null
      return
    }
    U.focusHouse.value.set(h.x, h.floor, h.z, h.side)
    U.homePlan.value.set(h.hand, +h.tall, +light(h), sofa(h).u)
    const open = openFactor(h, p)
    U.portal.value.set(h.x - 4.418 * h.side, h.z, 0.982 * open, 1)
    p.entry = open ? { id: h.id, open } : null
  }
}
