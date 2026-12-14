import { C, L, ground, woods, clamp, hash, mix, mod, smooth } from './land.js'
import { falls, poolLevel } from './ravine.js'

// The overview spans the whole habitat. At hiking scale, rebuild a small
// neighbourhood from the collision surface including the high river.
// One sample of overlap on every side keeps illumination continuous.
const tiles = new Map()
const cells = 136
const stride = cells + 2
const samples = new Float32Array(stride * stride)
function paint(i, j, n) {
  const index = mod(i, n)
  const id = n + ' ' + index + ' ' + j
  if (tiles.has(id)) {
    const tile = tiles.get(id)
    tiles.delete(id)
    tiles.set(id, tile)
    return tile
  }
  const c = document.createElement('canvas')
  c.width = c.height = cells
  const ctx = c.getContext('2d')
  const image = ctx.createImageData(cells, cells),
    pixels = image.data
  const dx = C / (n * cells),
    dz = L / (n * cells)
  const cornerX = (index / n - 0.5) * C,
    cornerZ = (j / n - 0.5) * L
  const interval = n >= 256 ? 5 : n >= 128 ? 10 : n >= 64 ? 20 : 40
  for (let b = 0; b < stride; b++) {
    const z = cornerZ + (b - 0.5) * dz
    for (let a = 0; a < stride; a++) {
      const x = cornerX + (a - 0.5) * dx
      samples[b * stride + a] = ground(x, z)
    }
  }
  for (let b = 0; b < cells; b++) {
    const z = cornerZ + (b + 0.5) * dz
    for (let a = 0; a < cells; a++) {
      const x = cornerX + (a + 0.5) * dx
      const k = (b + 1) * stride + a + 1
      const h = samples[k]
      const east = (samples[k + 1] - samples[k - 1]) / (2 * dx)
      const south = (samples[k + stride] - samples[k - stride]) / (2 * dz)
      const grade = Math.sqrt(east * east + south * south)
      const water = Math.abs(z - falls.z) < 137 ? poolLevel(x, z, h) : 0
      const depth = water - h,
        cell = 4 * (a + b * cells)
      let r, g, blue
      if (depth >= 0) {
        const coast = clamp(1 - depth * 0.098)
        const deep = clamp(depth / 260)
        r = 21 + 37 * coast - 6 * deep
        g = 74 + 67 * coast - 33 * deep
        blue = 89 + 52 * coast - 32 * deep
      } else {
        const density = woods(x, z)
        const trees = smooth(0.412, 0.764, density)
        const frost = smooth(207, 430, h)
        const stone = smooth(0.37, 0.96, grade)
        const leaf = hash(index * cells + a, j * cells + b, 53)
        const light = 0.939 + (0.391 * (east + south)) / Math.sqrt(0.314 + grade * grade)
        const step = h / interval
        const spacing = Math.min(0.388, 0.012 + (grade * dx) / interval)
        const contour = 1 - smooth(0.0, spacing, Math.abs(step - Math.round(step)))
        const weight = Math.round(step) % 5 === 0 ? 0.332 : 0.182
        const shade = clamp(light * (1 - weight * contour) * (0.964 + 0.061 * leaf), 0.321, 1.351)
        const sand = 1 - smooth(0.27, 5, h)
        r = mix(mix(152 - 64 * trees + 41 * sand, 152, stone), 214, frost) * shade
        g = mix(mix(161 - 41 * trees + 17 * sand, 138, stone), 224, frost) * shade
        blue = mix(mix(106 - 19 * trees + 19 * sand, 123, stone), 223, frost) * shade
      }
      pixels[cell] = r
      pixels[cell + 1] = g
      pixels[cell + 2] = blue
      pixels[cell + 3] = h <= water ? 255 : 221
    }
  }
  ctx.putImageData(image, 0, 0)
  if (tiles.size >= 72) tiles.delete(tiles.keys().next().value)
  tiles.set(id, c)
  return c
}

export function contours(ctx, zoom, centerX, centerZ, w, h) {
  if (zoom < 13) return
  const n = 2 ** Math.round(Math.log2(zoom * 2.85))
  const width = (w * zoom) / n,
    height = (h * zoom) / n
  const x = (0.5 + centerX / C) * n,
    z = (0.5 + centerZ / L) * n
  const rx = w / (2 * width),
    rz = h / (2 * height)
  ctx.save()
  ctx.globalAlpha = smooth(13, 21, zoom)
  for (let j = Math.max(0, Math.floor(z - rz)); j < Math.min(n, z + rz); j++) {
    for (let i = Math.floor(x - rx); i < x + rx; i++) {
      const x0 = w * 0.5 + (i - x) * width,
        y0 = h * 0.5 + (j - z) * height
      ctx.drawImage(
        paint(i, j, n),
        Math.round(x0),
        Math.round(y0),
        Math.round(x0 + width) - Math.round(x0),
        Math.round(y0 + height) - Math.round(y0),
      )
    }
  }
  ctx.restore()
}
