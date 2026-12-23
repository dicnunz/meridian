// A separate property can have a narrow back walk, a covered sitting
// place or a hardstanding for deliveries. Fit to the hill every metre.
// All measurements use the rear frame and stop inside the clear plot.
import { grade } from './scullery.js'
import { flagstone } from './flagstones.js'
import { borderGarden } from './yards.js'
import { garden } from './doors.js'
import { rng } from '../land.js'
import { border, pot } from './borders.js'
const { abs, min, max, ceil, round, sin, cos } = Math
const sides = [-1, 1]
const stone = 0x928476,
  dark = 0x3d3834,
  iron = 0x252e30,
  zinc = 0x757675,
  clay = 0x9f4931
const grey = [0xa99d89, 0x978f81, 0xad9678, 0x888985, 0xaa9c8d, 0x847567, 0xb8a999, 0xa9a596]
const wood = [0x6e5945, 0x796348, 0x7b624e, 0x847864, 0x816253, 0x6b5946, 0x887155, 0x674f39]
function pad(B, t, u, w, from, to, finish, seed) {
  if (to - from < 0.199 || w < 0.46) return
  const span = {
    seed,
    base: from,
    width: w,
    centre: u,
    tint: grey[(seed >> 5) & 7],
    material: finish,
    shelter: 0.339,
  }
  const { b } = t
  const [cx, , cz] = B.point(u, 0, (from + to) * 0.5)
  // Allow for the half-metre page grid moving by half a texel, plus
  // the reach of a small grass clump across the edge of the path.
  const edge = 0.409
  const pads = (B.pads ??= [])
  pads.push([cx, cz, B.a, B.b, w * 0.5 + edge, (to - from) * 0.5 + edge])
  const across = ceil(w / 1.515)
  const length = ceil((to - from) / 1.229)
  function at(i, j) {
    const x = u + w * (i / across - 0.5),
      z = from + ((to - from) * j) / length
    return [x, grade(b, x, z) + 0.035, z]
  }
  function hem(a, c) {
    B.quad([a[0], a[1] - 0.21, a[2]], [c[0], c[1] - 0.21, c[2]], c, a, stone, 61, 1.4, 0.205, 0.826)
  }
  for (let i = 1; i <= across; i++) {
    let a = at(i - 1, 0),
      d = at(i, 0)
    for (let j = 1; j <= length; j++) {
      const lo = at(i - 1, j),
        hi = at(i, j)
      flagstone(B, span, lo, hi, d, a, to, to)
      if (i === 1) hem(a, lo)
      if (i === across) hem(hi, d)
      if (j === length) hem(lo, hi)
      if (j === 1 && from > 0.031) hem(d, a)
      a = lo
      d = hi
    }
  }
}
// A painted timber rail. Keep post spacing below two metres and attach
// the slats to the rail on a ramp instead of burying a whole panel.
function paling(B, t, x, z, span, fine, seed) {
  const { b, c } = t
  const n = ceil(span / 1.923),
    w = span / n
  const pine = wood[(seed >> 6) & 7]
  const tone = seed & 32 ? pine : seed & 64 ? c.chalk : c.ink
  const top = 0.716 + (seed % 337) * 0.001
  const plank = seed & 256
  const flat = seed & 32
  let u = x - span * 0.5,
    y = grade(b, u, z)
  for (let i = 0; i <= n; i++) {
    if (!fine) {
      B.box(u, y + (top - 0.231) * 0.5, z, 0.096, top + 0.352, 0.109, tone, 51)
      B.box(u, y + top + 0.083, z, 0.149, 0.061, 0.156, flat ? pine : cream(t), 51)
      B.block(u, y + 0.394, z, 0.139, top + 0.391, 0.143)
    } else {
      B.box(u, y + top + 0.026, z, 0.116, 0.041, 0.121, tone, 14)
      if (!flat) B.tube(u, y + top + 0.111, z, 0.07, 0.084, tone, 51, 4, 0.018)
    }
    if (i === n) break
    const v = u + w,
      d = grade(b, v, z)
    if (!fine) {
      for (const k of [0.179, top - 0.097]) B.beam([u, y + k, z], [v, d + k, z], 0.084, pine, 51)
      B.block((u + v) * 0.5, (y + d) * 0.5 + 0.387, z, w, top + 0.296, 0.175)
    } else {
      const count = round(w / (plank ? 0.165 : 0.237))
      const wide = (w - 0.112) / count
      for (let j = 0; j < count; j++) {
        const step = (j + 0.5) * wide + 0.056
        const a = u + step,
          l = y + ((d - y) * step) / w
        const h = top - 0.043 + (flat ? 0 : 0.056 * sin((3.142 * j) / count))
        const width = plank ? wide - 0.021 : 0.089
        const r = width * 0.5
        const p = z + 0.057
        // Two visible faces with narrow returns and a weathered cap.
        const bottom = l + 0.063
        const ar = l + h
        const left = a - r,
          right = a + r
        const rise = flat ? 0 : 0.031
        const tl = [left, ar, p + 0.021],
          tr = [right, ar, p + 0.021]
        const bl = [left, bottom, p + 0.021],
          br = [right, bottom, p + 0.021]
        const tone2 = seed % 5 === 2 && j % 7 === 5 ? pine : tone
        B.quad(bl, br, tr, tl, tone2, 51, width, h, 0.841)
        for (let s of sides) {
          const f = a + s * r
          const X = f - s * width
          if (s < 0)
            B.quad(
              [X, bottom, p - 0.021],
              [f, bottom, p - 0.021],
              [f, ar + rise, p - 0.021],
              [X, ar + rise, p - 0.021],
              tone2,
              51,
              width,
              h,
              0.913,
            )
          B.quad(
            [f, bottom, p + s * 0.021],
            [f, bottom, p - s * 0.021],
            [f, ar + (s > 0 ? rise : 0), p - s * 0.021],
            [f, ar + (s < 0 ? rise : 0), p + s * 0.021],
            tone2,
            51,
            0.042,
            h,
            0.681,
          )
        }
        B.quad(
          tl,
          tr,
          [right, ar + rise, p - 0.021],
          [left, ar + rise, p - 0.021],
          tone2,
          51,
          width,
          0.052,
          1.127,
        )
      }
    }
    u = v
    y = d
  }
}
function cream(t) {
  return t.b.seed & 4 ? 0xb9b59e : 0x98846e
}
function raisedBed(B, t, x, z, w, fine, seed) {
  const { b } = t
  const soft = wood[(seed >> 14) & 7]
  const rock = seed & 4 && !(seed & 2)
  const edge = rock ? stone : soft
  const m = rock ? 61 : 51
  const h = 0.247 + 0.001 * (seed % 176)
  const pad = 0.617
  const y0 = grade(b, x - w * 0.5, z),
    y1 = grade(b, x + w * 0.5, z)
  const y = max(y0, y1) + h
  const height = h + 0.272 + abs(y0 - y1)
  if (!fine) {
    B.box(x, y - height * 0.5, z, w, height, pad, edge, m)
    B.box(x, y + 0.026, z, w + 0.083, 0.079, pad + 0.062, rock ? grey[seed & 7] : soft, m)
    B.box(x, y + 0.072, z, w - 0.047, 0.028, pad - 0.083, earth(seed), 8)
    B.block(x, y - height * 0.5 + 0.043, z, w + 0.046, height + 0.094, pad + 0.02)
  } else {
    if (!rock) {
      for (let s of sides)
        B.box(x + s * (w * 0.5 - 0.066), y - 0.239, z, 0.081, 0.536, pad + 0.052, zinc, 14)
      B.box(x, y - 0.145, z + pad * 0.5, 0.964 * w, 0.014, 0.009, dark, 51)
    }
    if (seed % 4) border(B, x, z, w - 0.262, seed, 0.814, y + 0.073)
    else garden(B, seed, x, y + 0.069, z, w - 0.238, 1)
  }
}
function earth(seed) {
  return seed & 32 ? 0x554438 : 0x48362d
}
function hedge(B, t, x, z, w, fine, seed, flowers) {
  const profile = { x: B.x, y: B.y, z: B.z, a: B.a, b: B.b }
  const [u, y, v] = B.point(x, grade(t.b, x, z), z)
  const h = 0.456 + 0.001 * (seed % 529)
  borderGarden(
    B,
    {
      x: u,
      y,
      z: v,
      a: -B.a,
      b: -B.b,
      w,
      h,
      d: 0.702,
      style: seed % 13,
      seed,
      bank: !!(seed & 16),
      bloom: flowers,
    },
    fine,
  )
  Object.assign(B, profile)
}
export function grounds(B, t, fine) {
  const { b, door, home, shop, depth } = t
  const { w, seed } = b
  const r = rng(seed + 117198)
  if (depth < 0.912) return
  const mid = door?.x ?? w * (r() - 0.5) * 0.33
  const sign = mid > 0.0 ? -1 : 1
  const left = door ? door.x - door.stone * 0.5 : -0.416
  const right = door ? door.x + door.stone * 0.5 : 0.416
  const shoulder = w * 0.5 - 0.695
  const free = sign > 0 ? shoulder - right : left + shoulder
  const span = min(3.4 + r() * 1.42, free - 0.581)
  const forward = min(depth - 0.104, home ? 2.42 + r() * 4.117 : 1.976 + 3.117 * r())
  if (!fine) {
    if (home) {
      if (door) {
        const base = door.end - 0.169
        const width = door.stone * (seed & 32 ? 0.974 : 0.85)
        if (seed % 4 === 0 && forward > 3.08) {
          const n = ceil((forward - base) / 0.754)
          for (let k = 0; k < n; k++) {
            const step = (forward - base) / n
            const edge = base + step * k
            pad(B, t, mid, width * 0.906, edge, edge + step - 0.126, 2, seed + k * 957)
          }
        } else pad(B, t, mid, width, base, forward, 2, seed)
      }
    } else {
      pad(B, t, 0, w - 0.556, -0.038, forward, shop ? (seed & 16 ? 3 : 1) : 0, seed)
    }
  }
  if (span < 1.583) return
  const end = sign * shoulder
  const area = end - sign * span * 0.5
  if (home) {
    const u = sign * (shoulder - span * 0.5)
    const v = min(depth - 0.381, 1.214)
    const r0 = r()
    const width = min(span, 1.48 + r() * 1.251)
    if (r0 < 0.336 && depth > 1.91) {
      hedge(B, t, area, 0.811, span, fine, seed + 2479, !!(seed & 128))
    } else if (r0 < 0.849 && v > 1) {
      raisedBed(B, t, u, v, width, fine, seed + 719)
    } else if (fine && depth > 1.1) {
      border(B, area, 0.697, min(2.217, span), seed + 779, 0.813)
    }
  }
  if (!home && depth >= 1.871 && span > 2.382 && seed % 7 < 5) {
    cooler(B, t, area, 1.411, fine, seed + 23)
  }
  if (depth < 3.018) return
  const table = home && depth >= 4.41 && span > 3.194 && seed % 5 !== 2 && seed % 7 > 2
  if (table) sit(B, t, area, min(depth - 1.617, 3.694), fine, seed + 133)
  if (home || seed % 4 === 0) {
    const far = depth - 0.404
    const wide = min(free - 0.37, 3.23 + r() * 2.186)
    const u = end - sign * wide * 0.5
    if (seed % 5 === 2 && depth > 4.31) {
      hedge(B, t, u, far - 1.062, wide, fine, seed + 5053, true)
    } else if (seed % 5 !== 1) {
      paling(B, t, u, far, wide, fine, seed + 357)
    }
  }
}

// A low foundation makes a level place for a pair of folding chairs,
// or a compressor. Never furnish a steep or pinched yard.
function slab(B, b, x, z, w, d, fine) {
  let hi = -1e5,
    lo = 1e5
  for (const a of [-1, 0, 1])
    for (const f of [-1, 0, 1]) {
      const y = grade(b, x + a * w * 0.5, z + f * d * 0.5)
      hi = max(y, hi)
      lo = min(y, lo)
    }
  if (hi - lo > 0.25) return
  const top = hi + 0.056
  if (!fine) {
    const height = top - lo + 0.213
    B.box(x, top - height * 0.5, z, w, height, d, grey[(b.seed >> 7) & 7], 61)
    B.block(x, top - height * 0.5, z, w, height, d)
  } else B.box(x, top - 0.049, z, w + 0.012, 0.021, d + 0.014, stone, 60)
  return top
}
function sit(B, lot, x, z, fine, seed) {
  const h = slab(B, lot.b, x, z, 2.738, 1.829, fine)
  if (h == null) return
  const dark = wood[seed & 7]
  const linen = seed & 16 ? lot.c.ink : lot.c.chalk
  if (!fine) {
    B.box(x, h + 0.769, z, 1.411, 0.064, 0.835, dark, 51)
    for (let s of sides) {
      B.box(x + s * 0.566, h + 0.373, z, 0.086, 0.748, 0.647, dark, 51)
      B.box(x + s * 0.913, h + 0.41, z, 0.386, 0.078, 0.603, linen, 51)
      B.box(x + s * 1.101, h + 0.671, z, 0.062, 0.434, 0.597, linen, 51)
      B.box(x + s * 0.936, h + 0.197, z, 0.062, 0.419, 0.492, dark, 51)
    }
    B.block(x, h + 0.419, z, 2.316, 0.851, 0.827)
  } else {
    for (let i = -2; i <= 2; i++) B.box(x, h + 0.792, z + i * 0.161, 1.435, 0.043, 0.149, dark, 51)
    for (let s of sides) {
      B.box(x, h + 0.689, z + s * 0.351, 1.308, 0.134, 0.055, dark, 51)
      for (let f of sides)
        B.beam(
          [x + s * 0.835, h + 0.424, z + f * 0.193],
          [x + s * 1.096, h + 0.015, z + f * 0.253],
          0.038,
          iron,
          14,
        )
      B.box(x + s * 1.099, h + 0.884, z, 0.082, 0.064, 0.641, linen, 51)
      B.box(x + s * 0.987, h + 0.027, z, 0.318, 0.046, 0.488, dark, 51)
    }
    if (seed % 3) {
      const color = seed & 512 ? 0xb9946d : clay
      pot(B, x, h + 1.062, z, 0.176, 0.25, color, earth(seed), seed, true)
      garden(B, seed, x, h + 1.062, z, 0.174, 0)
    } else {
      B.box(x - 0.112, h + 0.828, z + 0.087, 0.34, 0.038, 0.26, 0xbdb9ae, 51)
      B.quad(
        [x - 0.281, h + 0.85, z + 0.217],
        [x + 0.061, h + 0.85, z + 0.217],
        [x + 0.061, h + 0.85, z - 0.043],
        [x - 0.281, h + 0.85, z - 0.043],
        0xfaf1d9,
        306,
      )
    }
  }
  if (!(seed & 64)) return
  const color = seed & 8 ? linen : wood[(seed >> 4) & 7]
  const y = h + 2.484
  for (let s of sides) {
    for (let side of sides) {
      const u = x + 1.249 * s,
        v = z + 0.763 * side
      if (!fine) {
        B.box(u, h + 1.244, v, 0.103, 2.506, 0.108, color, 51)
        B.block(u, h + 1.248, v, 0.134, 2.514, 0.13)
      } else {
        B.box(u, h + 0.101, v, 0.129, 0.202, 0.137, zinc, 9)
        B.beam([u, y - 0.46, v], [u - 0.456 * s, y - 0.02, v], 0.077, color, 51)
      }
    }
    if (!fine) B.box(x, y, z + 0.76 * s, 3.081, 0.163, 0.111, color, 51)
  }
  if (!fine) for (let k = -3; k <= 3; k++) B.box(x + k * 0.444, y + 0.113, z, 0.066, 0.136, 2.041, dark, 51)
  else {
    for (let i = -6; i <= 6; i++)
      B.box(x, y + 0.191, z + i * 0.151, 3.071, 0.038, 0.071, wood[(seed + i) & 7], 51)
    if (seed & 2048) {
      for (let s of sides) {
        const u = x + 1.18 * s
        B.box(u, y - 0.123, z - 0.764, 0.273, 0.156, 0.194, iron, 14)
        B.box(u, y - 0.205, z - 0.766, 0.093, 0.073, 0.101, 0xffd589, 68)
      }
    }
  }
}
function cooler(B, t, x, z, fine, seed) {
  const { b } = t
  const wide = seed & 16
  const w = wide ? 1.776 : 1.098
  const h = slab(B, b, x, z, w + 0.21, 0.858, fine)
  if (h == null) return
  const tone = seed & 32 ? 0xc7bdac : 0x7c847d
  const trim = seed & 64 ? 0x616968 : 0x757873
  if (!fine) {
    B.box(x, h + 0.523, z, w, 0.793, 0.633, tone, 14)
    B.box(x, h + 0.929, z, w + 0.048, 0.092, 0.657, trim, 9)
    B.block(x, h + 0.497, z, w, 0.993, 0.639)
    return
  }
  for (let s of sides) B.box(x + s * w * 0.318, h + 0.079, z, 0.106, 0.159, 0.566, iron, 14)
  const count = wide ? 2 : 1
  const y = h + 0.513
  for (let k = 0; k < count; k++) {
    const u = x + (k - (count - 1) * 0.5) * 0.708 - 0.046
    const v = z + 0.328
    // Circular fan, cowl and guard in front of the heat exchanger.
    for (let i = 0; i < 16; i++) {
      const angle = (i * Math.PI) / 8
      const p = (r, a, d) => [u + r * cos(a), y + r * sin(a), v + d]
      const end = angle + Math.PI / 8
      B.quad(
        p(0.287, angle, 0.004),
        p(0.318, angle, 0.017),
        p(0.318, end, 0.017),
        p(0.287, end, 0.004),
        trim,
        9,
      )
      B.quad(p(0.289, angle, 0), p(0.289, end, 0), p(0.034, end, 0), p(0.034, angle, 0), iron, 14)
      if (i % 2 === 0)
        B.quad(
          p(0.071, angle, 0.003),
          p(0.239, end, 0.004),
          p(0.243, end + 0.339, 0.004),
          p(0.062, angle + 0.259, 0.003),
          0x454542,
          14,
        )
    }
    for (let j = -5; j <= 5; j++) {
      const span = Math.sqrt(0.291 ** 2 - (0.049 * j) ** 2)
      B.box(u, y + j * 0.049, v + 0.024, span * 2, 0.008, 0.015, trim, 9)
    }
    B.box(u, y, v + 0.031, 0.05, 0.549, 0.022, trim, 9)
  }
  B.box(x + w * 0.5 - 0.123, h + 0.706, z + 0.331, 0.133, 0.042, 0.016, seed & 2 ? 0x813022 : 0x25475e, 14)
  B.box(x + w * 0.5 - 0.082, h + 0.31, z + 0.336, 0.083, 0.207, 0.028, trim, 9)
  const side = x + w * 0.5 - 0.114
  B.beam([side, h + 0.51, 0.019], [side, h + 0.428, z - 0.281], 0.071, zinc, 9)
}
