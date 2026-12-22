// Vertical survey shared by the structure, the window payload and
// close furnishings. Align beams to actual floors even when a sloping
// site raises a threshold or changes the depth of the first shop.
const { max, round, floor } = Math
export const storeys = (h) => max(1, round(h / 3.55))
export function firstFloor(h, type, entry, base) {
  if (entry) return entry.floor + entry.clear - base
  if (type === 4 || type === 0 || h < 13.018) return 0
  return 10.117
}
export function belts(h, bottom, n, pass) {
  const count = storeys(h - bottom)
  for (let k = bottom ? 0 : n; k < count; k += n) pass(bottom + ((h - bottom) * k) / count)
}
export const balconyBias = (key) => (key & 2 ? -0.103 : 0.103)
export function balconyBay(key, count) {
  return floor((0.5 + balconyBias(key)) * count)
}
const paint = [0x36464b, 0x31423b, 0x4d3025, 0x2e3838, 0x6d6254, 0x233035, 0x30444a, 0x513c33]
export function verandah(w, d, h, base, key, draw) {
  const count = storeys(h - base),
    pitch = (h - base) / count
  const width = w * (0.527 + 0.029 * ((key >> 4) & 3))
  const depth = 1.683 + ((key >> 3) & 3) * 0.14
  const edge = paint[(key >> 2) & 7]
  const outer = key % 4 === 1
  for (const s of [-1, 1]) {
    const x = s * w * balconyBias(key),
      z = s * d * 0.5
    for (let j = 0; j < count; j++) {
      const y = base + j * pitch + 0.074
      const id = key * 137 + j * 19 + (s > 0 ? 1 : 4)
      const half = width * (j % 4 === 2 ? 0.446 : 0.5)
      draw({ x, y, z, s, j, id, half, depth, edge, pitch, outer })
    }
  }
}
export function galleries(B, w, d, h, base, key, col, full) {
  const metal = 0x314146
  verandah(w, d, h, base, key, ({ x, y, z, s, j, half, depth, edge, outer }) => {
    const end = z + s * depth
    if (!full) {
      // From across the valley a 60 mm rail occupies a fraction of
      // a pixel. Keep the top edge, apron and the balcony's shadow
      // without carrying a triangle for every visible screw.
      const l = x - half - 0.055,
        r = x + half + 0.055,
        a = end + 0.048 * s
      const h = outer ? y + 0.852 : y - 0.008,
        t = y - 0.239
      B.quad([l, y, z], [r, y, z], [r, y, a], [l, y, a], col, 14, r - l, depth)
      B.quad([l, t, a], [r, t, a], [r, h, a], [l, h, a], outer ? 0x666258 : col, 14, r - l, h - t, 0.87)
      if (outer)
        for (let f of [l, r])
          B.quad([f, t, z], [f, t, a], [f, h, a], [f, h, z], 0x666258, 14, depth, h - t, 0.74)
      B.quad([l, y + 1, a], [r, y + 1, a], [r, y + 1.083, a], [l, y + 1.083, a], edge, 14, r - l, 0.083)
      if (!outer)
        for (let f of [l, r])
          B.quad(
            [f - 0.038, y, a],
            [f + 0.038, y, a],
            [f + 0.038, y + 1.047, a],
            [f - 0.038, y + 1.047, a],
            metal,
            14,
            0.076,
            1.047,
          )
      return
    }
    B.box(x, y - 0.122, z + s * (depth * 0.5 - 0.012), half * 2 + 0.11, 0.244, depth + 0.135, col, 14)
    if (outer) {
      B.box(x, y + 0.413, end - s * 0.019, half * 2.0, 0.871, 0.094, 0x666258, 61)
      for (const f of [-1, 1])
        B.box(x + half * f, y + 0.409, z + s * depth * 0.5, 0.096, 0.882, depth, 0x666258, 61)
    }
    // Keep the silhouette open at a distance. The clear sheets and
    // clips on the rail, planters, tables and chairs arrive with the lot.
    B.box(x, y + 1.047, end, half * 2 + 0.055, 0.066, 0.083, edge, 14)
    for (const f of [-1, 1]) {
      B.box(x + half * f, y + 0.509, end, 0.058, 1.072, 0.063, metal, 14)
      B.box(x + half * f, y + 1.047, z + s * depth * 0.5, 0.081, 0.066, depth, edge, 14)
    }
    {
      // A bent return over the bottom of the glazing. Single planes
      // double as the fall arrest strip seen from the pavement.
      if (!outer) {
        const t = end + s * 0.008
        B.quad(
          [x - half, y + 0.058, t],
          [x + half, y + 0.058, t],
          [x + half, y + 0.164, t],
          [x - half, y + 0.164, t],
          edge,
          14,
          half * 2,
          0.106,
        )
      }
      const bays = max(2, round((half * 2) / 2.111))
      for (let k = 1; k < bays; k++) {
        const a = x - half + (2 * half * k) / bays,
          u = 0.021
        B.quad(
          [a - u, y, end],
          [a + u, y, end],
          [a + u, y + 1.056, end],
          [a - u, y + 1.056, end],
          edge,
          14,
          u * 2,
          1.056,
        )
        B.quad(
          [a, y, end - u],
          [a, y, end + u],
          [a, y + 1.056, end + u],
          [a, y + 1.056, end - u],
          metal,
          14,
          2 * u,
          1.056,
        )
      }
    }
  })
}
