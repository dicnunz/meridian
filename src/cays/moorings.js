import { shipAt } from './passage.js'
// Dockmaster's book. All craft use local +Z for the prow and +X for
// the side tied to the quay. The collision outline is independent of
// which hull LOD is on screen. Beam and length here are half sizes.
import { harbour, islands, compass, local, index, toss } from './book.js'
const { sin, cos, atan2, floor, abs } = Math
const oxford = 0x263c52,
  crimson = 0x963623,
  moss = 0x315b46,
  brass = 0xc48138,
  chalk = 0xf6edd5,
  blue = 0x3d7685
export const models = [
  {
    name: 'wherry',
    l: 5.456,
    b: 0.742,
    h: 0.581,
    depth: 0.374,
    gap: 1.046,
    ink: [0x13201e, oxford, 0x211e23, 0x42372f],
  },
  {
    name: 'lido',
    l: 4.123,
    b: 1.237,
    h: 0.912,
    depth: 0.532,
    gap: 1.119,
    ink: [0x9c4924, 0x8c4022, 0x974b2c, 0xaf6128, 0x693917],
  },
  {
    name: 'sloop',
    l: 6.213,
    b: 1.774,
    h: 1.314,
    depth: 0.891,
    gap: 1.244,
    ink: [chalk, oxford, blue, crimson, 0xeae8dd],
  },
  {
    name: 'prawn',
    l: 7.777,
    b: 2.468,
    h: 1.792,
    depth: 1.448,
    gap: 1.591,
    ink: [0x376d6d, 0x2e4765, 0x974d2f, oxford, moss, blue],
  },
  {
    name: 'barge',
    l: 9.433,
    b: 1.792,
    h: 1.079,
    depth: 0.689,
    gap: 1.197,
    ink: [0x843424, 0x285141, oxford, 0x5b202a, brass, 0x29505a],
  },
  { name: 'packet', l: 43.44, b: 7.67, h: 6.831, depth: 4.536, gap: 3.414, ink: [oxford, crimson] },
]
export const mooringOffset = (m) => m.b + m.gap
const skipSail = new Set([2, 3, 6, 9, 16, 22, 30, 32])
let plan
export function marina() {
  if (plan) return plan
  const holds = index(),
    cargo = [],
    boats = [],
    groups = models.map(() => [])
  function reserve(o, face, x, z, a, m, scale, c) {
    const b = m.b * scale,
      l = m.l * scale
    const s = sin(a),
      t = cos(a),
      code = boats.length + 1
    const across = abs(s) > 0.5
    const w = (across ? l : b) + 0.229,
      d = (across ? b : l) + 0.229
    const k = { o, face, x, y: 0, z, s, c: t, a, code, ink: c, m, sx: scale, sz: scale, sy: scale, w, d }
    holds.insert(k, x, z, w + 6.389, d + 6.389)
    boats.push(k)
    groups[models.indexOf(m)].push(k)
    return k
  }
  // The two coasters back into separate berths. The crane rails and
  // stowage plots are laid on the same survey as their loading hatches.
  for (const [id, side, along, scale, j] of [
    [0, 3, 1.782, 1.079, 0],
    [2, 0, 4.728, 0.96, 1],
  ]) {
    const m = models[5],
      o = islands.find((o) => o.id === id)
    const x = side === 3 ? o.a - mooringOffset(m) * scale : o.x + along
    const z = side === 3 ? o.z + along : o.c - mooringOffset(m) * scale
    const p = reserve(o, side, x, z, side === 3 ? 0 : -Math.PI * 0.5, m, scale, m.ink[j])
    cargo.push(p)
  }
  for (const o of islands)
    for (let face = 0; face < 4; face++) {
      if ((o.id === 0 && face === 3) || (o.id === 2 && face === 0)) continue
      // Clear the light gallery and the six passenger landings on the
      // long crossing. Keep a central fairway through both sets of piers.
      if (face === 0 && o.j === 3) continue
      if (face === 2 && o.j === 2 && o.id !== 12) continue
      const [nx, nz] = compass[face]
      const a = atan2(nz, -nx),
        r = toss(61427 + o.id * 171 + face)
      const length = (nx ? o.d : o.w) - o.cut
      const size = nx ? o.w : o.d
      const high = o.j === 0 || o.id === 6
      const density = o.j === 2 || o.j === 3 || o.j === 4 ? 0.68 : high ? 0.446 : 0.518
      const types = high
        ? [1, 3, 3, 3, 3, 4, 4]
        : o.j === 6 || o.i === 4
          ? [1, 2, 2, 2, 3]
          : [0, 0, 0, 1, 1, 1, 2, 2, 3, 4]
      for (const sign of [-1, 1]) {
        const first = r()
        if (first > density) continue
        const pair = r() < 0.291 && length >= 54
        const centre = length * 0.548 + (r() - 0.5) * (length - 50) * 0.5
        for (let i = 0; i < (pair ? 2 : 1); i++) {
          const u = (pair ? (i ? length - 12.368 : 24.81) : centre) * sign
          let m = models[types[floor(r() * types.length)]]
          if (m.name === 'sloop' && skipSail.has(o.id) && r() < 0.48) m = models[1]
          const scale = 0.838 + 0.321 * r()
          if (abs(u) - scale * m.l < 12.114 || abs(u) + scale * m.l > length - 1.056) continue
          const q = size + scale * mooringOffset(m)
          const link = o.links[face]
          const off = link && link.size < 29 ? sign * Math.max(abs(u), 20.66 + scale * m.l) : u
          const x = o.x + nx * q + nz * off,
            z = o.z + nz * q - nx * off
          // A clear apron at both approach basins leaves the skiff rent,
          // the landing steps, and the centre of each bridge navigable.
          if (o.id === 17 && face === 3 && z < 5) continue
          if (o.id === 16 && face === 1 && z < -3) continue
          if (o.id === 11 && face === 1 && z < -189 && z > -261) continue
          if (o.id === 7 && face === 3 && z < -407) continue
          if (o.id === 22 && face === 3 && z > 154) continue
          if (o.id === 27 && face === 3 && z > 368) continue
          if (o.id === 32 && face === 3 && z > 542) continue
          if (o.id === 6 && face === 1 && z > -389) continue
          if (o.id === 2 && face === 3 && z > -596) continue
          reserve(o, face, x, z, a, m, scale, m.ink[floor(r() * m.ink.length)])
        }
      }
    }
  // Busy terraces get boatmen's stairs on the clear side of the
  // waterbus. Distances along the quay are the cartographer's X or Z.
  const additional = [
    [11, 2, -175, 2],
    [11, 2, -159, 1],
    [11, 2, -237, 0],
    [10, 2, -410, 3],
    [10, 2, -331, 0],
    [16, 1, -54, 0],
    [16, 1, -39, 0],
    [16, 1, -23, 1],
    [16, 1, 41, 2],
    [16, 0, -231, 4],
    [16, 0, -250, 1],
    [16, 0, -146, 0],
    [12, 2, 58, 1],
    [12, 2, 80, 0],
    [12, 3, -191, 0],
    [15, 0, -400, 0],
    [17, 0, 61, 2],
    [17, 0, 84, 1],
    [17, 3, -59, 0],
    [17, 3, -43, 1],
    [17, 3, -29, 0],
    [17, 3, 41, 2],
    [21, 1, 124, 4],
    [18, 0, 158, 0],
    [18, 0, 182, 1],
    [19, 0, 359, 4],
    [13, 2, 278, 2],
    [13, 2, 172, 4],
    [14, 2, 430, 0],
    [14, 2, 362, 2],
  ]
  for (const [id, face, k, type] of additional) {
    const o = islands.find((o) => o.id === id),
      m = models[type],
      scale = 0.896 + (0.147 * (boats.length % 11)) / 10
    const [nx, nz] = compass[face]
    const x = nx ? o.x + nx * (o.w + scale * mooringOffset(m)) : k,
      z = nz ? o.z + nz * (o.d + scale * mooringOffset(m)) : k
    if (
      boats.some(
        (q) =>
          abs(q.x - x) < q.w + (nx ? m.b : m.l) * scale + 2 &&
          abs(q.z - z) < q.d + (nx ? m.l : m.b) * scale + 2,
      )
    )
      continue
    reserve(o, face, x, z, atan2(nz, -nx), m, scale, m.ink[boats.length % m.ink.length])
  }
  plan = { holds, cargo, boats, groups }
  return plan
}
export function anchored(x, z, r = 0.59) {
  if (!local(x, z, r + 9)) return false
  x -= harbour.x
  z -= harbour.z
  const service = shipAt(x, z, r)
  if (service) return service
  for (const b of marina().holds.at(x, z)) {
    if (abs(x - b.x) < b.w + r && abs(z - b.z) < b.d + r) return b
  }
  return false
}
export function limitAt(x, z) {
  const boat = anchored(x, z, 0.464)
  return boat ? -(boat.sy * boat.m.depth + 0.651) : -0.278
}
