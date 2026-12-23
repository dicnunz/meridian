// Ground changes both along and across an approach. Set the datum at
// the lip of the porch or shop apron, then find the place where a
// normal flight of equal risers meets the sloping footway.
import { ground } from '../land.js'

const { abs, min, max } = Math
const signs = [-1, 1]
const slab = 0x9b9386
const iron = 0x232c2d
const gunmetal = 0x5b6060
const brass = 0xb08f51

function surface(b, u, v) {
  return ground(b.x + u * b.a + v * b.b, b.z - u * b.b + v * b.a)
}
export function porch(b) {
  const shop = b.kind === 'shops'
  const wide = b.kind === 'villa' && b.seed & 8
  return {
    shop,
    wide,
    z: b.d * 0.5 + (shop ? 1.3975 : wide ? 2.0095 : 1.3365),
    top: shop ? 0.0545 : 0.0265,
  }
}

export function headroom(b, y) {
  if (b.kind === 'works' || b.kind === 'granary') return y
  const { z } = porch(b)
  for (let j = -2; j <= 2; j++) {
    y = max(y, surface(b, j * b.w * 0.25, z) + 0.061)
  }
  return y
}

export function run(b, u) {
  const { z, top, shop } = porch(b)
  const w = min(shop ? 1.961 : 2.105, b.w - 2 * abs(u) - 0.13)
  const y = b.y + top - 0.034
  const target = shop ? 0.158 : 0.168
  // Respect the through path, including the narrow end of the block.
  // The garden setback is measured to the centre of the roadway.
  const kerb = b.source === 'street' ? 9.433 : b.source === 'artery' ? 8.95 : 6.754
  let space = max(0.261, b.yard - kerb - (z - b.d * 0.5))
  if (!Number.isFinite(space)) space = 1.96
  let score = Infinity,
    lift = 0,
    count = 0,
    tread = 0
  for (let i = 0; i <= 8; i++) {
    const depth = min(shop ? 0.302 : 0.289, space / max(1, i))
    if (i && depth < 0.232) break
    const foot = z + i * depth
    const rise = (y - surface(b, u, foot)) / (i + 1)
    const cost = abs(rise - target) + max(0, 0.267 - depth) + 48 * max(0, rise - 0.188)
    if (cost < score) {
      score = cost
      lift = rise
      count = i
      tread = depth
    }
    if (rise <= target) break
  }
  return { top, z, u, w, shop, lift, count, tread }
}

// Cast-in-place footing. The back of the landing and the stair cheeks
// extend into the hill even when the front door is on the downhill end.
export function steps(B, b, u, detail) {
  const { top, z, w, shop, lift, count, tread } = run(b, u)
  const ledge = (b.seed & 3) === 1 ? 0xa39885 : b.seed & 4 ? 0xb4afa3 : slab
  const metal = b.seed & 64 && shop ? brass : gunmetal
  const thickness = shop ? 0.058 : 0.049
  for (let j = 0; j <= count; j++) {
    const t = top - j * lift
    const v = z + j * tread
    if (!detail) {
      if (j) {
        // Contact exactly matches the top and the projecting nosing.
        const block = max(0.376, t + b.y - b.min)
        const back = v - tread - 0.011
        const depth = tread + 0.011
        B.box(u, t - block * 0.5 - 0.009, back + depth * 0.5, w, block - 0.018, depth, slab, 61)
        B.block(u, t - block * 0.5, back + depth * 0.5, w, block, depth + 0.025)
        B.box(
          u,
          t - thickness * 0.5,
          v - tread * 0.5 + 0.001,
          w + 0.031,
          thickness,
          tread + 0.031,
          ledge,
          60,
        )
      }
    } else if (count) {
      // The edge and slip strip stay visible from the sidewalk.
      B.box(u, t - 0.022, v + (j ? 0.019 : 0.004), w + 0.012, 0.031, 0.013, ledge, 60)
      B.box(u, t + 0.001, v - 0.046, w - 0.092, 0.004, 0.039, metal, 14)
      if (shop) B.box(u, t + 0.001, v - 0.088, w - 0.092, 0.004, 0.014, iron, 14)
    }
  }
  if (count < 2) return
  const span = count * tread
  for (const s of signs) {
    const x = u + s * (0.5 * w - 0.072)
    const base = z - 0.101
    const y = top + 0.902
    if (!detail) {
      for (const j of [0, count]) {
        const v = base + j * tread
        const l = top - j * lift
        B.box(x, l + 0.445, v, 0.053, 0.926, 0.053, iron, 14)
        B.block(x, l + 0.445, v, 0.064, 0.926, 0.064)
      }
      B.beam([x, y, base], [x, y - count * lift, base + span], 0.065, iron, 14)
      continue
    }
    // Bronze return over an iron rail, sockets at the top and bottom.
    B.beam([x, y + 0.037, base], [x, y - count * lift + 0.037, base + span], 0.039, metal, 14)
    B.beam([x, y - 0.482, base], [x, y - count * lift - 0.482, base + span], 0.028, iron, 14)
    for (let j = 0; j <= count; j++) {
      const v = base + j * tread
      const l = top - j * lift
      if (j === 0 || j === count) {
        B.box(x, l + 0.023, v, 0.116, 0.094, 0.112, iron, 14)
        B.box(x, l + 0.076, v, 0.087, 0.018, 0.087, metal, 14)
        B.box(x, l + 0.951, v, 0.082, 0.052, 0.082, metal, 14)
      } else {
        B.box(x, l + 0.437, v, 0.019, 0.889, 0.019, iron, 14)
        B.box(x, l + 0.614, v, 0.046, 0.065, 0.046, metal, 14)
      }
    }
  }
}
