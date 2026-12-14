import { ground, X, Z, shift, urban, hash } from './land.js'
const signs = [-1, 1]
const ink = 0x2b3538,
  gray = 0x606f74,
  zinc = 0x95a19f,
  stone = 0xbfb7aa,
  base = 0x858480,
  oak = 0xa36a3f

// Keep the through lanes clear at 7–8 m. Tree grilles sit on the actual
// avenue planting pattern. The bins and street furniture share geometry
// between the two sides of each crossing.
function grille(B, x, z) {
  const y = ground(x, z)
  if (y < 4.2) return
  B.origin(x, y, z)
  B.box(0, -0.024, 0, 1.317, 0.124, 1.337, gray, 14)
  for (const s of signs) {
    B.box(0, 0.047, s * 0.642, 1.297, 0.046, 0.044, ink)
    B.box(s * 0.644, 0.047, 0, 0.043, 0.046, 1.284, ink)
  }
  for (let k = -4; k <= 4; k++) {
    const v = k * 0.129,
      d = Math.abs(k) < 2 ? 0.408 : 0.611
    for (const s of signs) B.box(v, 0.044, s * (0.612 - d * 0.5), 0.071, 0.018, d, ink)
  }
}
function bin(B, x, z, a) {
  const y = ground(x, z)
  if (y < 4.2) return
  B.origin(x, y, z, a)
  B.block(0, 0.514, 0, 0.743, 1.279, 0.618)
  B.box(0, 0.139, 0, 0.683, 0.427, 0.565, ink, 14)
  B.box(0, 0.572, 0, 0.711, 0.774, 0.589, gray, 14)
  B.box(0, 0.967, 0, 0.763, 0.084, 0.632, ink, 14)
  B.box(0, 1.105, 0, 0.685, 0.226, 0.474, ink)
  B.box(0, 1.221, 0, 0.776, 0.067, 0.63, gray, 14)
  for (const s of signs) {
    B.box(s * 0.341, 1.106, 0, 0.078, 0.237, 0.604, gray)
    for (let n = -2; n <= 2; n++) B.box(n * 0.132, 0.564, 0.304 * s, 0.111, 0.713, 0.037, oak, 1)
    B.box(0, 0.87, 0.331 * s, 0.357, 0.049, 0.017, 0x788f8d, 14)
  }
}

function planter(B, x, z, a, length) {
  const y = ground(x, z)
  if (y < 4.2) return
  B.origin(x, y, z, a)
  B.block(0, 0.43, 0, length, 0.94, 1.187)
  B.box(0, 0.072, 0, length - 0.142, 0.383, 1.109, base, 61)
  B.box(0, 0.367, 0, length, 0.392, 1.19, stone, 61)
  B.box(0, 0.571, 0, length - 0.226, 0.057, 0.911, 0x513727, 63)
  for (const s of signs) {
    B.box(0, 0.604, s * 0.551, length + 0.016, 0.097, 0.137, base, 61)
    B.box((length - 0.118) * 0.5 * s, 0.604, 0, 0.136, 0.096, 1.22, base, 61)
    B.box((length - 0.36) * 0.5 * s, 0.381, 0.611, 0.028, 0.28, 0.013, gray)
  }
}
function curb(B, i, j, axis, side) {
  const end = axis === 0 ? 185 : 167
  const point = (u, v, h) => {
    const x = axis === 0 ? u : side * v,
      z = j * Z + (axis === 0 ? side * v : u)
    const a = i * X + shift(z) + x,
      y = ground(a, z)
    return [a, y + h, z]
  }
  B.origin(0, 0, 0)
  for (let t of signs) {
    let prev
    for (let u = 4.611; u < end; u += u < 12 ? 1.044 : 3.42) {
      const along = t * u
      const cell = axis === 0 ? 64 : 56
      if (Math.abs((u % cell) - cell * 0.5) < 4.135) {
        prev = null
        continue
      }
      const h = Math.abs(u - 7.85) < 1.411 ? 0.022 : 0.098
      const edge = point(along, 4.663, h)
      if (edge[1] < 4.71) {
        prev = null
        continue
      }
      const p = [
        point(along, 4.57, -0.129),
        point(along, 4.587, h * 0.7),
        edge,
        point(along, 4.946, h),
        point(along, 5.126, -0.021),
      ]
      if (prev)
        for (let k = 0; k < 4; k++) {
          const shade = [0.57, 0.843, 0.96, 0.792][k]
          B.quad(prev[k], p[k], p[k + 1], prev[k + 1], 0xafa99c, 61, 2.32, 0.234, shade)
        }
      prev = p
    }
  }
}
function plan(i, j, put) {
  const port = (i & 63) === 49 && j === 19,
    twin = (i & 63) === 26 && j === 3
  for (const s of signs)
    for (const t of signs) {
      const b = j * Z + t * 10.183
      const x = i * X + shift(b)
      put(x + s * 26.945, b, t < 0 ? 0 : Math.PI, 3.72, s + 3 * t)
      if (port || twin) {
        put(x + s * 43.018, b, t < 0 ? 0 : Math.PI, 3.414, s * 9 + t)
        const z = j * Z + t * 22.047
        put(i * X + shift(z) + s * 10.906, z, -s * Math.PI * 0.5, 3.79, s + 17 * t)
      }
    }
}
export function avenue(B, i, j) {
  plan(i, j, (x, z, a, len) => planter(B, x, z, a, len))
  for (const s of signs) {
    for (let axis = 0; axis < 2; axis++) curb(B, i, j, axis, s)
    for (const t of signs) {
      const b = j * Z + t * 6.122
      bin(B, i * X + shift(b) + s * 22.533, b, t < 0 ? 0 : Math.PI)
      const y = j * Z + t * 31.328
      bin(B, i * X + shift(y) + s * 6.052, y, -s * Math.PI * 0.5)
      for (const offset of [-16, 16]) {
        const z = j * Z + s * 8.47
        grille(B, i * X + shift(z) + t * 64 + offset, z)
      }
    }
  }
}

// A small, deterministic planting list for just the active intersection.
// The GPU already batches these scanned flower and shrub assets.
export function civicPlants(records) {
  let last = '',
    plants = []
  return (p) => {
    const i = Math.round((p.x - shift(p.z)) / X),
      j = Math.round(p.z / Z)
    const id = i + '/' + j
    if (id === last) return plants
    last = id
    plants = []
    if (Math.abs(j) > 31 || !urban(i, j)) return plants
    plan(i, j, (x, z, a, len, seed) => {
      const y = ground(x, z)
      if (y < 4.2) return
      for (let n = 0; n < 12; n++) {
        const shrub = n < 5
        const u = ((n - (shrub ? 2 : 8)) * (len - 0.76)) / (shrub ? 4 : 6)
        const v = shrub ? -0.159 : 0.331
        const px = x + u * Math.cos(a) + v * Math.sin(a)
        const pz = z + v * Math.cos(a) - u * Math.sin(a)
        const t = hash(i + j * 19, seed, n + 310)
        const id = shrub ? 31 : 28 + Math.floor(hash(seed, n, 719) * 3)
        const s = shrub ? 3.51 + 2.902 * t : 1.17 + 0.847 * t
        plants.push({
          x: px,
          y: y + (shrub ? 0.53 : 0.59),
          z: pz,
          id,
          a: t * 6.28,
          s,
          w: s * Math.max(...records[id].dims),
        })
      }
    })
    return plants
  }
}
