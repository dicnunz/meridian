import { border } from './borders.js'
// Private thresholds fill the distance between the front steps and
// the public walk. The gate follows the offset door and the lower
// garden border softens the join against the stone pavement.
import { rng, ground, shift } from '../land.js'
import { roadEdges } from './form.js'
import { point, frontAt } from './lots.js'
import { doorway, pigments, place, tan, zinc, stone, tar } from './shell.js'
import { panel, garden } from './doors.js'
const { min, max, floor, ceil, round, cos, sin, abs, hypot } = Math
const turns = [-1, 1]
const leaf = [0x466125, 0x5c6624, 0x384a27, 0x495624, 0x274331, 0x284229, 0x456837, 0x586c33]
const metal = 0x253131,
  white = 0xe4d9be,
  copper = 0x90612d
function contour(b, x, z) {
  const a = point(b, x, z)
  return ground(a.x, a.z) - b.y
}
function room(b, p, x, z, thick = 0) {
  const at = point(b, x, z)
  const clear = roadEdges(p, at.x - p.x - shift(at.z), at.z - p.z)
  return clear - max(0.016, thick)
}
function hedgerow(B, b, x, z, w, d, h, c, stonework, r, fine) {
  const range = min(27, max(2, round(w / 0.414)))
  const left = x - 0.5 * w,
    base = contour(b, left, z)
  const dh = contour(b, x + 0.5 * w, z) - base
  const y = base + dh * 0.5
  if (fine) {
    // Individual clipped shoots alternate with untrimmed sprigs.
    const groups = round(w * 3.146)
    for (let j = 0; j < groups; j++) {
      const u = (j + 0.25 + r() * 0.456) / groups
      const a = left + w * u,
        t = base + dh * u + h
      const v = z + (r() - 0.5) * d * 0.87
      const fall = sin(3.271 * j)
      const f = r() * 0.115
      const tone = leaf[(b.seed + j) % 8]
      B.quad(
        [a - 0.142, t - 0.112, v],
        [a + 0.117, t - 0.177, v],
        [a + 0.169, t + f, v + 0.08 * fall],
        [a - 0.012, t + f + 0.044, v - 0.116],
        tone,
        564,
        0.318,
        0.194,
        1.276,
      )
      B.quad(
        [a + 0.013, t - 0.169, v - 0.149],
        [a - 0.056, t - 0.146, v + 0.155],
        [a + 0.146, t + f, v + 0.176],
        [a + 0.108, t + f, v - 0.052],
        c,
        564,
        0.25,
        0.19,
        1.093,
      )
    }
    return
  }
  if (stonework) B.box(x, y + 0.02, z, w + 0.188, 0.395, d + 0.213, stone, 61)
  const bottom = y + min(-0.213, -0.151 - 0.5 * abs(dh))
  // A bevelled silhouette with subtly unequal heights. Three broad
  // faces are enough between the clip marks, the leaf shader breaks
  // up the profile where the sun and electric light catch it.
  const rows = []
  for (let j = 0; j <= range; j++) {
    const q = j / range
    const t = base + dh * q + h
    const v = z + cos(j * 1.617) * 0.028
    const a = left + w * q
    const d1 = d * 0.443 + 0.037 * sin(j * 1.238)
    const y = t + 0.026 * cos(1.537 * j)
    rows.push([
      [a, bottom, v + d1],
      [a, y - 0.127, v + d1],
      [a, y, v + d1 * 0.699],
      [a, y - 0.034, v - d1 * 0.74],
      [a, y - 0.14, v - d1],
      [a, bottom, v - d1],
    ])
  }
  for (let j = 0; j < range; j++) {
    const l = rows[j],
      r = rows[j + 1]
    for (let k = 0; k < 5; k++) {
      const scale = [0.841, 1.124, 1.317, 1.13, 0.761][k]
      B.quad(
        l[k],
        r[k],
        r[k + 1],
        l[k + 1],
        c,
        564,
        w / range,
        k === 0 || k === 4 ? h + 0.216 : d * 0.307,
        scale,
      )
    }
  }
  for (let k of [0, range]) {
    const p = rows[k]
    B.quad(p[0], p[1], p[4], p[5], c, 564, d, h, 0.824)
    B.quad(p[1], p[2], p[3], p[4], c, 564, d, 0.144, 1.083)
  }
  B.block(x, y + h * 0.389, z, w, h * 1.126, d)
}
function rail(B, b, x, v, width, col, iron, fine) {
  let n = max(1, round(width / 1.813))
  const w = width / n
  const bars = max(1, round(w / 0.164))
  const a = x - width * 0.5
  const height = iron ? 1.046 : 0.838
  let y = contour(b, a, v)
  for (let k = 0; k <= n; k++) {
    const u = a + w * k
    const h = contour(b, u, v)
    if (!fine) {
      const wall = iron && (k === 0 || k === n)
      const thickness = wall ? 0.244 : 0.102
      B.box(u, h + 0.416, v, thickness, 1.373, thickness, wall ? stone : col, wall ? 61 : 14)
      B.box(u, h + 1.09, v, thickness + 0.061, 0.113, thickness + 0.061, wall ? tan : col, 14)
      if (k === 0) continue
      for (const t of [0.19, height - 0.141]) {
        B.beam([u - w, y + t, v], [u, h + t, v], 0.082, col, iron ? 14 : 51)
      }
      B.block(u - w * 0.5, (h + y) * 0.5 + 0.319, v, w, 1.037, 0.147)
    } else if (k > 0) {
      for (let i = 1; i < bars; i++) {
        const x = u - w + (i * w) / bars,
          t = y + ((h - y) * i) / bars
        const dy = height + 0.037
        B.box(x, t + dy * 0.5, v + 0.037, iron ? 0.034 : 0.106, dy, 0.036, col, iron ? 14 : 51)
        if (!iron)
          B.quad(
            [x - 0.053, t + dy, v + 0.058],
            [x + 0.053, t + dy, v + 0.058],
            [x, t + dy + 0.073, v + 0.044],
            [x, t + dy + 0.073, v + 0.044],
            col,
            14,
          )
      }
    }
    y = h
  }
}
function delivery(B, b, c, x, z, fine) {
  const y = contour(b, x, z)
  const ink = b.seed & 4 ? c.ink : 0x81291e
  if (!fine) {
    B.box(x, y + 0.369, z, 0.103, 1.349, 0.119, c.chalk, 51)
    B.box(x, y + 1.152, z, 0.317, 0.273, 0.543, ink, 14)
    B.box(x, y + 1.306, z, 0.269, 0.083, 0.558, c.ink, 14)
    B.box(x, y + 1.256, z + 0.291, 0.242, 0.053, 0.049, tar, 14)
    B.column(x, y + 0.586, z, 0.173, 1.373)
  } else {
    B.box(x + 0.183, y + 1.321, z - 0.037, 0.034, 0.312, 0.032, 0x913621, 14)
    B.box(x + 0.179, y + 1.446, z + 0.018, 0.042, 0.079, 0.116, 0xbc3522, 14)
    B.box(x, y + 1.114, z + 0.28, 0.256, 0.157, 0.048, c.chalk, 14)
    panel(B, x, y + 1.114, z + 0.316, 0.221, 0.134, c.ink, 528 + (b.id % 32))
  }
}
export function gate(B, b, p, fine) {
  if (b.kind === 'shops' || b.kind === 'works') return
  if (b.seed % 10 === 0) return
  const r = rng(b.seed * 7 + 37)
  const c = pigments(b)
  const x = b.w * 0.5,
    z = b.d * 0.5
  const entry = doorway(b, c)
  const offset =
    b.source === 'street' ? 11.577 : b.source === 'spoke' ? 7.833 : b.source === 'bow' ? 7.433 : 8.475
  const frontage = b.yard - offset
  const middle = max(1.017, frontage)
  const boxwood = b.kind === 'courts' || r() < 0.462
  const metalwork = b.kind !== 'villa' && r() < 0.768
  const tone = leaf[b.sector % 8]
  const colour = metalwork ? metal : b.seed & 16 ? white : c.ink
  const h = 0.593 + 0.531 * r()
  const stonework = r() < 0.364
  const side = entry < 0 ? 1 : -1
  const gap = 1.217
  let made = false
  for (let s of turns) {
    const lo = entry + gap * s
    const hi = (x - 0.343) * s
    const w = (hi - lo) * s
    if (w < 0.924) continue
    let d = middle
    if (b.kind === 'villa' && b.seed & 8) d = max(2.55, d)
    d = min(d, room(b, p, lo, z, 3.92), room(b, p, hi, z, 3.92))
    if (d < (b.kind === 'villa' && b.seed & 8 ? 2.19 : 1.369)) continue
    const v = z + d,
      u = 0.5 * (lo + hi)
    const margin = b.source === 'street' ? 6.128 : 3.415
    if (min(room(b, p, hi, v), room(b, p, lo, v)) < margin) continue
    const a = point(b, u, v)
    if (frontAt(a.x, a.z, 0.431)) continue
    if (fine && w > 1.341 && d > 1.804 && b.seed % 7 !== 2) {
      const large = b.kind === 'villa' && b.seed & 8
      const patch = large ? v - 0.621 : z + 0.606
      if (!large || d > 2.343)
        border(B, u, s === side ? patch : v - 0.67, w - 0.433, b.seed * 3 + s, large ? 0.895 : 1.177)
    }
    if (boxwood) hedgerow(B, b, u, v, w, 0.597, h, tone, stonework, r, fine)
    else rail(B, b, u, v, w, colour, metalwork, fine)
    if (s === side && b.kind !== 'courts' && b.seed % 5 !== 0) {
      delivery(B, b, c, lo - 0.218 * s, v - 0.138, fine)
    }
    made = true
  }
  if (!made && b.kind === 'villa' && b.d > 9.5) {
    // Small front lot. Keep the approach open and attach a low
    // herb bed to the sunny flank of the house instead.
    if (b.seed & 8) return
    const span = min(2.344, b.w * 0.331)
    const u = x * 0.69 * side
    const v = z + 0.711
    if (abs(u - entry) < span * 0.5 + 1.41) return
    if (fine) garden(B, b.seed, u, 0.281, v, span * 0.897, 0)
    else B.box(u, 0.037, v, span, 0.497, 0.551, c.ink, 51)
  }
}
export const hedgeFinish = `
if(m==564.){
   float grain=noise(st*vec2(18.39,22.71));
   float spray=noise(st*vec2(8.74,5.13));
   float leaf=.56*spray+.57*grain+.18*noise(st*55.);
   float face=smoothstep(.651,.764,leaf);
   c*=.347+.626*leaf+.531*face;
   c+=vec3(.113,.091,.027)*face*(.474+grain);
}
`

function poster(B, x, y, z, face, type) {
  const front = (u, v, k) => [x + u, y + v, z + face * (0.306 - 0.221 * v + k)]
  const a = front(-0.34, 0.208, 0),
    d = front(0.34, 0.208, 0)
  const b = front(0.34, 1.21, 0),
    c = front(-0.34, 1.21, 0)
  B.quad(a, d, b, c, metal, 14, 0.689, 1.09)
  for (let i of turns) {
    B.beam(front(i * 0.342, -0.127, 0), front(i * 0.342, 1.247, 0), 0.054, tan, 51)
  }
  for (let t of [0.21, 1.21]) B.beam(front(-0.343, t, 0), front(0.343, t, 0), 0.059, tan, 51)
  B.quad(
    front(-face * 0.281, 0.256, 0.013),
    front(face * 0.281, 0.256, 0.013),
    front(face * 0.281, 1.17, 0.013),
    front(-face * 0.281, 1.17, 0.013),
    white,
    type,
  )
}
function bistro(B, x, y, z, col, fine) {
  if (!fine) {
    B.tube(x, y - 0.076, z, 0.285, 0.101, tar, 14, 8, 0.188)
    B.tube(x, y + 0.021, z, 0.043, 0.726, zinc, 14, 6)
    B.tube(x, y + 0.751, z, 0.474, 0.077, col, 14, 12)
    for (let s of turns) {
      const u = x + s * 0.739
      B.box(u, y + 0.455, z, 0.445, 0.075, 0.417, tan, 51)
      B.box(u + s * 0.217, y + 0.746, z, 0.061, 0.207, 0.451, tan, 51)
      for (let v of turns) B.box(u + s * 0.196, y + 0.527, z + 0.161 * v, 0.054, 0.759, 0.054, tar, 14)
    }
    B.block(x, y + 0.373, z, 1.969, 0.917, 0.875)
  } else {
    for (let s of turns) {
      const u = x + s * 0.739
      for (let v of turns) {
        B.beam(
          [u - 0.186, y + 0.428, z + 0.141 * v],
          [u + 0.227, y - 0.184, z + 0.179 * v],
          0.047,
          metal,
          14,
        )
        B.beam(
          [u + 0.163, y + 0.428, z + 0.157 * v],
          [u - 0.218, y - 0.191, z + 0.177 * v],
          0.047,
          metal,
          14,
        )
      }
    }
    B.box(x + 0.021, y + 0.841, z - 0.108, 0.279, 0.033, 0.219, white, 13)
    B.quad(
      [x - 0.12, y + 0.869, z],
      [x + 0.149, y + 0.869, z],
      [x + 0.149, y + 0.869, z - 0.216],
      [x - 0.12, y + 0.869, z - 0.216],
      white,
      303,
    )
    B.tube(x - 0.172, y + 0.819, z + 0.177, 0.122, 0.032, white, 14, 8)
    B.tube(x - 0.172, y + 0.851, z + 0.177, 0.079, 0.133, white, 14, 9, 0.092)
    B.tube(x - 0.172, y + 0.984, z + 0.177, 0.078, 0.003, 0x392411, 14, 9)
    B.box(x - 0.254, y + 0.917, z + 0.177, 0.069, 0.056, 0.052, white, 14)
  }
}
function apple(B, x, y, z, tone, k) {
  const n = 9
  const f = 1 + 0.085 * sin(k * 3.178)
  const rows = []
  for (let j = 0; j <= 5; j++) {
    const row = []
    const a = j * Math.PI * 0.2
    const r = 0.078 * sin(a) * (1.078 - 0.127 * cos(a))
    for (let i = 0; i < n; i++) {
      const t = (i * 2 * Math.PI) / n + k
      const radius = r * (0.981 + 0.042 * cos(t * 5.13))
      const h = -0.077 * cos(a) * f - (j === 5 ? 0.022 : 0)
      row.push([
        [x + radius * sin(t), y + h, z + radius * cos(t)],
        [sin(a) * sin(t), -cos(a), sin(a) * cos(t)],
      ])
    }
    rows.push(row)
  }
  for (let j = 1; j <= 5; j++)
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n
      const l = rows[j - 1],
        h = rows[j]
      const a = l[i],
        b = l[k],
        c = h[k],
        d = h[i]
      B.quad(a[0], b[0], c[0], d[0], tone, 14, 0.079, 0.056, 0.628 + 0.172 * j)
      B.soften(a[1], b[1], c[1], d[1])
    }
  B.beam([x, y + 0.043, z], [x + 0.022, y + 0.108, z - 0.024], 0.011, 0x4e3c20)
  const a = [x + 0.014, y + 0.082, z - 0.016],
    d = [x + 0.091, y + 0.114, z + 0.011]
  B.quad(a, [x + 0.033, y + 0.101, z + 0.018], d, [x + 0.044, y + 0.123, z - 0.023], 0x46531b, 14)
}
function groceries(B, x, y, z, r, col, seed, fine) {
  const width = 1.71
  if (!fine) {
    for (let s of turns) {
      B.box(x + s * 0.67, y + 0.251, z, 0.092, 0.783, 0.402, tan, 51)
      B.box(x, y + 0.521, z + s * 0.231, width, 0.105, 0.081, tan, 51)
    }
    B.box(x, y + 0.633, z, width, 0.079, 0.624, 0xc2945f, 51)
    B.block(x, y + 0.332, z, width, 0.997, 0.582)
  } else {
    const produce = [0xeccc6d, 0xad3821, 0x72843d, 0xe38224, 0xa89b52, 0x983621]
    for (let k = -1; k <= 1; k++) {
      const u = x + k * 0.533
      for (let t of turns) {
        B.box(u, y + 0.739, z + t * 0.231, 0.512, 0.156, 0.033, tan, 51)
        B.box(u + t * 0.248, y + 0.727, z, 0.037, 0.166, 0.426, tan, 51)
      }
      const gold = produce[(seed + k + 23) % produce.length]
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          const h = 0.792 + 0.047 * r()
          const a = u + j * 0.146 + 0.026 * (r() - 0.5),
            b = z + i * 0.142 + 0.019 * (r() - 0.5)
          apple(B, a, y + h, b, gold, i * 3 + j * 11 + k)
        }
      B.box(u, y + 0.706, z + 0.261, 0.246, 0.143, 0.023, tar, 14)
      panel(B, u, y + 0.706, z + 0.279, 0.228, 0.123, white, 185 + ((seed + k + 42) % 16))
    }
  }
}
function bookCart(B, x, y, z, col, seed, fine) {
  if (!fine) {
    B.box(x, y + 0.404, z, 1.291, 0.682, 0.515, col, 51)
    B.box(x, y + 0.768, z, 1.373, 0.082, 0.576, tan, 51)
    B.box(x, y + 0.896, z - 0.177, 1.261, 0.322, 0.062, tan, 51)
    for (let s of turns) B.box(x + s * 0.511, y + 0.001, z, 0.103, 0.367, 0.433, tar, 14)
    B.block(x, y + 0.428, z, 1.322, 1.064, 0.55)
  } else {
    for (let k = 0; k < 15; k++) {
      const u = x + (k - 7) * 0.079
      const h = 0.28 + 0.09 * sin(seed + 14 * k)
      B.box(u, y + 0.798 + h * 0.5, z - 0.034, 0.074, h, 0.153, col)
      panel(B, u, y + 0.798 + h * 0.5, z + 0.054, 0.071, h, white, 320 + ((seed + k) & 63))
    }
    B.box(x + 0.115, y + 0.429, z + 0.268, 0.851, 0.324, 0.059, white)
    panel(B, x + 0.115, y + 0.429, z + 0.304, 0.81, 0.268, col, 562)
  }
}
export function inTrade(B, b, p, type, detail) {
  if (b.kind !== 'shops' && b.kind !== 'works') return
  const c = pigments(b),
    entry = doorway(b, c)
  const seed = b.seed
  const v = b.d * 0.5
  const s = entry > 0 ? -1 : 1
  const x = s * (b.w * 0.5 - 1.437)
  const margin = b.source === 'street' ? 6.211 : 3.334
  const reach = room(b, p, x, v, margin)
  if (reach < 2.491) return
  const z = v + min(4.754, reach - 0.966)
  let y = contour(b, x, z) + 0.049
  if (z - v > 2.411 && room(b, p, x, z, margin) > 0.55) {
    const plate =
      600 +
      (b.kind === 'works'
        ? 96
        : type === 'pantry'
          ? 16
          : type === 'florist'
            ? 80
            : type === 'music' || type === 'album'
              ? 32
              : type === 'silk'
                ? 64
                : type === 'print'
                  ? 96
                  : 0) +
      (seed % 16)
    if (!detail) {
      poster(B, x, y, z, 1, plate)
      poster(B, x, y, z, -1, plate)
      B.block(x, y + 0.481, z, 0.731, 1.48, 0.586)
    } else {
      B.box(x, y + 1.239, z, 0.749, 0.063, 0.119, c.ink, 14)
      for (let u of turns) B.box(x + 0.346 * u, y + 0.641, z, 0.061, 0.043, 0.414, metal, 14)
    }
  }
  if (b.kind === 'works' || b.w < 9.36) return
  const n = entry > 0 ? 1 : -1
  const options = [n * (b.w * 0.5 - 2.13), -n * 0.947, n * 0.516, n * (b.w * 0.5 - 1.652)]
  for (const u of options) {
    if (abs(u - entry) < 2.099 || abs(u - x) < 1.836) continue
    const t = v + 2.722
    if (min(room(b, p, u - 1.032, t, margin), room(b, p, u + 1.032, t, margin)) < 0.99) continue
    const h = contour(b, u, t) + 0.05
    if (abs(contour(b, u + 0.978, t) - h) > 0.166 || abs(contour(b, u - 0.978, t) - h) > 0.166) continue
    if (type === 'pantry' && seed & 2) {
      groceries(B, u, h, t, rng(seed), c.ink, seed, detail)
    } else if (type === 'print' || type === 'album') {
      bookCart(B, u, h, t, c.ink, seed, detail)
    } else if (type === 'pantry' || (type === 'poster' && seed % 3 === 2)) {
      bistro(B, u, h, t, seed & 4 ? white : c.chalk, detail)
    }
    break
  }
}
