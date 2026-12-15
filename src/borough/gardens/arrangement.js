import { bell } from '../../bell/survey.js'
import { isFlower, isPot, isBake, names } from './fair.js'
import { smooth } from '../../land.js'
const { sin, cos, PI, min, max } = Math
// The three matching slots are used both while the shopper walks
// through the market and on the plates when they put the basket down.
export const atSlot = (j) => [j * 0.148, 0.052 * j * j - 0.026]
export function layOut(note, point, t, place, lookup, served = false) {
  const { x, y, z, angle } = point,
    si = sin(angle),
    co = cos(angle)
  function prop(n, u, h, v, a, s) {
    place(n, x + u * co + v * si, y + h, z + v * co - u * si, angle + a, s)
    return lookup(n).dims[1] * s
  }
  if (!served) prop('basket', 0, 0, 0, 0, 1.121)
  for (let i = 0; i < note.list.length; i++) {
    const row = note.list[i]
    const name = row.model
    const {
      dims: [w, h, d],
    } = lookup(name)
    const span = max(w, d)
    const [U, V] = served ? atSlot(i - 1) : [(i - 1) * 0.103, 0]
    const angle = names.indexOf(name) * 1.833 + 0.322 * i
    const a = served ? t - note.at - 0.041 * i : t - row.at
    const drop = (served ? 0.065 : 0.127) * (1 - smooth(0.0, 0.369, a))
    const base = (served ? 0.014 : 0.043) + drop
    if (isFlower(name)) {
      const r = served ? 0.274 : 0.215
      const pot = prop('pot', U, base, V, angle, r)
      const f = min((served ? 0.129 : 0.107) / span, 0.21 / h)
      for (let j = -1; j <= 1; j++)
        prop(
          name,
          U + j * 0.008,
          base + pot - 0.014 + 0.018 * (1 - j * j),
          V + 0.019 * j,
          angle + 2.057 * j,
          (1 - 0.134 * j * j) * f,
        )
    } else if (isPot(name)) {
      const scale = min((served ? 0.109 : 0.085) / span, (served ? 0.229 : 0.184) / h)
      prop(name, U, base, V, angle, scale)
    } else if (isBake(name)) {
      const scale = (served ? 0.123 : 0.096) / span
      prop(name, U, base, V, angle, scale)
      if (!served) {
        prop(name, U, base + h * scale * 0.944, V, angle + 1.64, scale * 0.949)
      }
    } else {
      const q = name === 'lychee'
      const n = served ? (q ? 5 : name === 'ginger' ? 1 : 3) : q ? 7 : 3
      const scale = min((n === 1 ? 0.078 : q ? 0.041 : 0.06) / span, (n === 1 ? 0.145 : 0.082) / h)
      for (let j = 0; j < n; j++) {
        let a = angle + (j * PI * 2) / n
        const r = n === 1 ? 0 : q ? 0.039 : 0.032
        const u = served ? r * sin(a) : 0.014 * sin(a)
        const v = served ? r * cos(a) : (q ? 0.026 : 0.057) * (j - 0.5 * (n - 1))
        prop(name, U + u, base, V + v, a, scale)
      }
      if (!served || q) prop(name, U, base + 0.71 * h * scale, V - 0.006, angle + 0.881, scale)
    }
  }
}
export function picnicProps(p, t, place, lookup) {
  const bag = p.loadedBasket
  if (bag?.picnic) layOut(bag.picnic, bag, t, place, lookup)
  const lunch = p.cafeSeat?.lunch
  if (lunch) {
    const s = lunch.chair
    const [x, z] = s.cover
    const pivot = { x: bell.x + x, y: s.h + 0.751, z: bell.z + z, angle: s.axis }
    layOut({ at: lunch.at, list: lunch.note.list }, pivot, t, place, lookup, true)
  }
}
