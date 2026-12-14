// Pack light-map rectangles in a fixed order. Quantize the metric edge
// lengths so small differences in host trigonometric functions cannot shift
// a row by one texel. The same function is used by the offline integrator.
export const atlasSize = 3072,
  border = 2
export function lightTiles(b, density = 8.4) {
  const rects = []
  const length = (a, c) =>
    Math.round(Math.hypot(b.p[a] - b.p[c], b.p[a + 1] - b.p[c + 1], b.p[a + 2] - b.p[c + 2]) * 1000) / 1000
  let pixels = 0,
    used = 0,
    wasted = 0
  for (let n = 0; n < b.p.length / 12; n++) {
    const a = n * 12,
      m = b.c[n * 16 + 3]
    let d = density
    if (m === 1 || m === 20) d *= 1.72
    if (m === 2 || m === 17) d *= 0.664
    if (m === 15) d *= 0.38
    const size = (v) => Math.max(2, Math.round(d * v) + 1)
    let w = size(Math.max(length(a, a + 3), length(a + 6, a + 9)))
    let h = size(Math.max(length(a + 3, a + 6), length(a, a + 9)))
    if (m === 6 || m === 7 || m >= 32) w = h = 0
    const r = { n, x: 0, y: 0, w, h, W: Math.max(w, h) + border * 2, H: Math.min(w, h) + border * 2 }
    rects.push(r)
    if (w * h > 0) {
      pixels += w * h
      used += r.W * r.H
    }
  }
  const shelves = []
  let end = 0
  const jobs = rects.filter((r) => !!r.w).sort((a, b) => b.H - a.H || b.W - a.W || a.n - b.n)
  for (let r of jobs) {
    let shelf = shelves.find((s) => s.x + r.W <= atlasSize)
    if (!shelf) {
      shelf = { x: 0, y: end, h: r.H }
      shelves.push(shelf)
      end += shelf.h
    }
    r.x = shelf.x + border
    r.y = shelf.y + border
    shelf.x += r.W
    wasted += (shelf.h - r.H) * r.W
  }
  return { rects, pixels, used, wasted, end }
}
export function lightCoordinates(b) {
  const { rects, end } = lightTiles(b)
  if (end > atlasSize) throw Error('Terminal light map is too small')
  const data = new Float32Array(rects.length * 8)
  let index = 0
  for (let { x, y, w, h } of rects) {
    if (!w) {
      index += 8
      continue
    }
    const pixel = (u, v) => {
      data[index++] = (x + 0.5 + (w < h ? v : u)) / atlasSize
      data[index++] = 1 - (y + 0.5 + (w < h ? u : v)) / atlasSize
    }
    pixel(0, 0)
    pixel(w - 1, 0)
    pixel(w - 1, h - 1)
    pixel(0, h - 1)
  }
  return data
}
