// One surveyed origin for a landmark, its collision volumes, seating,
// lighting, sound and anything animated inside it. Distances in metres.
import { foot } from '../planting.js'
import { placement } from '../placements.js'
import { townPoint } from './grove.js'
const { cos, sin, min, max } = Math
export function sitePlan(layout, field) {
  const { get, solid } = layout
  const pieces = {},
    sites = [],
    solids = []
  const put = (key, row) => {
    const list = (pieces[key] ??= [])
    list.push(row)
    return row
  }
  for (let { p } of layout.plots)
    for (let pad of p.land) {
      const [x, z] = townPoint(p, pad.x, pad.z),
        y = get(x, z)
      const { a, w, h, type, data } = pad
      const co = cos(a),
        si = sin(a)
      const world = (u, v) => [x + u * co + v * si, z + v * co - u * si]
      const local = ([X, Z]) => [(X - x) * co - (Z - z) * si, (X - x) * si + (Z - z) * co]
      const surface = (u, v) => get(...world(u, v)) - y
      const fit = foot([x, z], y, a, get)
      const margin = [0, 0]
      for (let u of [-w * 0.5, 0, w * 0.5])
        for (let v of [-h * 0.5, 0, h * 0.5]) {
          const dy = surface(u, v)
          margin[0] = min(margin[0], dy)
          margin[1] = max(margin[1], dy)
        }
      function place(
        key,
        u = 0,
        lift = 0,
        v = 0,
        angle = 0,
        k = 0,
        l = 0,
        m = 0,
        n = 0,
        f = 0,
        sx = 1,
        sy = 1,
        sz = 1,
      ) {
        const [X, Z] = world(u, v)
        return put(key, placement(X, y + lift, Z, a + angle, k, l, m, n, f, sx, sy, sz))
      }
      function level(key, u = 0, v = 0, angle = 0, n = 0, f = 0, sx = 1, sy = 1, sz = 1) {
        const [X, Z] = world(u, v),
          H = get(X, Z)
        const [du, dv] = foot([X, Z], H, a + angle, get)
        return put(key, placement(X, H, Z, a + angle, -1, du, dv, n, f, sx, sy, sz))
      }
      const shapes = []
      const keep = (shape) => {
        solids.push(shape)
        shapes.push(shape)
        return shape
      }
      const post = (u, v, r, height, bottom = -0.25) =>
        keep(solid.circle(world(u, v), y + bottom, r, height - bottom))
      const wall = (u, v, width, depth, height, angle = 0, bottom = -0.25) =>
        keep(solid.block(world(u, v), y + bottom, width, height - bottom, depth, a + angle))
      const shade = (u, v, r, energy) => field?.shade(...world(u, v), r, energy)
      const light = (u, H, v, energy) => {
        const [X, Z] = world(u, v)
        field?.glow(X, y + H, Z, energy)
      }
      sites.push({
        p,
        pad,
        type,
        w,
        h,
        a,
        data,
        x,
        y,
        z,
        world,
        local,
        surface,
        margin,
        fit,
        place,
        level,
        post,
        wall,
        shade,
        light,
        shapes,
      })
    }
  return { pieces, sites, solids, put, layout, field }
}
