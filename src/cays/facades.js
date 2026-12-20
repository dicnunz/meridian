// Only the unbroken backing planes in store() and windows() count.
// The rotundas have a rectangular podium and set back immediately
// above it. Never claim the dome, roofs, projecting stairs or sails.
import { facadeScreen, panelKey } from '../borough/occlusion.js'
import { streets } from './lots.js'
import { harbour, quay } from './book.js'
export function elevations() {
  const cells = new Map()
  for (let o of streets().lots) {
    const { x, z, u, v, y, shape, sy, style } = o
    const high = y + sy * (style === shape.key ? shape.eaves : shape.plinth)
    function face(ax, az, bx, bz) {
      const cx = (ax + bx) * 0.5,
        cz = (az + bz) * 0.5
      const key = panelKey(cx, cz)
      let list = cells.get(key)
      if (!list) cells.set(key, (list = []))
      list.push(cx, cz, ax, az, bx, bz, y + 0.009, high - 0.016)
    }
    face(x - u, z + v, x + u, z + v)
    face(x + u, z + v, x + u, z - v)
    face(x + u, z - v, x - u, z - v)
    face(x - u, z - v, x - u, z + v)
  }
  for (let [key, list] of cells) cells.set(key, new Float32Array(list))
  return cells
}
export function portScreen() {
  return facadeScreen(elevations(), { ...harbour, top: quay }, 862, 1036)
}
