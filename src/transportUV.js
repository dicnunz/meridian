// One RGB light sheet, with separate daylight and practical lamp images.
// Atlas construction uses the original double-precision room coordinates,
// prior to quantization to render buffers. The worker and CPU baker share it.
export const sheetWidth = 4096,
  sheetHeight = 2048,
  gutter = 1
export const chambers = {
  farm: { x: 0, y: 0, w: 1344, h: 2048, density: 42, box: [5.36, 0.007, 3.355, 4.354] },
  barn: { x: 1344, y: 0, w: 1464, h: 2048, density: 26, box: [7.42, -0.006, 11.86, 10.48] },
  cafe: { x: 2808, y: 0, w: 1288, h: 2048, density: 32, box: [9.336, 0.007, 5.136, 5.359] },
}

export function atlas(name, origin, parts, region = chambers[name]) {
  const { x: left = 0, y: top = 0, w: width, h: height, density, box, clip, resolution } = region
  const [x, y, z] = origin
  let id = 0
  const rects = []
  for (let component = 0; component < parts.length; component++) {
    const b = parts[component],
      p = b.p
    if (p.length % 12 || (p.length / 3) * 4 !== b.c.length)
      throw Error('Unexpected polygon type in ' + name)
    // Coordinates in half-texel units can be encoded exactly in a ushort.
    const uv = new Uint16Array((p.length / 3) * 2)
    b.indirect = uv
    const length = (a, c) =>
      Math.round(1000 * Math.hypot(p[a] - p[c], p[a + 1] - p[c + 1], p[a + 2] - p[c + 2])) * 0.001
    for (let a = 0, n = 0; a < p.length; a += 12, n++) {
      let u = 0.25 * (p[a] + p[a + 3] + p[a + 6] + p[a + 9]) - x,
        v = 0.25 * (p[a + 1] + p[a + 4] + p[a + 7] + p[a + 10]) - y,
        t = 0.25 * (p[a + 2] + p[a + 5] + p[a + 8] + p[a + 11]) - z
      let mat = b.c[n * 16 + 3]
      const selected = clip
        ? clip(u, v, t, mat, component, n)
        : Math.abs(u) < box[0] && v > box[1] && v < box[2] && Math.abs(t) < box[3]
      const s =
        selected && mat !== 7 && mat !== 68 && mat !== 66 && mat !== 69 && mat !== 5
          ? resolution
            ? resolution(u, v, t, mat, component, n)
            : 1
          : 0
      const scale = density * s
      let w = 0,
        h = 0
      if (scale > 0) {
        let du = Math.max(length(a, a + 3), length(a + 6, a + 9))
        let dv = Math.max(length(a, a + 9), length(a + 3, a + 6))
        // Small hinges and wire need one sample across their thin dimension.
        // A little extra texel density along the walking surface.
        let rate = scale * (v < 0.096 && Math.min(du, dv) > 1.1 ? 1.28 : 1)
        // The five inset woven borders are narrow, only the last spans the rug.
        if (name === 'farm' && v < 0.099 && (mat === 54 || mat === 56)) {
          const down = p[a] > p[a + 3] ? false : p[a + 2] < p[a + 11]
          if (down) rate = 0
          else if (mat === 54) rate *= 0.46
        }
        const dim = (m) => (m * rate < 1.37 ? 1 : Math.min(width - 2 * gutter, Math.ceil(rate * m) + 1))
        if (du * dv > 0.0000002 && rate > 0) {
          w = dim(du)
          h = dim(dv)
        }
      }
      rects.push({
        id: id++,
        component,
        n,
        mat,
        x: 0,
        y: 0,
        w,
        h,
        W: Math.max(w, h) + 2 * gutter,
        H: Math.min(w, h) + 2 * gutter,
      })
    }
  }
  const shelves = []
  let end = 0,
    used = 0,
    pixels = 0
  const list = rects.filter((r) => r.w).sort((a, b) => b.H - a.H || b.W - a.W || a.id - b.id)
  for (const r of list) {
    let row = shelves.find((s) => s.x + r.W <= width)
    if (!row) {
      row = { x: 0, y: end }
      end += r.H
      shelves.push(row)
    }
    r.x = row.x + gutter
    r.y = row.y + gutter
    row.x += r.W
    used += r.W * r.H
    pixels += r.w * r.h
    const { x, y, w, h, n, component } = r
    const uv = parts[component].indirect
    let d = n * 8
    function point(a, b) {
      uv[d++] = 2 * (left + x + (w < h ? b : a)) + 1
      uv[d++] = 2 * (top + y + (w < h ? a : b)) + 1
    }
    point(0, 0)
    point(w - 1, 0)
    point(w - 1, h - 1)
    point(0, h - 1)
  }
  if (end > height && !region.survey)
    throw Error('Light sheet overflow for ' + name + ' ' + end + '/' + height)
  return { name, origin, rects, parts, used, pixels, end, width, height }
}
