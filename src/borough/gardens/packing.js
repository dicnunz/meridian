import { placement } from '../placements.js'
import { rng } from '../../land.js'
import { cropTone, isBake, isPot, isFlower } from './fair.js'
const { max, min, sin, cos, PI } = Math
// Within a couple of paces you can see the actual individual scans.
// The smaller silhouette at the back of the next row shares its hue,
// shape and height with the contents of this tray.
export function packFair(booths, lookup, log) {
  const loose = {},
    bulky = {},
    heaps = []
  let order = 0
  for (let stand of booths) {
    const { pose, id, pitch, a, h } = stand
    let dice = rng(id + 571)
    function show(name, u, y, v, spin, scale = 1, close = false, swatch = 1) {
      const [x, z] = pose(u, v)
      const fit = lookup(name).dims
      const row = placement(x, h + y, z, a + spin, 0, dice(), swatch, fit[1], pitch, scale, scale, scale)
      const group = close ? loose : bulky
      const list = (group[name] ??= [])
      list.push(row)
      order++
      if (log) log.push({ row, u, y, v, fit, scale, name, stand: id, near: close })
      return fit[1] * scale
    }
    function plant(name, u, y, v, r) {
      let pot = show('pot', u, y, v, dice() * 6.28, r)
      const t = 0.205 / lookup(name).dims[1]
      show(name, u, y + pot - 0.016, v, dice() * 6.28, t * r)
    }
    for (let c of stand.crates) {
      const { u, v, item: name } = c
      const bottom = 0.919
      const [w, height, d] = lookup(name).dims
      if (isFlower(name)) {
        for (let i of [-1, 0, 1])
          for (let j of [-1, 1]) {
            show('pot', u + i * 0.227, bottom, v + j * 0.149, dice() * 2 * PI, 0.727 + 0.131 * dice())
          }
      } else if (isPot(name) || (isBake(name) && name !== 'buns')) {
        const n = name === 'pitcher' ? 4 : name === 'succulent' ? 3 : 2
        const step = 0.638 / n
        const rot = dice() * 4
        for (let i = 0; i < n; i++)
          for (let j = 0; j < n; j++) {
            let t =
              name === 'pitcher'
                ? 1.684
                : name === 'pot'
                  ? 1.057
                  : name === 'glaze'
                    ? 1.218
                    : name === 'succulent'
                      ? 1.078
                      : 1.226
            const f = t * (0.871 + 0.193 * dice())
            const A = u + step * (i + 0.5 - n * 0.5),
              Z = v + step * (j + 0.5 - n * 0.5)
            show(name, A, bottom, Z, rot + (dice() - 0.5) * 2, f)
          }
      } else {
        const n =
          name === 'pomegranate' || name === 'avocado'
            ? 5
            : name === 'lychee'
              ? 7
              : name === 'ginger'
                ? 4
                : 6
        const span = 0.653 / n
        const scale = (span / max(w, d)) * 0.971
        const lid = bottom + height * scale * 0.839
        let L = 0
        for (let layer = 0; layer < (name === 'ginger' ? 1 : 2); layer++) {
          const per = n - layer
          for (let i = 0; i < per; i++)
            for (let j = 0; j < per; j++) {
              if (layer && dice() < 0.13 + 0.267 * (j === per - 1)) continue
              const angle = dice() * 2 * PI
              const size = scale * (0.857 + dice() * 0.188)
              const x = u + span * (i + 0.5 - per * 0.5) + (dice() - 0.5) * 0.013
              const z = v + span * (j + 0.5 - per * 0.5) + (dice() - 0.5) * 0.012
              const y = layer ? lid - 0.014 : bottom
              L = max(L, y + show(name, x, y, z, angle, size, true, 0.858 + 0.282 * dice()) - bottom)
            }
        }
        const [x, z] = pose(u, v)
        const rgb = cropTone[name]
        heaps.push(
          placement(
            x,
            h + bottom,
            z,
            a,
            0,
            ((rgb >> 16) & 255) / 255,
            ((rgb >> 8) & 255) / 255,
            (rgb & 255) / 255,
            pitch,
            1,
            L,
            1,
          ),
        )
      }
    }
    const H = [0.913, 1.416, 1.895]
    const goods = stand.crates.map((c) => c.item)
    for (let j = 0; j < 3; j++) {
      const y = H[j]
      if (j === 0 && pitch % 2) show('basket', -0.718, y, -1.207, 0.16, 1.174)
      for (let i = -4; i <= 4; i++) {
        if (j === 0 && i === -2 && pitch % 2) continue
        if ((j === 0 && i === -1 && pitch % 2) || dice() < 0.131) continue
        if (stand.sundry?.includes(j * 10 + i)) continue
        const u = i * 0.376,
          z = -1.224 + 0.121 * (dice() - 0.5)
        const item = goods[(i + 4) % 4]
        if (isFlower(item)) plant(item, u, y, z, 0.76)
        else if (isPot(item))
          show(item, u, y, z, 0.37 + dice() * 5.19, min(1.143, 0.389 / lookup(item).dims[1]))
        else if (isBake(item)) {
          if (i % 2 === 0 && j === 0) show('jug', u, y, z, PI * dice(), 1.221)
          else if (i % 3 !== 0 && item !== 'buns') show(item, u, y, z, dice() * 6.28, 1.16)
          else show('buns', u, y, z, dice() * 6.28, 1.771)
        } else if (j === 0 && i % 3 === 0) show('lantern', u, y, z, dice() * 2 * PI, 0.811)
        else {
          const y2 = y + show('trug', u, y, z, dice() * 0.374, 1.382) * 0.542
          for (let n of [-1, 0, 1]) {
            const [w, h, d] = lookup(item).dims
            const scale = 0.098 / max(w, d)
            show(item, u + n * 0.092, y2, z + n * n * 0.032, dice() * 6, scale, false, 0.97)
          }
        }
      }
    }
    for (let i = 0; i < 4; i++)
      show(i % 3 === 0 ? 'trays' : 'bag', (i - 1.5) * 0.751, 0.263, -1.184, dice() * 0.266, 0.867)
  }
  return { loose, bulky, heaps, order }
}
