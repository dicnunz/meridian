// The lower face of a cloud receives light from a much broader patch of
// ground than a street. Sum flux over 8x8 cells before spreading it by
// about 540 m. Only the north and south ends are clamped.
export function scatteredLight(rgba) {
  const size = 256,
    n = size * 8
  const energy = new Float32Array(size * size)
  for (let y = 0; y < n; y++) {
    const row = (y >> 3) * size
    for (let x = 0; x < n; x++) {
      const e = rgba[(x + y * n) * 4 + 3]
      energy[row + (x >> 3)] += e * e
    }
  }
  scatter(energy, size)
  const bytes = new Uint8Array(energy.length)
  for (let i = 0; i < energy.length; i++) {
    const power = energy[i] / (64 * 101 * 101)
    bytes[i] = Math.round((255 * power) / (power + 0.235))
  }
  return bytes
}

// Separable binomial filter with continuity across the cylinder seam.
export function scatter(energy, size) {
  const mask = size - 1
  const tmp = new Float32Array(energy.length)
  for (let i = 0; i < 2; i++) {
    for (let y = 0; y < size; y++) {
      const base = y * size
      for (let x = 0; x < size; x++) {
        const v1 = energy[base + ((x - 1) & mask)] + energy[base + ((x + 1) & mask)]
        const v2 = energy[base + ((x - 2) & mask)] + energy[base + ((x + 2) & mask)]
        tmp[base + x] = energy[base + x] * 0.375 + v1 * 0.25 + v2 * 0.0625
      }
    }
    for (let y = 0; y < size; y++) {
      const a = Math.max(0, y - 1) * size,
        b = Math.min(mask, y + 1) * size
      const c = Math.max(0, y - 2) * size,
        d = Math.min(mask, y + 2) * size
      for (let x = 0; x < size; x++) {
        const k = x + y * size
        energy[k] = tmp[k] * 0.375 + (tmp[a + x] + tmp[b + x]) * 0.25 + (tmp[c + x] + tmp[d + x]) * 0.0625
      }
    }
  }
}
