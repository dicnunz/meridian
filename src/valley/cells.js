// The fourth lane of the 128³ weather volume is blank after decoding.
// Populate it in place with periodic, softly overlapping rounded cells.
// Visit voxels from the small sphere enclosing each site. This avoids
// searching 27 neighbouring sites at each of the two million voxels,
// and keeps the original density, billow and curl bytes untouched.
export function cells(data) {
  const { floor, ceil } = Math
  const n = 9,
    width = 128 / n
  if (data.length !== 4 * 128 * 128 * 128) throw Error('The cloud field needs 128³ RGBA texels')
  // Pair a small envelope variation with subcell positions. All sites
  // have the same priority, including those that wrap a boundary.
  let state = 3390121
  function unit() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
  for (let k = 3; k < data.length; k += 4) data[k] = 0
  for (let k = 0; k < n; k++)
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const cx = (i + 0.026 + 0.948 * unit()) * width
        const cy = (j + 0.026 + 0.948 * unit()) * width
        const cz = (k + 0.026 + 0.948 * unit()) * width
        const r = (0.826 + 0.183 * unit()) * width
        const rr = r * r,
          scale = 255 / rr
        for (let z = ceil(cz - r); z <= cz + r; z++) {
          const dz = z - cz
          const a = rr - dz * dz
          const h = Math.sqrt(a)
          for (let y = ceil(cy - h); y <= cy + h; y++) {
            const dy = y - cy,
              b = a - dy * dy
            const base = (((z & 127) << 14) + ((y & 127) << 7)) * 4 + 3
            const w = Math.sqrt(b)
            for (let x = ceil(cx - w); x <= cx + w; x++) {
              const dx = x - cx
              const m = base + (x & 127) * 4
              const intensity = floor((b - dx * dx) * scale + 0.5)
              if (intensity > data[m]) data[m] = intensity
            }
          }
        }
      }
  return data
}
