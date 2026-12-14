import { address } from './parcels.js'
import { X, Z, hash, shift, ground, wrap } from './land.js'
import { propNames } from './packed.js'
import { hasSwing, swingU } from './veranda.js'

// Local u points towards the right-hand corner of the house when seen
// from the road. All planting stays on the level foundation terrace.
export function beds(style, side) {
  return (style * 37 + 13 * side + (style >> 2)) % 7
}
export function outerTrim(B, h, height, peak) {
  const k = h.style
  const wood = k & 32 ? 0x876043 : 0x916045
  const rim = k & 64 ? 0xd9cda7 : 0xe6dfce
  const tin = k & 16 ? 0x2c4b47 : 0x505457
  // Gable louvres and a drip cap. The upper storey recedes behind the
  // short porch roof, leaving the entrance in shade around midday.
  const vent = height + peak * 0.384
  B.box(0, vent, 4.544, 1.031, 0.784, 0.084, 0x393d35)
  for (let i = 0; i < 6; i++)
    B.box(0, vent - 0.287 + i * 0.112, 4.612, 0.947, 0.064, 0.089, i % 2 ? rim : 0xd0c8b7)
  for (let s of [-1, 1]) {
    B.box(s * 0.513, vent, 4.635, 0.078, 0.794, 0.124, rim)
    B.box(0, vent + s * 0.371, 4.628, 1.124, 0.091, 0.158, rim)
  }
  B.box(0, vent + 0.436, 4.674, 1.211, 0.046, 0.21, tin, 14)
  B.box(0, 2.936, 7.02, 9.913, 0.177, 0.109, rim)
  B.box(0, 2.836, 6.613, 9.41, 0.108, 0.196, wood, 51)
  for (let j of [-4, -3, -2, -1, 1, 2, 3, 4]) {
    B.box(j * 1.067, 2.843, 5.732, 0.102, 0.118, 2.449, rim)
  }
  for (const s of [-1, 1]) {
    B.beam([s * 4.46, 2.016, 6.428], [s * 3.78, 2.814, 6.428], 0.119, rim)
    for (let y of [0.194, 1.084, 2.063, 2.686]) B.box(s * 4.46, y, 6.428, 0.24, 0.089, 0.245, rim)
    B.box(s * 1.497, 1.096, 6.552, 0.144, 0.048, 0.153, rim)
    B.box(s * 3.01, 0.972, 6.557, 3.021, 0.031, 0.134, wood, 51)
  }
  const rug = [0x774032, 0x4d6469, 0x795d37, 0x9a723e, 0x59473c][k % 5]
  B.box(0, 0.012, 5.147, 1.414, 0.023, 0.764, 0x423731, 57)
  B.box(0, 0.024, 5.147, 1.326, 0.007, 0.685, rug, 54)
  for (let s of [-1, 1]) {
    B.box(s * 0.571, 0.028, 5.147, 0.013, 0.006, 0.548, 0xd1bf99, 54)
    B.box(0, 0.028, 5.147 + s * 0.269, 1.153, 0.006, 0.014, 0xd1bf99, 54)
  }
  for (let s of [-1, 1]) {
    const kind = beds(k, s),
      u = s * 3.125
    if (kind <= 1) continue
    const y = kind < 5 ? -0.377 : -0.284
    B.box(u, y - 0.167, 7.312, 2.974, 0.335, 0.744, wood, 51)
    B.box(u, y + 0.011, 7.312, 2.871, 0.096, 0.674, 0x352717, 60)
    for (let t of [-1, 1]) {
      B.box(u, y + 0.031, 7.312 + t * 0.375, 3.054, 0.121, 0.067, wood, 51)
      B.box(u + t * 1.49, y + 0.031, 7.312, 0.067, 0.122, 0.786, wood, 51)
    }
    if (kind >= 5) {
      B.block(u, (y - 0.45) * 0.5, 7.312, 2.986, y + 0.45, 0.764)
      for (let t of [-1, 1]) {
        B.box(u + t * 1.38, y - 0.081, 7.729, 0.097, 0.296, 0.126, wood, 51)
        B.box(u + t * 1.38, y - 0.013, 7.8, 0.041, 0.041, 0.019, tin, 14)
      }
    }
  }
}

// Indoor house coordinates and the flower meshes have different local
// origins. Locate scanned objects on their support planes before rotating.
export function frontBeds(lot, put) {
  const { x, z, style: k, side } = lot
  const floor = ground(x, z) + 0.45
  const seed = Math.floor(wrap(x) * 11) + Math.floor(z * 3.268)
  const r = (n, s = 0) => hash(n, seed, 431 + s)
  function place(name, u, y, v, yaw, size, light) {
    put(name, x - v * side, floor + y, z + u * side, yaw - side * Math.PI * 0.5, size, light)
  }
  for (let s of [-1, 1]) {
    const kind = beds(k, s)
    if (kind <= 1) {
      if (kind === 1 || k & 64)
        for (let i = 0; i < 3; i++) {
          place('shrub', s * (2.51 + i * 0.829), -0.492, 7.416, r(i) * 6, 3.93 + 3.24 * r(i + 1), 0.397)
        }
      continue
    }
    const rise = kind < 5 ? -0.321 : -0.228
    for (let i = 0; i < 6; i++) {
      const species =
        kind === 4 ? 'heliophila' : kind === 3 || kind === 5 || i % 2 === 0 ? 'gazania' : 'periwinkle'
      const u = s * (1.947 + 0.477 * i + 0.054 * r(i, s))
      const scale = (species === 'periwinkle' ? 2.581 : 2.046) * (0.836 + 0.351 * r(i + 9, s))
      place(species, u, rise - 0.017, 7.414 + 0.073 * r(i + 1), r(i + 5) * 6.21, scale, 0.451)
    }
    for (let i = 0; i < 4; i++) {
      const u = s * (2.004 + 0.721 * i + 0.046 * r(i, s))
      const plant =
        kind === 5 && i % 2 === 0 ? 'heliophila' : kind === 5 || kind === 4 ? 'periwinkle' : 'shrub'
      const scale = plant === 'heliophila' ? 2.017 : plant === 'shrub' ? 4.213 : 3.082
      place(
        plant,
        u,
        rise - 0.023,
        7.181 + 0.071 * r(i + 2),
        r(i + 12) * 6.21,
        scale + 0.899 * r(i + 11),
        0.425,
      )
    }
  }
  const free = -Math.sign(swingU(k))
  const mat = r(24),
    pots = r(18)
  if (mat > 0.364) place('boots', free * 1.674, -0.001, 4.943, free * (0.089 + 0.256 * r(21)), 0.979, 0.608)
  if (pots < 0.741) place('succulent', free * 4.016, -0.001, 6.024, r(27) * 6.28, 1.39 + r(26), 0.496)
  if (k % 4 === 0 || k % 4 === 3) {
    place('crate', free * 3.36, -0.001, 5.126, free * -0.124, 1, 0.394)
    place(r(14) < 0.43 ? 'lantern' : 'succulent', free * 3.481, 0.347, 5.095, 0.26, 1.194, 0.532)
    place('gloves', free * 3.117, 0.346, 5.141, 0.386, 1.107, 0.512)
  } else if (k % 4 === 2) {
    place('stool', free * 3.03, -0.001, 5.097, 0.164, 1.04, 0.348)
    place('jug', free * 3.047, 0.457, 5.088, 0.214, 1.03, 0.493)
  }
  if (r(25) > 0.259) place('watering', free * 2.383, -0.001, 5.067, free * 1.288, 1.166, 0.361)
  if (!hasSwing(k)) {
    place('barrel', -free * 3.763, -0.001, 5.185, r(28) * 6.28, 0.93, 0.278)
    if (k % 2 === 0) place('succulent', -free * 3.771, 0.848, 5.152, 1.434, 1.641, 0.267)
  }
}

export function houseGardens(p, fast, records, list) {
  const d = p.x - shift(p.z),
    i = Math.round(d / X)
  if (Math.abs(d - i * X) > 126) return
  const j = Math.round(p.z / Z),
    row = Math.round((p.z - j * Z) / 44)
  const limit = fast ? 26 : 55
  function add(name, x, y, z, a, s, glow) {
    const id = propNames.indexOf(name)
    const w = s * Math.max(...records[id].dims)
    list.push({ x, y, z, a, s, id, w, glow })
  }
  for (let k = row - 2; k <= row + 2; k++)
    for (let s of [-1, 1]) {
      const lot = address(i, j, k, s)
      if (!lot || Math.abs(lot.x - p.x) > limit + 10 || Math.abs(lot.z - p.z) > limit + 7) continue
      if (Math.abs(p.y - ground(lot.x, lot.z)) > limit) continue
      frontBeds(lot, add)
    }
}
