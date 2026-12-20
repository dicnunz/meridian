// Seven café gardens, seven astronomical fountains. The centre is
// open to all four walks. Colours follow the model on the plinth.
import { quay, toss } from './book.js'
const { sin, cos, PI } = Math
export const ephemeris = [
  ['Brine', 'Sapphire', 0x2679c3, 0x17677b, 0.221],
  ['Alder Bank', 'Viridian', 0x4eb396, 0x236649, 0.479],
  ['Windward', 'Squall', 0xb8cce4, 0x284678, -0.363],
  ['Saffron', 'Fire', 0xe27c2a, 0xd64d27, 0.337],
  ['Goldfish', 'Amber', 0xfbc456, 0xd59425, -0.414],
  ['Citron', 'The Rose', 0xc95b49, 0x9d3733, 0.205],
  ['South Pearl', 'Ivory', 0xc7e5d5, 0x426359, -0.151],
]
export function plazas({ parcels, pose, offset, block, chair, lamp }) {
  const dice = toss(134791)
  const basins = [],
    dials = [],
    globes = [],
    satellites = [],
    lawns = [],
    tables = [],
    seats = [],
    beds = [],
    strings = []
  for (const q of parcels)
    if (q.usage === 'park') {
      const i = basins.length
      const [isle, name, body, colour, tilt] = ephemeris[i]
      if (q.o.name !== isle) throw Error(isle)
      const place = (x, z, a = 0, c = colour, y = 0) => pose(q.x + x, quay + y, q.z + z, a, c, i)
      const basin = place(0, 0, 0, colour)
      Object.assign(basin, { parcel: q, title: name })
      basins.push(basin)
      block(q.x, q.z, 4.617, 4.617, 7.46, true)
      const dial = place(0, 0, 0.2 * i, colour, 5.37)
      dial.roll = tilt
      dials.push(dial)
      globes.push(place(0, 0, 0, body, 5.37))
      for (let j = 0; j < 1 + (i % 3); j++) {
        const moon = place(0, 0, 0, body, 5.37)
        moon.which = j
        satellites.push(moon)
      }
      for (let x of [-1, 1]) {
        for (let z of [-1, 1]) {
          const w = q.w * 0.5 - 5.688,
            d = q.d * 0.5 - 6.92
          const lawn = place(x * (4.72 + w * 0.5), z * (5.86 + d * 0.5))
          lawn.sx = w / 20
          lawn.sz = d / 20
          lawns.push(lawn)
          const post = place(x * 5.65, z * 5.065)
          lamp(post.x, post.z, x > 0 ? 0 : PI)
          chair(q.x + x * 9.931, q.z + z * 4.904, z > 0 ? PI : 0)
          chair(q.x + x * 14.367, q.z + z * 4.904, z > 0 ? PI : 0)
          // A raised fuchsia box breaks up the straight run of benches.
          const flowers = place(
            x * 12.161,
            z * 4.912,
            0,
            [0xf78241, 0xe63854, 0xf5b22f, 0xfbd6c3, 0xa765bc][(i + (x + 1) + z + 2) % 5],
          )
          beds.push(flowers)
          block(flowers.x, flowers.z, 0.923, 0.413, 0.633)
          for (let step of [0, 1]) {
            const t = place(x * 2.329, z * (10.21 + 4.61 * step), dice() * 0.41 - 0.205)
            t.index = tables.length
            tables.push(t)
            block(t.x, t.z, 0.664, 0.664, 2.66, true)
            for (let side of [-1, 1]) {
              const u = side * 0.967,
                v = dice() * 0.154 - 0.077
              const loc = offset(t, u, v)
              const chair = pose(
                loc.x,
                quay,
                loc.z,
                t.a - side * PI * 0.5 + (dice() - 0.5) * 0.187,
                colour,
                i,
              )
              chair.order = dice()
              chair.side = side
              chair.table = t
              seats.push(chair)
              block(loc.x, loc.z, 0.371, 0.367, 1.068, true)
            }
          }
          const edge = place(4.104 * x, 18.516 * z)
          lamp(edge.x, edge.z, 0)
          const a = post.x - edge.x,
            b = post.z - edge.z
          strings.push(
            pose(
              (edge.x + post.x) * 0.5,
              quay + 3.833,
              (edge.z + post.z) * 0.5,
              Math.atan2(-b, a),
              colour,
              i,
            ),
          )
        }
      }
    }
  return { basins, dials, globes, satellites, lawns, tables, seats, beds, strings }
}
export function orbits(courts, t) {
  for (let g of courts.globes) {
    g.roll = ephemeris[g.code][4]
    const a = g.code * 3.14159 + t * (0.129 + 0.0354 * (g.code % 3))
    g.s = sin(a)
    g.c = cos(a)
  }
  for (let item of courts.satellites) {
    const i = item.code,
      b = courts.basins[i],
      j = item.which
    const tilt = ephemeris[i][4]
    const angle = t * (0.584 - 0.049 * j) + 2.48 * i + (2 * PI * j) / (1 + (i % 3))
    const radius = 1.761 + 0.351 * j
    const p = cos(angle) * radius
    const a = cos(tilt) * p,
      h = sin(tilt) * p,
      z = sin(angle) * radius
    item.x = b.x + a * courts.dials[i].c + z * courts.dials[i].s
    item.z = b.z + z * courts.dials[i].c - a * courts.dials[i].s
    item.y = b.y + 5.37 + h
    item.sx = item.sz = item.sy = [0.121, 0.169, 0.106][j]
  }
}
