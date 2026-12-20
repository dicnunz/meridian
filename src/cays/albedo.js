import { DataTexture, LinearFilter, LinearMipmapLinearFilter } from 'three'
import { streets } from './lots.js'
import { beacon, quay } from './book.js'
const { min, max, abs, floor, ceil, sqrt, exp } = Math
// One metre per sample. R is a roof elevation, G a cosine-weighted
// pavement exposure, B the lamp pool, A the low canopy. Building sites
// and trees write their actual footprints into the same static chart.
export function lanternChart() {
  const w = 1024,
    h = 1664,
    data = new Uint8Array(w * h * 4)
  for (let i = 1; i < data.length; i += 4) data[i] = 255
  function place(x, z, a, b, y, kind = 0) {
    const pad = kind === 1 ? 18 : kind === 2 ? 8 : 19
    x += w * 0.5 - 0.5
    z += h * 0.5 - 0.5
    for (let j = floor(z - b - pad); j <= z + b + pad; j++) {
      const dz = max(0, abs(z - j) - b)
      for (let i = floor(x - a - pad); i <= x + a + pad; i++) {
        const k = 4 * (j * w + i)
        const dx = max(0, abs(x - i) - a),
          r2 = dx * dx + dz * dz
        if (r2 >= pad * pad) continue
        if (kind === 1) {
          data[k + 2] = min(255, data[k + 2] + 182 * exp(-0.034 * r2) + 57 * exp(-0.158 * r2))
        } else if (kind === 2) {
          data[k + 3] = min(243, data[k + 3] + 176 * exp(-r2 * 0.113))
          data[k + 1] *= 1 - 0.217 * exp(-r2 * 0.061)
        } else {
          if (!r2) data[k] = min(255, max(data[k], ceil(y)))
          // Soft long-range occlusion and a short contact at the sill.
          const dist = sqrt(r2)
          data[k + 1] *= 1 - 0.17 * exp(-dist * 0.178) - 0.53 * exp(-dist * 1.52)
        }
      }
    }
  }
  for (const o of streets().lots) place(o.x, o.z, o.u, o.v, o.shape.eaves * o.sy + quay + 0.613)
  for (const o of streets().crown) {
    if (o.usage === 'cupola') {
      place(o.x, o.z, 12.32, 12.32, 30)
      place(o.x, o.z, 8, 8, 56)
    } else place(o.x, o.z, 8.14, 8.14, o.o.id === 12 ? 49 : 43)
  }
  for (const o of streets().lamps) place(o.x, o.z, 0, 0, 0, 1)
  for (const o of streets().trees) place(o.x, o.z, 0, 0, 0, 2)
  place(beacon.x, beacon.z, 5.41, 5.41, 51)
  const map = new DataTexture(data, w, h)
  map.minFilter = LinearMipmapLinearFilter
  map.magFilter = LinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}
