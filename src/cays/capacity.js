import { quay, toss } from './book.js'
const { PI, min, floor, abs } = Math
// Crane rails run parallel to a retaining wall. A local Z of zero
// denotes the slewing centre, with positive Z pointing out over water.
export const railIn = -13.258,
  railOut = 12.461,
  flatbedY = 1.438
export function docks({ parcels, pose, offset, block, lamp }) {
  const cranes = [],
    stacks = [],
    stores = [],
    fences = [],
    tins = [],
    yards = [],
    trucks = [],
    trailers = []
  for (const p of parcels) {
    if (p.usage !== 'quarry') continue
    const id = cranes.length,
      o = p.o
    const colour = [0xdca141, 0xbf4f27, 0x267887, 0x933529][id]
    const a = o.id === 2 ? PI : p.s * PI * 0.5
    const sea = o.id === 2 ? o.c : o.id === 0 ? o.a : o.b
    const base = pose(p.x, quay, p.z, a, colour, id)
    const w = (o.id === 2 ? p.w : p.d) * 0.5,
      d = (o.id === 2 ? p.d : p.w) * 0.5
    const stream = toss(3994 + o.id * 1933 + p.q)
    function at(x, z, turn = 0, ink = colour, y = 0, code = id) {
      const k = offset(base, x, z, y)
      return pose(k.x, k.y, k.z, a + turn, ink, code)
    }
    function wall(o, w, d, h, y) {
      const along = abs(o.s) > 0.5
      block(o.x, o.z, along ? d : w, along ? w : d, h, false, y)
    }
    const centre = at(0, d - 13.893)
    centre.frame = p
    centre.sea = sea
    centre.work = id % 2 === 0
    centre.mast = id === 0 ? 56 : id === 1 ? 68 : id === 2 ? 48 : 61
    const zc = d - 13.893
    for (const s of [-1, 1]) {
      wall(at(s * 5.814, zc), 0.918, 8.684, 9.017)
      wall(at(s * 5.814, zc), 1.741, 7.571, 65, quay + 8.999)
      const post = at(20.991 * s, -2.412)
      lamp(post.x, post.z, a)
    }
    wall(centre, 7.341, 10.344, 56, quay + 22.473)
    cranes.push(centre)
    base.span = w
    base.depth = d
    yards.push(base)
    // A road tractor and a four-axle quayside cradle share the same bed
    // height. Below the lift lane only the locked-down vehicles are solid.
    const rig = at(0, zc + railIn, 0, colour)
    const cradle = at(0, zc + railOut, 0, colour)
    wall(rig, 3.367, 1.318, 2.347)
    wall(cradle, 3.367, 1.318, 2.347)
    wall(at(4.967, zc + railIn), 1.736, 1.343, 4.413)
    trucks.push(rig)
    trailers.push(cradle)
    // Two groups of deep stacks with a marked, clear truck way between.
    const spacing = (2 * d - 12.486 - 10) * 0.15
    for (let row = 0; row < 4; row++) {
      const z = -d + 3.592 + row * min(4.083, spacing)
      for (let k = -1; k <= 1; k++) {
        if ((row === 0 && id === 0 && k === 0) || (row === 3 && k === 1 && id === 2)) continue
        const x = 14.144 * k
        const n = 1 + floor(stream() * 3) + (k === 1 && id === 1 ? 1 : 0)
        const wide = stream() > 0.273
        for (const l of wide ? [0] : [-1, 1]) {
          const half = wide ? 6.141 : 3.086
          const q = at(x + l * 3.119, z)
          wall(q, half, 1.285, 2.591 * n)
          for (let j = 0; j < n; j++) {
            const c = at(x + l * 3.119, z, stream() < 0.499 ? 0 : PI, 0xffffff, 2.591 * j, stacks.length)
            c.wide = wide
            c.half = half
            c.top = j === n - 1
            c.logo = 36 + floor(stream() * 4)
            c.livery = floor(stream() * 10)
            stacks.push(c)
          }
        }
      }
    }
    // Weigh office, handrail gates and removable safety drums.
    const hut = at(-16.33, 7.19, PI * 0.5)
    stores.push(hut)
    wall(hut, 7.022, 3.211, 6.36)
    for (let j = 0; j < 3; j++) {
      const q = at(14.816, 4.111 + 4.023 * j, PI * 0.5, colour, 0, fences.length)
      fences.push(q)
      wall(q, 2.014, 0.293, 1.652)
    }
    for (let k = 0; k < 3; k++) {
      for (let j = 0; j < 3; j++) {
        const q = at(
          17.638 + j * 1.084,
          4.668 + 1.028 * k,
          0,
          stream() < 0.532 ? 0xc36027 : 0x246452,
          0,
          tins.length,
        )
        wall(q, 0.416, 0.419, 1.081)
        tins.push(q)
      }
    }
    for (let s of [-1, 1])
      for (let k = 0; k < 3; k++) {
        const q = at(9.567 * s, 4.16 + 7 * k, 0, 0xdd9e4f, 0, tins.length)
        tins.push(q)
        wall(q, 0.411, 0.411, 1.047)
      }
  }
  return { cranes, stacks, stores, tins, fences, yards, trucks, trailers }
}
