// Nothing is axis-aligned here. Dimensions are in metres, still local
// to the street door. A building on the inside of a bend will have a
// wedge-shaped garden, narrower on the kerb than at the front steps.
import { steps } from './stairs.js'
import { flagstone } from './flagstones.js'
import { enamelBoard } from '../downtown/composing.js'
import { ground, shift } from '../land.js'
import { roadEdges } from './form.js'
import { place, pigments, tan, tar, zinc, stone, doorway, bayWidth, rise } from './shell.js'
import { point } from './lots.js'
const { min, max, abs, ceil, floor, round, sin, cos, hypot, PI } = Math
const sides = [-1, 1]
const gold = 0xd2a356,
  ivory = 0xfff0c7,
  oak = 0x70462c,
  linen = 0xd6ccac,
  bottle = 0x214b45
const black = 0x1b2325,
  rust = 0x953e2b,
  flax = 0xc2b69d
const shades = [0x973420, 0x1d4d46, 0x7d2a35, 0x2d4556, 0x7b522e, 0xba7027, 0x367985, 0x663741]
const groundTrim = [0xbeb395, 0xaaa59a, 0xb89e84, 0x948f81]
function level(b, x, z) {
  const p = point(b, x, z)
  return ground(p.x, p.z) - b.y
}
function pavement(B, b, town, u, v, w, c, material = 61) {
  // Intersect each edge separately. Never run a concrete step over
  // the lines on the road or out into an adjoining junction.
  function kerb(x) {
    const inset = b.source === 'street' ? 4.63 : 2.843
    let t = max(0.42, b.yard - 4.35 - inset)
    for (let i = 0; i < 5; i++) {
      const p = point(b, x, v + t)
      const d = roadEdges(town, p.x - town.x - shift(p.z), p.z - town.z)
      if (abs(d - inset) < 0.021) break
      t += d - inset
      t = max(0.36, min(t, b.yard - 5.28))
    }
    return v + t
  }
  const lo = u - w * 0.5,
    hi = u + w * 0.5
  const left = kerb(lo),
    right = kerb(hi)
  const n = max(1, ceil((max(left, right) - v) / 1.693))
  function at(x, z, t) {
    const q = v + (z - v) * t
    return [x, level(b, x, q) + 0.034, q]
  }
  const home = material === 61
  const span = {
    tint: c,
    seed: b.seed,
    material: home ? 2 : material === 15 ? 0 : b.seed & 32 ? 3 : 1,
    width: home ? w : b.w,
    centre: home ? u : 0,
    base: v,
    shelter: home
      ? b.kind === 'villa' && b.seed & 8
        ? 1.88
        : 0.34
      : material === 58
        ? b.seed & 8
          ? 1.73
          : 1.812
        : 0.34,
  }
  let a = at(lo, left, 0),
    d = at(hi, right, 0)
  for (let i = 1; i <= n; i++) {
    const e = at(lo, left, i / n),
      f = at(hi, right, i / n)
    flagstone(B, span, e, f, d, a, left, right)
    const low = (p) => [p[0], p[1] - 0.326, p[2]]
    if (home || u < 0) B.quad(low(a), low(e), e, a, zinc, 14, 1.68, 0.326, 0.82)
    if (home || u > 0) B.quad(low(f), low(d), d, f, zinc, 14, 1.68, 0.326, 0.82)
    if (i === n) B.quad(low(e), low(f), f, e, zinc, 14, w, 0.326, 0.812)
    a = e
    d = f
  }
}
export function panel(B, x, y, z, w, h, c, m = 0) {
  const u = w * 0.5,
    v = h * 0.5
  B.quad([x - u, y - v, z], [x + u, y - v, z], [x + u, y + v, z], [x - u, y + v, z], c, m)
}
export function lace(B, x, y, z, ink, wide = false) {
  // Frosted four-sided carriage light.
  B.box(x, y + 0.19, z + 0.108, 0.073, 0.067, 0.281, tar, 14)
  B.box(x, y + 0.053, z + 0.233, 0.152, 0.249, 0.146, wide ? ivory : 0xfed085, 68)
  B.box(x, y + 0.194, z + 0.233, 0.203, 0.052, 0.198, ink, 14)
  B.box(x, y - 0.083, z + 0.233, 0.176, 0.057, 0.17, ink, 14)
  for (const s of sides) B.box(x + s * 0.077, y + 0.059, z + 0.307, 0.024, 0.248, 0.021, zinc, 14)
}
function shelter(B, b, c, z, entry) {
  const { seed, kind, w, roof } = b
  const wide = kind === 'villa' && seed & 8
  const d = wide ? 1.919 : 1.246
  const span = wide ? w * 0.818 : 2.011
  const x = wide ? entry * 0.129 : entry
  if (wide) {
    B.box(x, 2.602, z + d * 0.5, span + 0.351, 0.183, d + 0.212, c.chalk, 14)
    B.box(x, 2.747, z + d * 0.5, span + 0.49, 0.193, d + 0.269, c.roof, 2)
  }
  for (const s of sides) {
    const u = x + s * (span * 0.5 - 0.095)
    B.box(u, 1.183, z + d - 0.12, 0.141, 2.536, 0.146, c.chalk, 14)
    B.box(u, 0.335, z + d - 0.12, 0.276, 0.756, 0.269, c.brick ? c.wall : flax, c.brick ? 18 : 61)
    B.block(u, 1.133, z + d - 0.12, 0.19, 2.61, 0.191)
  }
  const width = wide ? span + 0.49 : 2.287
  const height = max(0.627, 0.0265 + b.y - b.min)
  B.box(x, 0.0265 - height * 0.5, z + d * 0.5, width, height, d + 0.181, stone, 61)
  B.block(x, 0.0265 - height * 0.5, z + d * 0.5, width, height, d + 0.181)
}
function commercial(B, b, c, z, entry) {
  const { w, kind, seed } = b
  const x = w * 0.5
  const works = kind === 'works'
  const ink = works ? shades[seed % 8] : c.ink
  const margin = works ? 0.48 : 0.337
  const tone = seed & 256 ? shades[(seed >> 6) & 7] : ink
  const dim = seed & 8
  const s = works ? 1.033 : 0.841
  const nameWidth = min(works ? w * 0.48 : w * 0.831, s * (3.74 + 0.214 * (seed % 8)))
  const y = works ? 4.712 : 3.456
  const dz = works ? 1.211 : 0.252
  B.box(0, y, z + dz - 0.069, nameWidth + 0.17, s + 0.063, 0.113, ink, 14)
  if (b.tenant) enamelBoard(B, b.tenant, 0, y, z + dz, nameWidth, s, 0, tone)
  else panel(B, 0, y, z + dz, nameWidth, s, tone, c.stripe)
  if (works) {
    for (const sign of sides) {
      B.box(sign * w * 0.241, 2.14, z + 0.129, 0.233, 4.449, 0.395, 0xb1b3a9, 14)
      B.box(sign * w * 0.253, 0.467, z + 0.932, 0.123, 0.972, 0.123, 0xd99425, 14)
      B.block(sign * w * 0.253, 0.42, z + 0.932, 0.185, 1.297, 0.163)
    }
    return
  }
  if (dim) {
    const w = x * 0.956
    const material = seed & 64 ? 38 : 55
    const a = [-w, 2.569, z + 1.672],
      d = [w, 2.569, z + 1.672]
    const l = [-w, 3.016, z + 0.105],
      r = [w, 3.016, z + 0.105]
    B.quad(a, d, r, l, tone, material, w * 2, 1.634)
    B.quad([-w, 2.367, z + 1.672], [w, 2.367, z + 1.672], d, a, tone, material, w * 2, 0.223, 0.952)
    B.quad([-w, 2.569, z + 0.103], a, l, l, tone, 55, 1.57, 0.442, 0.912)
    B.quad(d, [w, 2.569, z + 0.103], r, r, tone, 55, 1.57, 0.442, 0.749)
  }
  for (let side of sides) {
    B.box(side * (x - 0.132), 1.467, z + 0.077, 0.311, 3.066, 0.266, seed & 2 ? c.chalk : ink, 14)
  }
  for (let s of sides) {
    const a = entry + s * 0.816,
      b = s * (x - 0.08)
    const span = abs(b - a),
      u = (a + b) * 0.5
    B.box(u, 0.143, z - 0.248, span, 0.459, 0.969, c.ink, 51)
    B.box(u, 0.412, z - 0.25, span, 0.081, 1.123, seed & 1 ? tan : c.chalk, 51)
  }
  const height = max(0.489, 0.0545 + b.y - b.min)
  B.box(0, 0.0545 - height * 0.5, z + 0.664, w + 0.15, height, 1.467, stone, 61)
  B.block(0, 0.0545 - height * 0.5, z + 0.664, w + 0.15, height, 1.467)
}
function broad(B, b, c, entry, town) {
  const { kind, w, d, h, seed, floors, first } = b
  const x = w * 0.5,
    z = d * 0.5
  const store = kind === 'shops',
    works = kind === 'works'
  const home = !store && !works
  const walk = groundTrim[seed % 4]
  const broad = works || (store && b.source === 'street')
  if (broad || store) {
    for (const s of [-1, 0, 1]) pavement(B, b, town, (s * w) / 3, z - 0.058, w / 3, walk, works ? 15 : 58)
  } else pavement(B, b, town, entry, z + 0.21, 1.588 + 0.001 * (seed % 350), walk)
  if (home) shelter(B, b, c, z, entry)
  else commercial(B, b, c, z, entry)
  if (works) return
  const belt = c.sash === 391 || c.sash === 395 || kind === 'row'
  if (belt) {
    for (let row = 1; row < floors; row++) {
      const y = first + (row - 1) * 3.153
      B.box(0, y + 0.072, 0, w + 0.286, 0.169, d + 0.264, c.chalk, 14)
    }
  }
  if (kind === 'courts' || (kind === 'row' && floors >= 3)) {
    const span = (seed & 2 ? 0.383 : 0.649) * w
    const u = (seed & 4 ? 0.366 : -0.366) * (w - span)
    for (let row = 1; row < floors; row++) {
      const y = first + (row - 1) * 3.153
      if (seed & 8 && row % 2 === 0) continue
      B.box(u, y + 0.115, z + 0.523, span, 0.212, 1.376, stone, 61)
      B.box(u, y + 1.126, z + 1.152, span, 0.082, 0.096, c.ink, 14)
      for (let s of sides) {
        const v = u + s * (span * 0.5 - 0.049)
        B.box(v, y + 0.623, z + 1.154, 0.093, 1.044, 0.098, c.ink, 14)
        B.box(v, y + 0.69, z + 0.51, 0.112, 0.903, 1.199, c.chalk, 51)
      }
    }
  } else if ((kind === 'villa' && b.roof === 1) || kind === 'row') {
    const top = h + rise(b)
    const n = kind === 'villa' ? 1 : floor(w / 3.989)
    const width = min(w / (n + 0.56), 1.628)
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5 - n * 0.5) * w) / (n + 0.28)
      const r = kind === 'villa' ? z * 0.69 : z
      const depth = kind === 'villa' ? z * 0.62 : 1.193
      const y = h + 0.077
      B.box(u, y + 0.677, r - depth * 0.5, width, 1.551, depth, c.chalk, 4)
      panel(B, u, y + 0.754, r + 0.033, width * 0.814, 1.187, tar, 394)
      B.box(u, y + 1.586, r - depth * 0.5, width + 0.278, 0.209, depth + 0.256, c.roof, 2)
    }
  }
  if (!store && seed & 32) {
    const w = b.w * 0.329
    const aw = b.floors === 1 ? 2.731 : b.first + 2.71
    const isRight = entry < 0 ? 1 : -1
    const u = x * 0.574 * isRight
    B.quad(
      [u - w * 0.5, aw - 0.354, z + 0.68],
      [u + w * 0.5, aw - 0.354, z + 0.68],
      [u + w * 0.5, aw, z + 0.045],
      [u - w * 0.5, aw, z + 0.045],
      c.ink,
      seed & 1 ? 38 : 56,
      w,
      0.76,
      0.893,
    )
    B.box(u, aw - 0.452, z + 0.672, w, 0.188, 0.076, c.ink, 56)
  }
}

function entrance(B, b, c, x, z) {
  const { seed, kind } = b
  const shop = kind === 'shops'
  const width = shop ? 1.549 : 1.266
  const leaf = shop ? 0.729 : 1.051
  const wood = seed & 32 && !shop ? oak : c.ink
  const frame = kind === 'works' ? tar : c.chalk
  const face = z + 0.283
  for (let side of sides) {
    const u = x + side * (width * 0.5 - 0.051)
    B.box(u, 1.191, z + 0.193, 0.138, 2.377, 0.151, frame, 14)
    if (shop || side === -1) {
      const center = shop ? x + side * 0.358 : x
      B.box(center, 1.227, z + 0.236, leaf, 2.325, 0.068, wood, 51)
      const light = shop ? 1.767 : seed & 8 ? 0.52 : 0.874
      const y = (shop ? 2.257 : 2.103) - light * 0.5
      const gl = leaf - 0.177
      B.box(center, y, face, gl + 0.06, light + 0.061, 0.058, wood === oak ? tan : c.chalk, 14)
      panel(B, center, y, face + 0.042, gl, light, shop ? wood : 0x35464c, shop ? 570 : 12)
      if (shop) {
        B.box(center, 0.297, face + 0.035, leaf - 0.117, 0.279, 0.042, wood === oak ? tan : zinc, 14)
        if (seed & 2)
          for (let k of [1, 2]) B.box(center, 0.49 + k * 0.574, face + 0.069, gl, 0.032, 0.031, wood, 14)
        if (seed & 64) B.box(center, 1.361, face + 0.074, 0.031, 1.743, 0.034, wood, 14)
        if (side > 0 && seed % 3 !== 2) {
          B.box(center + 0.056, 1.77, face + 0.113, 0.337, 0.373, 0.046, c.ink, 14)
          panel(B, center + 0.056, 1.77, face + 0.144, 0.243, 0.338, linen, 600 + (seed % 112))
        }
      }
      if (!shop) {
        B.box(center, y, face + 0.052, 0.049, light, 0.037, wood, 14)
        B.box(center, y + 0.063, face + 0.056, gl, 0.039, 0.051, wood, 14)
        for (let dx of sides) {
          B.box(center + dx * leaf * 0.216, 0.497, face - 0.009, leaf * 0.366, 0.581, 0.064, wood, 52)
        }
        B.box(center, 0.857, face + 0.059, 0.315, 0.077, 0.057, gold, 14)
        B.box(center, 0.849, face + 0.091, 0.262, 0.021, 0.064, black, 14)
      }
      const handle = center - side * leaf * 0.388
      const metal = seed & 256 ? gold : zinc
      if (shop) {
        for (const dy of sides)
          B.box(handle, 1.088 + dy * 0.198, face + 0.069, 0.039, 0.039, 0.196, metal, 14)
        B.box(handle, 1.088, face + 0.153, 0.047, 0.43, 0.041, metal, 14)
      } else {
        B.box(handle, 1.031, face + 0.035, 0.086, 0.243, 0.044, metal, 14)
        B.box(handle, 1.073, face + 0.107, 0.086, 0.087, 0.159, metal, 14)
        B.box(handle - 0.073, 1.073, face + 0.187, 0.183, 0.041, 0.039, metal, 14)
      }
    }
  }
  B.box(x, 2.358, z + 0.188, width + 0.109, 0.131, 0.212, frame, 14)
  if (!shop) {
    lace(B, x - 0.803, 1.838, z, c.ink)
    B.box(x + 0.527, 1.646, z + 0.318, 0.303, 0.206, 0.064, c.ink, 14)
    panel(B, x + 0.527, 1.646, z + 0.361, 0.283, 0.189, c.ink, 528 + (b.id % 32))
  } else {
    B.box(x, 2.229, z + 0.343, 0.619, 0.159, 0.071, wood, 14)
    if (b.tenant) enamelBoard(B, b.tenant, x, 2.229, z + 0.39, 0.602, 0.143, 0, c.ink, true)
    else panel(B, x, 2.229, z + 0.39, 0.602, 0.143, c.ink, c.stripe)
    for (const side of sides) lace(B, x + side * 0.93, 2.166, z, wood, true)
  }
  if (kind !== 'works') B.box(x, 0.063, z + 0.664, 1.182, 0.029, 0.558, seed & 8 ? tar : 0x9e7753, 54)
}
function dressWindows(B, b, c, entry) {
  const { w, d, h, kind, seed, first, floors } = b
  const store = kind === 'shops',
    works = kind === 'works'
  const n = max(2, round(w / bayWidth(c.sash)))
  const pitch = w / n,
    z = d * 0.5
  const width = pitch * (c.sash === 390 ? 0.612 : c.sash === 391 ? 0.784 : c.sash === 394 ? 0.527 : 0.721)
  const low = c.sash === 390 ? 0.202 : c.sash === 391 ? 0.168 : c.sash === 394 ? 0.189 : 0.141
  let y = 0
  if (!works)
    for (let row = 0; row < floors; row++) {
      const pitchY = row === 0 ? first : 3.153
      if (row || !store) {
        const high = y + pitchY * (1 - low)
        for (let i = 0; i < n; i++) {
          const x = (i + 0.5) * pitch - w * 0.5
          if (!row && abs(entry - x) < pitch * 0.67) continue
          B.box(x, y + pitchY * low - 0.064, z + 0.096, width + 0.176, 0.126, 0.316, c.chalk, 61)
          B.box(x, high + 0.091, z + 0.059, width + 0.137, 0.181, 0.217, c.chalk, 61)
          if (row === 0 && (seed + i) % 3 === 0 && kind !== 'courts') {
            const pot = seed & 4 ? 0x994c2f : c.ink
            B.box(x, y + pitchY * low + 0.131, z + 0.231, width - 0.078, 0.321, 0.369, pot, 14)
            B.box(x, y + pitchY * low + 0.319, z + 0.219, width + 0.013, 0.07, 0.429, pot, 14)
            garden(B, seed + i, x, y + pitchY * low + 0.346, z + 0.231, width - 0.12, 0)
          }
        }
      }
      y += pitchY
    }
  if (store) {
    const n = round(w / 2.123)
    for (let i = 0; i <= n; i++) {
      const x = (i / n - 0.5) * w
      if (abs(x - entry) < 0.93) continue
      B.box(x, 1.639, z + 0.071, 0.121, 2.524, 0.147, c.ink, 14)
    }
    const side = entry > 0 ? -1 : 1
    // A projecting sign belongs to the same shop as the fascia.
    if (seed % 3 !== 1) {
      const x = side * (w * 0.5 - 0.268)
      B.box(x, 3.158, z + 0.943, 0.082, 0.085, 1.914, tar, 14)
      B.beam([x, 3.732, z + 0.161], [x, 3.18, z + 1.044], 0.049, zinc, 14)
      for (let t of [1.411, 1.719]) B.box(x, 2.841, z + t, 0.044, 0.61, 0.048, tar, 14)
      B.box(x, 2.366, z + 1.694, 0.183, 0.519, 1.822, c.ink, 14)
      for (const s of sides) {
        let u = x + s * 0.109
        if (b.tenant) {
          enamelBoard(B, b.tenant, u, 2.3685, z + 1.697, 1.738, 0.427, s * Math.PI * 0.5, c.ink, true)
          continue
        }
        let left = 1.697 + s * 0.869,
          right = 1.697 - s * 0.869
        B.quad(
          [u, 2.155, z + left],
          [u, 2.155, z + right],
          [u, 2.582, z + right],
          [u, 2.582, z + left],
          c.ink,
          c.stripe,
        )
      }
    }
    if (!(seed & 8)) {
      for (let u = -w * 0.445; u < w * 0.465; u += w * 0.222) {
        B.beam([u, 3.591, z + 0.131], [u, 2.956, z + 1.694], 0.041, zinc, 14)
        B.box(u, 2.814, z + 0.79, 0.415, 0.094, 0.208, ivory, 68)
      }
    }
  }
  if (works) {
    for (let k = -2; k <= 2; k++)
      B.box(w * k * 0.086, 2.752, z + 0.143, w * 0.08, 0.436, 0.096, 0x284456, 12)
    B.box(0, 4.398, z + 0.161, w * 0.455, 0.213, 0.215, tar, 14)
    B.box(0, 0.264, z + 0.112, w * 0.439, 0.417, 0.117, zinc, 14)
    for (let s of sides) {
      B.box(s * w * 0.254, 3.49, z + 0.312, 0.192, 0.223, 0.248, 0xf4702c, 68)
      B.box(s * w * 0.253, 0.798, z + 0.932, 0.13, 0.137, 0.131, black, 14)
      B.box(s * w * 0.253, 0.324, z + 0.932, 0.13, 0.127, 0.131, black, 14)
    }
  }
}
const flowers = [0xd68a32, 0xe4c331, 0xba4746, 0xd1b9d6, 0xeacdb8, 0xed6180, 0xf29d39, 0xe5d6ae]
const foliage = [0x334b1f, 0x486c29, 0x64812e, 0x3c571d, 0x728037, 0x295633]
export function garden(B, seed, u, y, v, w = 1, k = 1) {
  const n = round(w * 11.4) + k * 8
  for (let j = 0; j < n; j++) {
    const t = j * 2.399963 + seed
    const h = 0.138 + 0.076 * (1 + sin(2.98 * t)) + k * 0.104
    const x = u + w * ((j + 0.5) / n - 0.5)
    const z = v + cos(t) * (0.093 + k * 0.064)
    const a = cos(t) * 0.123,
      b = sin(t) * 0.114
    const tone = foliage[(j + seed) % 6]
    B.quad(
      [x - b, y, z + a],
      [x + b, y, z - a],
      [x + a + b * 0.56, y + h * 0.76, z + b - a * 0.56],
      [x + a, y + h * 1.069, z + b],
      tone,
      78,
    )
    B.quad(
      [x - a, y, z - b],
      [x + a, y, z + b],
      [x - b * 0.57, y + h, z + a],
      [x - b, y + h * 0.769, z + a * 0.579],
      tone,
      78,
    )
    if ((seed + j) % 3 !== 1) {
      const r = k ? 0.072 : 0.058
      const col = flowers[(seed + floor(j * 0.071)) % 8]
      B.quad(
        [x - r, y + h - r, z],
        [x + r, y + h - r, z],
        [x + r, y + h + r, z + 0.049],
        [x - r, y + h + 0.053, z + 0.063],
        col,
        56,
      )
      B.quad(
        [x, y + h - r, z - r],
        [x, y + h - r, z + r],
        [x + 0.032, y + h + r, z + r],
        [x + 0.047, y + h + r, z - r],
        col,
        56,
      )
    }
  }
}
export function urn(B, x, y, z, seed) {
  const colour = [0x994833, 0xc28d67, 0x28585a, 0xb5a68a, 0x313837, 0x516447][seed % 6]
  B.tube(x, y - 0.087, z, 0.205, 0.572, colour, 14, 9, 0.33)
  B.tube(x, y + 0.453, z, 0.356, 0.09, colour, 14, 9)
  B.tube(x, y + 0.534, z, 0.304, 0.023, 0x362922, 8, 9)
  B.column(x, y + 0.217, z, 0.277, 0.673)
  garden(B, seed, x, y + 0.556, z, 0.489, 1)
}
function balcony(B, b, c, entry) {
  const { kind, w, d, h, floors, first, seed } = b
  if (kind !== 'courts' && (kind !== 'row' || floors < 3)) return
  const span = (seed & 2 ? 0.383 : 0.649) * w
  const u = (seed & 4 ? 0.366 : -0.366) * (w - span)
  const z = d * 0.5
  const n = ceil(span / 0.219)
  for (let row = 1; row < floors; row++) {
    if (seed & 8 && row % 2 === 0) continue
    const y = first + (row - 1) * 3.153
    const panelled = seed & 2 && row % 2
    if (panelled) {
      B.box(u, y + 0.613, z + 1.152, span - 0.123, 0.824, 0.039, 0x274343, 12)
    } else
      for (let i = 1; i < n; i++)
        B.box(u + span * (i / n - 0.5), y + 0.656, z + 1.146, 0.037, 0.933, 0.04, c.ink, 14)
    if ((row + seed) % 5 < 2) {
      const x = u - 0.5 * span + 0.681
      urn(B, x, y + 0.26, z + 0.665, row + seed)
    }
  }
}
function roofDetail(B, b, c) {
  const { kind, w, d, h, roof, seed } = b
  const x = w * 0.5,
    z = d * 0.5
  if (roof === 0) {
    for (let s of sides) {
      B.box(0, h + 0.289, s * z, w + 0.52, 0.249, 0.204, c.chalk, 14)
      B.box(s * x, h + 0.289, 0, 0.204, 0.247, d - 0.031, c.chalk, 14)
    }
    if (seed % 7 > 1) {
      const fanX = x * 0.493 * (seed & 1 ? 1 : -1)
      B.box(fanX, h + 0.36, -0.136 * z, 0.449, 0.28, z * 0.94, zinc, 14)
      B.box(fanX - 0.676, h + 0.355, 0.25 * z, 1.79, 0.293, 0.454, zinc, 14)
    }
    if (seed % 5 === 4) {
      B.tube(-x * 0.53, h + 0.139, -z * 0.67, 0.113, 2.317, tar, 14, 8)
      for (let i = 0; i < 5; i++)
        B.box(-x * 0.53, h + 2.43 - i * 0.18, -z * 0.67, 1.978, 0.038, 0.042, zinc, 14)
      B.beam([-x * 0.53, h + 1.62, -z * 0.67], [-x * 0.53, h + 0.246, -z * 0.31], 0.039, zinc, 14)
    }
  } else if (roof !== 4 && (kind !== 'shops' || seed % 4 === 0)) {
    const height = rise(b)
    const u = x * (seed & 32 ? 0.4 : -0.5)
    const v = z * 0.242
    const y = h + height * 1.1235 + 0.257
    B.box(u, y + 0.079, v, 0.834, 0.164, 0.853, stone, 61)
    for (let side of sides) {
      B.tube(u + side * 0.195, y + 0.145, v, 0.133, 0.296, rust, 18, 7, 0.108)
      B.tube(u + side * 0.195, y + 0.428, v, 0.158, 0.102, tar, 14, 7)
    }
  }
  for (let s of sides) {
    const u = s * (x - 0.142)
    const v = z + 0.223
    const y = level(b, u, v)
    B.box(u, (h + y) * 0.5, v, 0.09, h - y, 0.119, seed & 128 ? tar : zinc, 14)
    B.box(u, h - 0.174, v - 0.083, 0.246, 0.155, 0.247, zinc, 14)
    B.beam([u, y + 0.368, v], [u, y + 0.123, v + 0.22], 0.122, zinc, 14)
    for (let i = y + 0.83; i < h - 0.72; i += 2.518) B.box(u, i, v, 0.143, 0.062, 0.173, zinc, 14)
  }
}
export function facade(B, b, town, detail) {
  const c = pigments(b)
  const entry = doorway(b, c)
  place(B, b)
  if (b.kind !== 'works') steps(B, b, entry, detail)
  if (!detail) {
    broad(B, b, c, entry, town)
    return
  }
  const z = b.d * 0.5
  entrance(B, b, c, entry, z)
  dressWindows(B, b, c, entry)
  roofDetail(B, b, c)
  balcony(B, b, c, entry)
  const u = (entry > 0 ? -1 : 1) * (b.w * 0.5 - 0.832)
  if (b.kind === 'shops') {
    urn(B, u, 0.059, z + 0.787, b.seed)
    if (b.seed & 4) urn(B, -u, 0.059, z + 0.814, b.seed + 1)
  } else if (b.kind !== 'works' && b.seed % 3 !== 1) {
    const wide = b.kind === 'villa' && b.seed & 8
    const x = wide ? u * 0.763 : entry - 0.719
    urn(B, x, 0.048, z + 0.541, b.seed)
    if (wide) {
      for (let s of sides) {
        const a = u * s + 0.129 * entry
        B.beam([a, 0.081, z + 1.612], [a, 0.737, z + 0.537], 0.091, c.ink, 14)
      }
    }
  }
}
