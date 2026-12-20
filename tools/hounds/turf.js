// Deterministic geometry and material checks. No browser or WebGL required.
import { lawnBed, bedCapacity, flowerCapacity, turfStride, ribbonRadius } from '../../src/hounds/turf.js'
import { bentGrass, pressureSize } from '../../src/hounds/pressed.js'
import { sprig } from '../../src/hounds/sprigs.js'
import { thatch } from '../../src/hounds/thatch.js'

const { hypot, abs, min, max, sin, cos, PI } = Math
function expect(pass, reason) {
  if (!pass) throw Error(reason)
}
function trialFields(flat = false) {
  const { cos, sin, PI } = Math,
    x = (-12.5 * 30000 * PI) / 64,
    z = (5.5 * 100000) / 64
  return [
    [8.17, 0.39, 0.594],
    [10.03, 2.516, 0.417],
    [9.918, -1.96, 0.201],
  ].map(([r, a, seed], i) => {
    const X = x + 310 * i,
      Z = z - 270 * i
    const wait = { x: X + sin(a) * (r * 0.65 - 2.255), z: Z + cos(a) * (r * 0.65 - 2.255), seed, yaw: a }
    let calls = 0
    function field(px, pz) {
      calls++
      return 12 + (flat ? 0 : 0.052 * sin((px - X) * 0.14) + 0.107 * cos((pz - Z) * 0.31))
    }
    return {
      X,
      Z,
      wait,
      a,
      r,
      field,
      get calls() {
        return calls
      },
    }
  })
}

function inspectTemplate(bloom) {
  const { position, index, ink } = sprig(bloom)
  const n = position.length / 3
  expect(ink.length === n * 4 && index.length % 3 === 0, 'attribute count')
  expect(position.every(Number.isFinite) && ink.every(Number.isFinite), 'invalid template coordinate')
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i] * 3,
      b = index[i + 1] * 3,
      c = index[i + 2] * 3
    const ux = position[b] - position[a],
      uy = position[b + 1] - position[a + 1],
      uz = position[b + 2] - position[a + 2]
    const vx = position[c] - position[a],
      vy = position[c + 1] - position[a + 1],
      vz = position[c + 2] - position[a + 2]
    const area = hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx)
    expect(area > 1e-7, 'collapsed triangle')
  }
  return index.length / 3
}

function inspectTexture() {
  const a = thatch(),
    b = thatch()
  a.step(128)
  let slices = 1
  while (!b.slice()) {
    slices++
    expect(slices < 12000, 'texture never completed')
  }
  expect(a.ready && b.ready && b.pixels.every((v, i) => a.pixels[i] === v), 'nondeterministic texture')
  const s = a.size,
    span = s >> 2,
    buckets = new Uint32Array(16)
  let luminance = 0
  for (let i = 0; i < s * s; i++) {
    const x = i % s,
      y = (i / s) | 0,
      u = x % span,
      v = y % span
    const q = i * 4,
      alpha = a.pixels[q + 3]
    if (u === 0 || u === span - 1 || v === 0 || v === span - 1) expect(!alpha, 'atlas bleed')
    expect(a.pixels[q + 2] <= alpha + 1, 'bad premultiplication')
    if (alpha > 127) buckets[((y / span) | 0) * 4 + ((x / span) | 0)]++
    luminance += a.pixels[q]
  }
  expect(
    min(...buckets) > span * span * 0.16 && max(...buckets) < span * span * 0.78,
    'empty or solid spray',
  )
  return {
    slices,
    light: luminance / (s * s),
    coverage: [min(...buckets) / (span * span), max(...buckets) / (span * span)],
  }
}

function inspectAnchors(s, buf, x, z, n, flowers, coarse = 1) {
  for (let i = 0; i < n * turfStride; i += turfStride) {
    const a = buf[i],
      b = buf[i + 2],
      r = buf[i + 3]
    expect(hypot(a, b) < 0.956 * s.r, 'blade outside the field')
    const dh = abs(s.field(s.X + a, s.Z + b) - s.field(s.X, s.Z) - buf[i + 1])
    expect(dh < 0.001, 'blade root is detached')
    expect(r > 0 && r < 0.25, 'impossible blade length')
    expect(abs(hypot(buf[i + 4], buf[i + 5]) - 1) < 1e-6, 'bad rotation')
    for (let j = 0; j < turfStride; ++j) expect(Number.isFinite(buf[i + j]), 'bad plant')
    if (flowers) expect([1, 2, 3].includes(-buf[i + 11]), 'unknown flower')
    else
      expect(
        [7.74, 4.54, 2.71].some((v) => abs(v - buf[i + 11]) < 1e-5),
        'bad distance band',
      )
  }
}

function checkTravel(s, bed, state, batch, herbs, low, steps) {
  const scale = low ? 0.683 : 1
  const radius = 1.19 * s.r
  const g = inspectTemplate(false),
    f = inspectTemplate(true)
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const x = radius * cos(4 * PI * t) * (1 - t),
      z = radius * sin(4 * PI * t) * (1 - t)
    const changed = bed.collect(x, z, low, batch, herbs)
    state.positions++
    if (changed) {
      state.rebuilds++
      state.maxGrass = max(state.maxGrass, bed.tufts)
      state.maxFlowers = max(state.maxFlowers, bed.flowers)
      const n = bed.tufts * 8 + bed.ribbons * (low ? g - 17 : g - 8) + bed.flowers * f
      state.triangles[low ? 'reduced' : 'full'] = max(n, state.triangles[low ? 'reduced' : 'full'])
    }
    if (i === steps) {
      inspectAnchors(s, batch, x, z, bed.tufts, false, scale)
      inspectAnchors(s, herbs, x, z, bed.flowers, true, scale)
    }
  }
}

// Sweep a moving visibility sphere over every anchor. Ensure no instance is
// missing inside its active band, including between buffer refreshes.
function checkBands(bed, s, low, buffer, flowers) {
  const scale = low ? 0.683 : 1
  const ref = new Map(),
    blooms = new Map()
  for (let i = -2; i <= 2; i++)
    for (let j = -2; j <= 2; j++) {
      bed.collect(i * 3.88, j * 3.88, low, buffer, flowers, true)
      for (let k = 0; k < bed.tufts; k++) {
        const x = buffer[k * 12],
          z = buffer[k * 12 + 2]
        ref.set(x + ',' + z, [x, z, buffer[k * 12 + 11], buffer[k * 12 + 1]])
      }
      for (let k = 0; k < bed.flowers; k++) {
        const x = flowers[k * 12],
          z = flowers[k * 12 + 2]
        blooms.set(x + ',' + z, [x, z, flowers[k * 12 + 1]])
      }
    }
  for (let n = 0; n < 48; n++) {
    const x = s.r * 0.76 * cos(2 * n),
      z = s.r * 0.41 * sin(3 * n)
    const quality = n < 24 ? scale : scale * (0.536 + 0.464 * abs(cos(3 * n)))
    const height = n < 24 ? 0 : [0.14, 1.64, 0.83, 2.75, 4.92, 7.43][n % 6]
    const bank = Math.ceil(16 * quality) / 16
    bed.collect(x, z, low, buffer, flowers, true, height, bank)
    const active = new Map(),
      heads = new Set()
    for (let k = 0; k < bed.tufts; k++) active.set(buffer[k * 12] + ',' + buffer[k * 12 + 2], k)
    expect(active.size === bed.tufts, 'duplicate tuft')
    for (let k = 0; k < bed.flowers; k++) heads.add(flowers[k * 12] + ',' + flowers[k * 12 + 2])
    const dy = n < 24 ? 0 : 0.21 * cos(n)
    const h = Math.sqrt(0.461 * 0.461 - dy * dy)
    const dx = h * cos(4 * n),
      dz = h * sin(4 * n)
    expect(
      !bed.collect(x + dx, z + dz, low, buffer, flowers, false, height + dy, bank),
      'repacked a stationary buffer',
    )
    for (let [id, [u, v, r, y]] of ref) {
      const d = hypot(u - x - dx, v - z - dz, y - height - dy)
      if (d < r * quality) expect(active.has(id), 'lod hole')
      if (d < ribbonRadius * quality) expect(active.get(id) < bed.ribbons, 'missing ribbon')
    }
    for (let [id, [u, v, y]] of blooms) {
      if (hypot(u - x - dx, v - z - dz, y - height - dy) < 6.42 * quality)
        expect(heads.has(id), 'missing flower')
    }
  }
}

function checkTracks() {
  const [field, other] = trialFields(true)
  const { X, Z } = field
  const walk = { x: X, z: Z - 2.1 }
  const dog = { x: X + 2, z: Z - 2.2 }
  const { update, mask } = bentGrass()
  let changes = 0
  const count = () => mask.reduce((n, x) => n + (x > 0), 0)
  expect(!update(field, 0, walk, dog) && !count(), 'footprint at spawn')
  for (let i = 1; i <= 360; i++) {
    walk.z += 0.014
    dog.z += 0.018
    if (update(field, i / 120, walk, dog)) changes++
  }
  const marks = count()
  expect(marks > 130 && marks < 783, 'invalid trail size')
  expect(changes === 45, 'unbounded pressure uploads')
  let left = 0,
    right = 0,
    peak = 0
  for (let i = 0; i < mask.length; i++) {
    const v = mask[i]
    if (v && i % pressureSize > pressureSize * 0.55) right++
    else if (v) left++
    if (v) peak = max(v, peak)
  }
  expect(left > 30 && right > 30 && peak > 148, 'missing player or dog')
  // Repeated frames cannot stamp new marks or advance pressure decay.
  const prev = mask.slice()
  for (let i = 0; i < 365; i++) update(field, 3, walk, dog)
  expect(
    prev.every((v, i) => v === mask[i]),
    'paused scene changed a mark',
  )
  for (let i = 1; i <= 470; i++) update(field, 3 + i / 60, walk, dog)
  expect(!count() && !update(field, 11.4, walk, dog), 'empty field still uploading')
  dog.x = X - 3
  dog.z = Z
  update(field, 11.5, walk, dog)
  expect(!count(), 'teleport combed the lawn')
  dog.z += 0.26
  update(field, 11.6, walk, dog)
  expect(count(), 'second track never started')
  update(other, 11.7, walk, dog)
  expect(!count(), 'other field retained the trail')
  update(field, 11.8, walk, dog)
  dog.z += 0.32
  update(field, 11.9, walk, dog)
  expect(count(), 'did not resume after switching parks')
  update(field, 1, walk, dog)
  expect(!count(), 'time rewind left stale marks')
  return { changes, marks, peak, left, right }
}
export function checkTurf(steps = 600) {
  const result = {
    sheets: 0,
    positions: 0,
    rebuilds: 0,
    triangles: { full: 0, reduced: 0 },
    maxGrass: 0,
    maxFlowers: 0,
    texture: inspectTexture(),
    tracks: checkTracks(),
  }
  const groups = trialFields()
  const a = new Float32Array(turfStride * bedCapacity),
    b = new Float32Array(turfStride * flowerCapacity)
  for (let s of groups) {
    const first = lawnBed(s),
      other = lawnBed(s)
    expect(!first.ground, 'partial ground')
    first.warm(2, 3, 1000)
    while (other.missing) other.slice(-2, -3)
    const geom = first.ground,
      compare = other.ground
    expect(
      geom.position.every((v, i) => v === compare.position[i]),
      'warm order changed surface',
    )
    expect(first.ground === geom && first.missing === 0, 'duplicate ground')
    result.sheets++
    first.collect(0, 0, false, a, b)
    const c = a.slice(0, first.tufts * 12),
      d = b.slice(0, first.flowers * 12)
    other.collect(0, 0, false, a, b)
    expect(other.tufts === first.tufts && c.every((v, i) => v === a[i]), 'warm order changed grass')
    expect(other.flowers === first.flowers && d.every((v, i) => v === b[i]), 'warm order changed flowers')
    for (let low of [false, true]) {
      checkTravel(s, first, result, a, b, low, steps)
      checkBands(first, s, low, a, b)
    }
  }
  // A deliberately discontinuous field. No mat over a curb or missing surface.
  const bad = lawnBed({ ...groups[0], X: 0, Z: 0, field: (x, z) => (z < -2 ? NaN : x > 0.5 ? 0.7 : 0) })
  bad.warm(0, 0, 1000)
  const { position, index } = bad.ground
  expect(position.every(Number.isFinite), 'invalid ground vertices')
  for (let i = 0; i < index.length; i += 3) {
    const heights = index.slice(i, i + 3).map((j) => position[j * 3 + 1])
    expect(max(...heights) - min(...heights) < 0.102, 'bridged an edge')
  }
  expect(result.rebuilds < result.positions * 0.5, 'unstable proximity cache')
  return result
}

if (typeof process !== 'undefined' && process.argv[1]?.endsWith('/tools/hounds/turf.js')) {
  console.log(JSON.stringify(checkTurf(), null, 2))
}
