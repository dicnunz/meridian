import { evening } from './counties/lanterns.js'
import { crests, shadowHeight } from './downtown/capitals.js'
// Artificial light at landscape scale. A household and a street lamp
// are smaller than one sample. Preserve their integrated intensity by
// distributing it between the four closest points on the elevation map.
// The broad filter models light scattered just above a settlement.
import { C, L, N, X, Z, hash, ground, blocksOf, shift, homeZ, piers } from './land.js'
import { address } from './parcels.js'
import { scatter } from './uplight.js'
import { park } from './ballpark.js'
import { rings, supportX, terraces } from './viaduct.js'
import { south } from './south.js'

export function lightingField(pixels) {
  const field = new Float32Array(N * N)
  const m = N / 4,
    veil = new Float32Array(m * m)
  let hits = 0,
    homes = 0,
    towers = 0,
    bridges = 0
  function expose(x, z, power) {
    const u = x * (N / C) + N * 0.5,
      v = z * (N / L) + N * 0.5
    const i = Math.floor(u),
      j = Math.floor(v),
      s = u - i,
      t = v - j
    const l = i & (N - 1),
      r = (i + 1) & (N - 1)
    const a = Math.max(0, Math.min(j, N - 1)) * N,
      b = Math.max(0, Math.min(j + 1, N - 1)) * N
    field[a + l] += power * (1 - s) * (1 - t)
    field[a + r] += power * s * (1 - t)
    field[b + l] += power * (1 - s) * t
    field[b + r] += power * s * t
    hits++
  }
  for (let j = -31; j < 32; j++)
    for (let i = -32; i < 32; i++) {
      const n = i + 64 * j
      const lights = hash(i, j, 1902)
      const energy = 0.48 + 1.96 * lights * lights
      for (let row = -16; row <= 16; row++) {
        if (!row) continue
        for (let side = -1; side < 2; side += 2) {
          const lot = address(i, j, row, side)
          if (!lot) continue
          const power = hash(n, lot.style + row, 105)
          expose(lot.x - side * 4, lot.z, energy * (0.012 + 0.787 * power * power))
          homes++
        }
      }
      const buildings = blocksOf(i, j)
      if (!buildings.length) continue
      const scale = 0.52 + 1.15 * hash(i, j, 9843)
      const upper = crests(buildings, i, j)
      for (const block of buildings) {
        const { u, v, a, b } = block
        const h = shadowHeight(block, upper.get(block))
        const active = hash(n, u + 16 * v, 456)
        expose(a, b, scale * (0.32 + h * 0.068) * (0.29 + active))
        // Corners of the smaller commercial streets.
        if (active > 0.254) expose(a + 28, b - 23, 0.38 + 1.15 * active)
        towers++
      }
      for (let k = -11; k <= 11; k++) {
        const v = k * 32,
          z = j * Z + v
        const x = i * X + shift(j * Z) + k * 43.8
        if (ground(i * X + shift(z), z) > 3) expose(i * X + shift(z), z, scale * 1.33)
        if (ground(x, j * Z) > 3) expose(x, j * Z, scale * (1.72 - 0.11 * Math.abs(k)))
      }
    }
  for (let i = -32; i < 32; i++) {
    // The small twin markers occur on every eighth eight-metre bay.
    // Sum the pair and leave a break where two through roads cross.
    const z = i * Z,
      off = shift(z)
    for (let x = -64 * Math.floor(C / 128); x < C * 0.5; x += 64) {
      const dx = x + 4 - off
      if (Math.abs(dx - X * Math.round(dx / X)) < 10) continue
      if (Math.min(ground(x, z), ground(x + 8, z)) <= 4) {
        expose(x, z, 0.112)
        bridges++
      }
    }
    for (let b = -49984; b < 50000; b += 64) {
      if (Math.abs(b + 4 - Z * Math.round((b + 4) / Z)) < 10) continue
      const a = i * X + shift(b)
      if (Math.min(ground(a, b), ground(i * X + shift(b + 8), b + 8)) <= 4) {
        expose(a, b, 0.112)
        bridges++
      }
    }
  }
  for (const z of rings) for (let i = -16; i < 16; i++) expose(supportX(i), z, 1.34)
  for (const t of terraces) expose(t.x, t.z, 6)
  for (const t of piers) expose(t.x, t.z, 2.83)
  for (const [x, z, power] of [
    [32, homeZ - 37, 2.9],
    [40, homeZ - 76, 1.07],
    [7, homeZ - 4, 0.85],
    [-35322, 9319, 3.38],
    [-35146, 9126, 4.91],
    [south.x, south.z, 7.4],
    [-22052, 29671, 2.86],
    [38279, 4671, 3.12],
    [-22183, 29671, 4.38],
  ])
    expose(x, z, power)
  for (const x of [-54, 54]) for (const z of [-54, 54]) expose(park.x + x, park.centre + z, 7.92)
  for (let x = 5782.87; x < 6720; x += 24) expose(x, -20312.5, 0.79)

  const additions = evening(expose)

  // Two separable passes at one quarter resolution build a soft halo
  // over streets and treetops, including across the circumferential seam.
  for (let z = 0; z < N; z++) {
    const row = (z >> 2) * m
    for (let x = 0; x < N; x++) veil[row + (x >> 2)] += field[z * N + x] * (1 / 16)
  }
  scatter(veil, m)
  for (let z = 0; z < N; z++) {
    const v = (z - 1.5) / 4,
      j = Math.floor(v)
    const a = Math.max(0, j) * m,
      b = Math.min(m - 1, j + 1) * m,
      t = v - j
    for (let x = 0; x < N; x++) {
      const u = (x - 1.5) / 4,
        i = Math.floor(u),
        l = i & (m - 1),
        r = (i + 1) & (m - 1)
      const s = u - i,
        k = z * N + x
      const blur =
        (1 - t) * ((1 - s) * veil[a + l] + s * veil[a + r]) + t * ((1 - s) * veil[b + l] + s * veil[b + r])
      const flux = field[k] + blur * 0.756
      // The unused alpha byte of the height texture. The other channels
      // stay untouched. This does not add a terrain texture or sampler.
      pixels[4 * k + 3] = 4 * Math.min(63, Math.round(25.25 * Math.sqrt(flux)))
    }
  }
  return { hits, homes, towers, bridges, ...additions }
}
