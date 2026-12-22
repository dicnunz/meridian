// A property on the country road is addressed by its distance along
// the surveyed curve and by a setback perpendicular to the tangent.
// Twelve bytes describe the plan and the resulting street elevation.
// Neighbouring streets on the far side of the join are in the same
// local frame. Evaluate heights only for a parcel in sight of a person.
import { alongLane } from '../lanes/axis.js'
import { metre } from '../roads/chain.js'
import { wrapDelta } from '../roads/frame.js'
const { abs, max, min, hypot, imul, round } = Math
const sorts = ['villa', 'row', 'courts', 'shops', 'works']
export const stride = 12
export function addressRecord(buf, k, edge, distance, side, w, d, yard, kind, floors, style, quarter) {
  const s = round(distance * 16)
  if (s < 0 || s >= 65536 || edge >= 8192 || floors < 1 || floors > 8 || !sorts.includes(kind))
    throw Error('Address overflow')
  buf[k] = edge
  buf[k + 1] = (edge >> 8) | (sorts.indexOf(kind) << 5)
  buf[k + 2] = s
  buf[k + 3] = s >> 8
  buf[k + 4] = round(w * 10) - 50
  buf[k + 5] = round(d * 10) - 50
  buf[k + 6] = round(yard * 10) - 80
  buf[k + 7] = (side === 1 ? 128 : 0) | ((floors - 1) << 4) | (style & 15)
  buf[k + 8] = quarter
  buf[k + 9] = quarter >> 8
  buf[k + 10] = quarter >> 16
  buf[k + 11] = 0
  if (
    abs(w - buf[k + 4] * 0.1 - 5) > 0.051 ||
    abs(d - buf[k + 5] * 0.1 - 5) > 0.051 ||
    abs(yard - buf[k + 6] * 0.1 - 8) > 0.051
  )
    throw Error('Parcel overflow')
}
export function recover(net, data, k, id, p = {}) {
  const n = data[k + 1]
  const edge = data[k] + ((n & 31) << 8)
  const t = (data[k + 2] + (data[k + 3] << 8)) / 16
  const yard = 8 + 0.1 * data[k + 6]
  const w = 5 + 0.1 * data[k + 4],
    d = 5 + 0.1 * data[k + 5]
  const kind = sorts[n >> 5]
  const first = kind === 'works' ? 5.51 : kind === 'shops' ? 3.902 : 3.271
  const floors = 1 + ((data[k + 7] >> 4) & 7)
  const side = data[k + 7] & 128 ? 1 : -1
  const sector = data[k + 8] + (data[k + 9] << 8) + (data[k + 10] << 16)
  const seed =
    ((imul(edge + side * 4096, 1927547) ^ imul(round(t * 16), 711851) ^ imul(sector, 228341)) >>> 0) %
    23983087
  const roof =
    kind === 'works'
      ? 4
      : kind === 'row'
        ? 3
        : kind === 'courts'
          ? 0
          : kind === 'villa'
            ? 1 + (seed & 1)
            : seed % 3
  const locate = net.lane ? alongLane : metre
  const lot = locate(net.edges[edge], t, (yard + d * 0.5) * side, p)
  lot.x = wrapDelta(lot.x)
  lot.a = -side * lot.dx
  lot.b = side * lot.dz
  lot.edge = edge
  lot.id = id
  lot.source = net.lane ? 'lane' : 'artery'
  lot.t = t
  lot.side = side
  lot.sector = sector
  lot.seed = seed
  lot.kind = kind
  lot.floors = floors
  lot.first = first
  lot.h = first + 3.153 * (floors - 1)
  lot.roof = roof
  lot.yard = yard
  lot.w = w
  lot.d = d
  lot.r = hypot(w, d) * 0.5
  lot.style = data[k + 7] & 15
  lot.link = (data[k + 11] & 1) !== 0
  lot.avoid = data[k + 11] & 6
  return lot
}
export function pitchGround(b, ground) {
  const { x, z, w, d, a, b: f } = b
  let low = Infinity,
    high = -Infinity
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      const y = ground(x + 0.5 * (i * w * a + j * d * f), z + 0.5 * (j * d * a - i * w * f))
      if (j === 1) {
        if (i === 0) b.y = y + 0.283
        else if (i === 1) b.right = y
        else b.left = y
      }
      if (!i && !j) b.base = y
      low = min(low, y)
      high = max(high, y)
    }
  b.min = low - 0.553
  b.crest = high
  return b
}
export function property(b, back = 2.73, offset = 7.83, apron = 0.0) {
  const front = b.yard - offset
  const u = (front - back) * 0.5
  return { x: b.x + b.b * u, z: b.z + b.a * u, a: b.a, b: b.b, w: b.w + 2 * apron, d: b.d + front + back }
}
