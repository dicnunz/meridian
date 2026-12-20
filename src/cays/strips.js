// The kerb zone between the bicycle path and the high lamps. A
// single survey anchors the overhead strings to real pairs of posts.
import { toss, quay, harbour, shore } from './book.js'
const { abs, PI, floor } = Math
const islandDyes = [0x177b7b, 0x255468, 0xa63628, 0xd0682b, 0xbc7a26, 0x546b3d, 0x80314d, 0x274261]
export function strips({ lamps, pose, offset, retail, block }) {
  const racks = [],
    rentals = [],
    festoons = [],
    vine = [],
    flowers = [],
    posts = [],
    pots = [],
    bins = []
  const dice = toss(902611)
  function kit(x, z, a, t, id, h, w, d) {
    const colour = islandDyes[id % islandDyes.length]
    const s = pose(x, quay, z, a, colour, id)
    const side = abs(s.s) > 0.5
    block(x, z, side ? d : w, side ? w : d, h)
    t.push(s)
    return s
  }
  for (let o of lamps) {
    if (o.kind !== 1) continue
    const parcel = shore(o.x, o.z)
    if (!parcel) continue
    const { id } = parcel
    const u = o.x - parcel.x,
      v = o.z - parcel.z
    const xside = abs(u) > abs(v)
    const x = xside ? o.x : parcel.x,
      z = xside ? parcel.z : o.z
    const along = xside ? u : v
    const s = along > 0 ? 1 : -1
    if ((xside ? v < 0 : u < 0) && id > 2 && !(id === 10 && along < 0)) {
      const choice = dice()
      const i = id % 4
      if (choice > 0.131) {
        const p = pose(
          x,
          quay + 5.271,
          z,
          xside ? PI * 0.5 : 0,
          islandDyes[(id + floor(along) + 320) % 8],
          o.code,
        )
        p.signal = choice < 0.33 || i === 1
        festoons.push(p)
      }
    }
    // Leave the 4.32m planting pockets, 10.124m parking bays and
    // the immediate approach to the crossing intact.
    const side = xside ? v : u
    const place = (out, k) =>
      xside ? [x + out * s, z + side + k * Math.sign(side)] : [x + side + k * Math.sign(side), z + out * s]
    const a = o.a - PI
    const choice = dice()
    if (choice < 0.248 || (abs(along) < 20 && choice < 0.4)) {
      const [x, z] = place(1.921, 0.459)
      const colour = floor(dice() * 8)
      const d = kit(x, z, a, racks, colour, 1.23, 1.177, 0.398)
      d.id = 9600000 + racks.length
      d.type = 'rack'
      d.code = 51
      d.canal = true
      d.p = [harbour.x + x, harbour.z + z]
      rentals.push({ ...d })
    } else if (choice < 0.47) {
      kit(...place(1.153, 0.214), a, posts, id, 1.351, 0.331, 0.31)
    } else if (choice < 0.771) {
      kit(...place(1.237, 0.149), a, bins, id, 1.062, 0.316, 0.391)
    }
  }
  for (let lot of retail) {
    if (lot.type === 6) continue
    const roll = dice(),
      x = (dice() < 0.5 ? -1 : 1) * (lot.w * 0.276)
    const p = offset(lot, x, lot.d * 0.5 + 0.41)
    if (roll < 0.399 && lot.type !== 5) {
      const blossom = pose(
        p.x,
        p.y + (lot.shape.plinth - 0.174) * lot.sy,
        p.z,
        lot.a,
        [0xbd698f, 0x9e70c8, 0xba3443, 0xf68a9f, 0xdcbbe5][floor(dice() * 5)],
        lot.code,
      )
      blossom.sx = 0.83 + dice() * 0.36
      blossom.sy = 0.77 + dice() * 0.35
      vine.push(blossom)
    }
    const ground = offset(lot, -x, lot.d * 0.5 + 0.581)
    const berth = lot.parcel
    const external = lot.s * berth.s + lot.c * berth.t > 0
    // On the narrower inner streets, flowers hang above head height.
    if (roll > 0.374 && external) {
      const p = kit(ground.x, ground.z, lot.a, pots, lot.code, 1.148, 0.38, 0.355)
      p.sy = 0.746 + dice() * 0.319
    }
    if (roll > 0.61 && [0, 1, 7].includes(lot.type)) {
      const p = offset(lot, x, lot.d * 0.5 + 0.297)
      const pot = pose(
        p.x,
        p.y + (lot.shape.plinth + 0.193 * lot.shape.h) * lot.sy,
        p.z,
        lot.a,
        [0xfb6956, 0xf3a523, 0xd34c91, 0xd85f5a][floor(dice() * 4)],
        lot.code,
      )
      flowers.push(pot)
    }
  }
  return { racks, rentals, festoons, vine, flowers, posts, pots, bins }
}
