import { clamp, hash, mix, rng, smooth } from '../land.js'

const { abs, ceil, cos, floor, hypot, max, min, PI, sin } = Math
const tau = 2 * PI
const span = 1.28,
  perCell = 196,
  slots = 12,
  step = span / 4
const reach = [7.74, 4.54, 2.71],
  coverage = [0.102, 0.31, 1]
const refresh = 0.47,
  padding = refresh + 0.097

export const grassBands = reach
export const turfStride = slots
export const bedCapacity = 12500
export const ribbonRadius = 2.08
export const flowerCapacity = 1280

function patch(x, z, key) {
  const u = floor(x),
    v = floor(z)
  const h = smooth(0, 1, x - u),
    k = smooth(0, 1, z - v)
  return mix(
    mix(hash(u, v, key), hash(u + 1, v, key), h),
    mix(hash(u, v + 1, key), hash(u + 1, v + 1, key), h),
    k,
  )
}

function tileGap(t, x, z) {
  const a = max(0, abs(t.x + span * 0.5 - x) - span * 0.5)
  const b = max(0, abs(t.z + span * 0.5 - z) - span * 0.5)
  return hypot(a, b)
}

// A small height grid, independent of blade count. Reject a cell split by a
// sudden step. The field is sampled in world space; vertices stay local.
function bedHeights(s, base, t) {
  const sample = new Float32Array(25)
  for (let j = 0; j <= 4; ++j)
    for (let i = 0; i <= 4; ++i) {
      sample[i + j * 5] = s.field(s.X + t.x + step * i, s.Z + t.z + step * j) - base
    }
  t.heights = sample
  return (x, z) => {
    const u = (x - t.x) / step,
      v = (z - t.z) / step
    const i = min(3, floor(u)),
      j = min(3, floor(v)),
      a = u - i,
      b = v - j,
      k = i + j * 5
    const sw = sample[k],
      se = sample[k + 1],
      nw = sample[k + 5],
      ne = sample[k + 6]
    if (max(sw, se, nw, ne) - min(sw, se, nw, ne) > 0.102) return NaN
    return mix(mix(sw, se, a), mix(nw, ne, a), b)
  }
}

// R2 points give each prefix a similar footprint. Distant ranks can disappear
// without pulling the survivors into bands or changing them between frames.
function* weave(s, key, base, t) {
  const rand = rng(floor(2147483647 * hash(t.i, t.j, key)))
  const heightAt = bedHeights(s, base, t)
  const shiftX = rand(),
    shiftZ = rand(),
    c = cos(s.a),
    u = sin(s.a)
  const out = new Float32Array(perCell * slots),
    flowers = []
  let n = 0
  t.level = [0, 0, 0]
  for (let i = 0; i < perCell; ++i) {
    if ((i & 31) === 31) yield
    const x = t.x + span * ((shiftX + i * 0.7548776662467 + 0.038 * rand()) % 1)
    const z = t.z + span * ((shiftZ + i * 0.5698402909981 + 0.038 * rand()) % 1)
    const r = hypot(x, z) / s.r
    const rank = (i + rand()) / perCell
    const band = rank < coverage[0] ? 0 : rank < coverage[1] ? 1 : 2
    if (r > 0.955) continue
    const height = heightAt(x, z)
    if (!Number.isFinite(height)) continue
    const clump = patch(x * 2.36, z * 2.36, key)
    const shade = patch(x * 0.429, z * 0.429, key + 1)
    const rim = smooth(0.5, 0.925, r)
    const xLine = c * x - u * z,
      zLine = u * x + c * z
    const stripe = sin(3.19 * xLine + 0.158 * clump)
    const worn = (1 - smooth(0.05, 0.82, abs(xLine + 0.23 * sin(zLine)))) * (1 - rim)
    const dry = clamp((0.51 - shade) * 1.86 + (clump - 0.58) * 0.605 + 0.21 * worn)
    const seeds = patch(1.26 * x + 37, 1.26 * z + 91, key + 2)
    const cut = smooth(0.955, 0.842, r) * (0.95 + 0.05 * stripe)
    const blade = cut * (0.023 + 0.029 * clump + 0.048 * rim + 0.014 * rand()) * (1 - 0.34 * worn)
    if (blade < 0.005 || rand() < worn * 0.19) continue
    const light = 0.51 * clump + 0.28 * shade + 0.21 * rand()
    const red = 0.323 + 0.14 * light + 0.204 * dry
    const green = 0.403 + 0.188 * light + 0.089 * dry + 0.018 * stripe
    const blue = 0.116 + 0.097 * light + 0.121 * dry
    const turn = (rand() + 0.291 * stripe) * tau
    const lean = rand() - 0.5
    const phase = rand()
    // Three packed vec4 attributes. The fourth channel of tint is a rank.
    out[n++] = x
    out[n++] = height
    out[n++] = z
    out[n++] = blade
    out[n++] = cos(turn)
    out[n++] = sin(turn)
    out[n++] = lean
    out[n++] = phase
    out[n++] = red
    out[n++] = green
    out[n++] = blue
    out[n++] = reach[band]
    for (let j = band; j < 3; ++j) t.level[j]++
    if (
      flowers.length < 8 * slots &&
      worn < 0.23 &&
      rank < 0.89 &&
      rand() < (rim * 0.049 + 0.0048) * smooth(0.51, 0.83, seeds)
    ) {
      const kind = seeds > 0.821 ? 1 : shade > 0.43 ? 2 : 3
      flowers.push(
        x,
        height,
        z,
        blade * (1.06 + 0.376 * rand()),
        cos(turn),
        sin(turn),
        lean,
        phase,
        red,
        green,
        blue,
        -kind,
      )
    }
  }
  t.stems = new Float32Array(flowers)
  t.data = out.slice(0, n)
}

// The three paddocks share one streaming draw buffer. Build a few cells at
// a time as a player approaches, outside the main game loading path.
export function lawnBed(s) {
  const base = s.field(s.X, s.Z)
  const key = 1217 + floor((s.wait?.seed ?? 0.5) * 32767)
  const count = ceil(s.r / span)
  const cells = []
  for (let j = -count; j < count; ++j)
    for (let i = -count; i < count; ++i) {
      const t = { x: i * span, z: j * span, i, j }
      if (tileGap(t, 0, 0) < 0.955 * s.r) cells.push(t)
    }
  let pending = cells.slice()
  let mat = null
  let lastX = Infinity,
    lastZ = Infinity,
    lastHeight = Infinity,
    low = false,
    lastBank = 0
  let grass = 0,
    spikes = 0,
    buds = 0,
    dirty = true,
    fresh = 0
  let task = null,
    tile = null
  function slice(x, z) {
    if (!task) {
      if (!pending.length) return true
      let closest = Infinity,
        idx = 0
      for (let i = 0; i < pending.length; i++) {
        const d = tileGap(pending[i], x, z)
        if (d < closest) {
          closest = d
          idx = i
        }
      }
      tile = pending[idx]
      pending[idx] = pending[pending.length - 1]
      pending.pop()
      task = weave(s, key, base, tile)
    }
    if (!task.next().done) return false
    if (tileGap(tile, x, z) <= reach[0] + padding) fresh++
    if (fresh >= 6 || (fresh > 0 && !pending.length)) dirty = true
    task = tile = null
    return true
  }
  function warm(x, z, limit = 2) {
    const valid = max(0, min(ceil(limit), pending.length + (task ? 1 : 0)))
    for (let i = 0; i < valid; i++) while (!slice(x, z)) {}
    return valid
  }
  function collect(x, z, coarse, tufts, herbs, force = false, height = 0, bank = coarse ? 0.683 : 1) {
    if (
      !dirty &&
      !force &&
      coarse === low &&
      bank === lastBank &&
      hypot(lastX - x, lastZ - z, lastHeight - height) < refresh
    )
      return false
    const scale = (lastBank = bank)
    lastX = x
    lastZ = z
    lastHeight = height
    low = coarse
    dirty = false
    fresh = 0
    // Partition in the destination buffer. Close ribbons draw from the
    // prefix. The sprays use every surviving instance, with no second upload.
    const detail = (ribbonRadius * scale + padding) ** 2
    const accents = (6.42 * scale + padding) ** 2
    let plants = 0,
      tail = tufts.length,
      blooms = 0
    for (const t of cells) {
      if (!t.data) continue
      const d = max(0, tileGap(t, x, z) - padding) / scale
      if (d >= reach[0]) continue
      const qty = t.level[d < reach[2] ? 2 : d < reach[1] ? 1 : 0] * slots
      const src = t.data
      for (let i = 0; i < qty; i += slots) {
        const dx = src[i] - x,
          dz = src[i + 2] - z,
          dy = src[i + 1] - height
        const r2 = dx * dx + dz * dz + dy * dy
        const clip = src[i + 11] * scale + padding
        if (r2 > clip * clip) continue
        let dst
        if (r2 <= detail) {
          dst = plants
          plants += slots
        } else dst = tail -= slots
        if (plants > tail) throw Error('Turf buffer exhausted')
        tufts[dst] = src[i]
        tufts[dst + 1] = src[i + 1]
        tufts[dst + 2] = src[i + 2]
        tufts[dst + 3] = src[i + 3]
        tufts[dst + 4] = src[i + 4]
        tufts[dst + 5] = src[i + 5]
        tufts[dst + 6] = src[i + 6]
        tufts[dst + 7] = src[i + 7]
        tufts[dst + 8] = src[i + 8]
        tufts[dst + 9] = src[i + 9]
        tufts[dst + 10] = src[i + 10]
        tufts[dst + 11] = src[i + 11]
      }
      if (d < 6.42)
        for (let i = 0; i < t.stems.length; i += slots) {
          const dx = t.stems[i] - x,
            dz = t.stems[i + 2] - z,
            dy = t.stems[i + 1] - height
          if (dx * dx + dz * dz + dy * dy > accents) continue
          herbs.set(t.stems.subarray(i, i + slots), blooms)
          blooms += slots
        }
    }
    spikes = plants / slots
    tufts.copyWithin(plants, tail)
    grass = (plants + tufts.length - tail) / slots
    buds = blooms / slots
    return true
  }
  return {
    base,
    warm,
    slice,
    collect,
    get ground() {
      if (task || pending.length) return null
      return (mat ??= groundSheet(cells))
    },
    get tufts() {
      return grass
    },
    get ribbons() {
      return spikes
    },
    get flowers() {
      return buds
    },
    get cells() {
      return cells.length
    },
    get missing() {
      return pending.length + (task ? 1 : 0)
    },
  }
}

// Use the exact grid that positioned the sprays. No extra calls into the
// district surface, including on a change of graphics setting.
function groundSheet(cells) {
  const position = new Float32Array(cells.length * 25 * 3)
  const index = []
  let n = 0
  for (const t of cells) {
    const v = t.heights
    for (let j = 0; j <= 4; j++)
      for (let i = 0; i <= 4; i++) {
        const k = i + j * 5
        const a = n / 3
        position[n++] = t.x + i * step
        position[n++] = Number.isFinite(v[k]) ? v[k] + 0.0031 : 0
        position[n++] = t.z + j * step
        if (i === 4 || j === 4) continue
        const lo = min(v[k], v[k + 1], v[k + 5], v[k + 6])
        const hi = max(v[k], v[k + 1], v[k + 5], v[k + 6])
        if (hi - lo <= 0.102) index.push(a, a + 5, a + 1, a + 1, a + 5, a + 6)
      }
    t.heights = null
  }
  return { position, index }
}
